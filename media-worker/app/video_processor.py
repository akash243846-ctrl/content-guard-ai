import asyncio
import json
import logging
import math
import os
import re
import shutil
from dataclasses import dataclass
from pathlib import Path
from typing import Sequence

import httpx
from fastapi import HTTPException, status

from .config import Settings
from .models import AudioRepairInstruction, VisualRepairInstruction
from .security import redact_url

logger = logging.getLogger("media-worker.processor")

SHOWINFO_RE = re.compile(
    r"\[Parsed_showinfo_[^\]]*\]\s*n:\s*(\d+)\b.*?\bpts_time:\s*([0-9]+(?:\.[0-9]+)?)"
)

ALLOWED_CONTAINER_TOKENS = ("mp4", "mov", "webm", "matroska")


@dataclass(frozen=True)
class VideoMetadata:
    duration_seconds: float
    has_audio: bool
    video_codec: str
    format_name: str
    width: int
    height: int


@dataclass(frozen=True)
class ExtractedFrame:
    file_path: Path
    timestamp_seconds: float | int


def resolve_media_binary(configured_bin: str) -> str | None:
    """
    Locate FFmpeg/FFprobe on PATH, falling back to Windows WinGet installation
    directories so already-open IDE sessions still find newly installed binaries.
    """
    candidate = (configured_bin or "").strip()
    if not candidate:
        return None

    direct = shutil.which(candidate)
    if direct:
        return direct

    if os.name == "nt" and os.path.sep not in candidate and "/" not in candidate:
        stem = candidate.lower().removesuffix(".exe")
        if stem in ("ffmpeg", "ffprobe"):
            local_app_data = os.environ.get("LOCALAPPDATA")
            if local_app_data:
                winget_root = Path(local_app_data) / "Microsoft" / "WinGet"
                links_candidate = winget_root / "Links" / f"{stem}.exe"
                if links_candidate.is_file():
                    return str(links_candidate)

                packages_dir = winget_root / "Packages"
                if packages_dir.is_dir():
                    matches = sorted(
                        packages_dir.glob(f"Gyan.FFmpeg_*/ffmpeg-*/bin/{stem}.exe"),
                        reverse=True,
                    )
                    if matches:
                        return str(matches[0])

    return None


def _normalize_timestamp(pts_time: float) -> float | int:
    rounded = round(pts_time, 3)
    nearest_int = int(round(rounded))
    if abs(rounded - nearest_int) < 1e-6:
        return nearest_int
    return rounded


async def download_video_with_limits(
    signed_url: str,
    destination: Path,
    settings: Settings,
) -> Path:
    """Stream video from validated Supabase Storage signed URL with hard byte limits."""
    timeout = httpx.Timeout(settings.download_timeout_seconds)
    total_bytes = 0
    allowed_types = {ct.lower() for ct in settings.allowed_video_content_types}

    try:
        async with httpx.AsyncClient(
            timeout=timeout,
            follow_redirects=False,
        ) as client:
            async with client.stream("GET", signed_url) as response:
                if response.status_code in (400, 401, 403):
                    logger.warning(
                        "Source signed URL rejected by Supabase Storage (%s) for %s",
                        response.status_code,
                        redact_url(signed_url),
                    )
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Supabase Storage rejected or expired the supplied signed_url.",
                    )

                if response.status_code == 404:
                    raise HTTPException(
                        status_code=status.HTTP_404_NOT_FOUND,
                        detail="Source video object was not found at signed_url.",
                    )

                if response.status_code != 200:
                    logger.warning(
                        "Unexpected HTTP %s downloading %s",
                        response.status_code,
                        redact_url(signed_url),
                    )
                    raise HTTPException(
                        status_code=status.HTTP_502_BAD_GATEWAY,
                        detail=f"Unable to download video from Storage (HTTP {response.status_code}).",
                    )

                content_type = (
                    response.headers.get("content-type", "")
                    .split(";")[0]
                    .strip()
                    .lower()
                )
                if content_type and content_type not in allowed_types:
                    raise HTTPException(
                        status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                        detail=f"Unsupported video Content-Type '{content_type}'.",
                    )

                content_length_raw = response.headers.get("content-length")
                if content_length_raw and content_length_raw.isdigit():
                    if int(content_length_raw) > settings.max_video_size_bytes:
                        raise HTTPException(
                            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                            detail="Video exceeds configured maximum allowed file size.",
                        )

                with destination.open("wb") as out_file:
                    async for chunk in response.aiter_bytes(chunk_size=262_144):
                        total_bytes += len(chunk)
                        if total_bytes > settings.max_video_size_bytes:
                            raise HTTPException(
                                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                                detail="Video stream exceeded configured maximum allowed file size.",
                            )
                        out_file.write(chunk)
    except HTTPException:
        raise
    except httpx.TimeoutException as exc:
        logger.warning("Timed out downloading %s", redact_url(signed_url))
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Timed out downloading video from Supabase Storage.",
        ) from exc
    except httpx.HTTPError as exc:
        logger.warning(
            "HTTP transport error downloading %s: %s",
            redact_url(signed_url),
            type(exc).__name__,
        )
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Network error while downloading video from Supabase Storage.",
        ) from exc

    if total_bytes == 0:
        raise HTTPException(
            status_code=422,
            detail="Downloaded video file is empty (0 bytes).",
        )

    return destination


async def _run_subprocess(
    cmd: list[str],
    timeout_seconds: float,
    error_prefix: str,
) -> tuple[bytes, bytes]:
    try:
        proc = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Required media binary '{cmd[0]}' is not installed or missing from PATH.",
        ) from exc

    try:
        stdout, stderr = await asyncio.wait_for(
            proc.communicate(),
            timeout=max(1.0, timeout_seconds),
        )
    except asyncio.TimeoutError as exc:
        try:
            proc.kill()
            await proc.wait()
        except Exception:
            pass
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail=f"{error_prefix} exceeded maximum processing time limit.",
        ) from exc

    if proc.returncode != 0:
        err_text = stderr.decode("utf-8", errors="ignore").strip().splitlines()
        last_line = err_text[-1][:240] if err_text else "unknown FFmpeg error"
        logger.warning("%s failed (rc=%s): %s", error_prefix, proc.returncode, last_line)
        raise HTTPException(
            status_code=422,
            detail=f"{error_prefix} failed: invalid or unsupported video payload.",
        )

    return stdout, stderr


async def probe_video_metadata(
    video_path: Path,
    settings: Settings,
    timeout_seconds: float,
) -> VideoMetadata:
    """Validate container/video stream and detect whether an audio stream is present."""
    ffprobe_exec = resolve_media_binary(settings.ffprobe_bin) or settings.ffprobe_bin
    stdout, _ = await _run_subprocess(
        [
            ffprobe_exec,
            "-v",
            "error",
            "-print_format",
            "json",
            "-show_format",
            "-show_streams",
            str(video_path),
        ],
        timeout_seconds=min(30.0, timeout_seconds),
        error_prefix="Video probe (ffprobe)",
    )

    try:
        info = json.loads(stdout.decode("utf-8"))
    except json.JSONDecodeError as exc:
        raise HTTPException(
            status_code=422,
            detail="Unable to parse video container metadata.",
        ) from exc

    fmt = info.get("format") or {}
    streams = info.get("streams") or []
    format_name = str(fmt.get("format_name", "")).lower()

    if format_name and not any(tok in format_name for tok in ALLOWED_CONTAINER_TOKENS):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported video container format '{format_name}'.",
        )

    video_streams = [s for s in streams if s.get("codec_type") == "video"]
    if not video_streams:
        raise HTTPException(
            status_code=422,
            detail="Uploaded file does not contain a valid video stream.",
        )

    primary_video = video_streams[0]
    width = int(primary_video.get("width") or 0)
    height = int(primary_video.get("height") or 0)
    if width <= 0 or height <= 0:
        raise HTTPException(
            status_code=422,
            detail="Video stream has invalid frame dimensions.",
        )

    duration = float(fmt.get("duration") or primary_video.get("duration") or 0.0)
    if (
        settings.max_video_duration_seconds > 0
        and duration > settings.max_video_duration_seconds
    ):
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Video duration ({duration:.1f}s) exceeds maximum allowed duration.",
        )

    has_audio = any(s.get("codec_type") == "audio" for s in streams)

    return VideoMetadata(
        duration_seconds=duration,
        has_audio=has_audio,
        video_codec=str(primary_video.get("codec_name", "unknown")),
        format_name=format_name,
        width=width,
        height=height,
    )


async def extract_video_frames(
    video_path: Path,
    frames_dir: Path,
    interval_seconds: float,
    settings: Settings,
    timeout_seconds: float,
) -> list[ExtractedFrame]:
    """
    Extract JPEG frames at `interval_seconds` using FFmpeg and record each
    frame's exact `pts_time` from FFmpeg's `showinfo` filter.
    """
    frames_dir.mkdir(parents=True, exist_ok=True)
    output_pattern = frames_dir / "frame_%04d.jpg"
    vf_expr = f"fps=1/{interval_seconds:g},showinfo"
    ffmpeg_exec = resolve_media_binary(settings.ffmpeg_bin) or settings.ffmpeg_bin

    _, stderr = await _run_subprocess(
        [
            ffmpeg_exec,
            "-hide_banner",
            "-y",
            "-i",
            str(video_path),
            "-vf",
            vf_expr,
            "-frames:v",
            str(settings.max_frames),
            "-q:v",
            "3",
            str(output_pattern),
        ],
        timeout_seconds=timeout_seconds,
        error_prefix="Frame extraction",
    )

    frame_files = sorted(frames_dir.glob("frame_*.jpg"))

    # Handle very short clips (< 1 interval) cleanly by grabbing the first video frame
    if not frame_files:
        fallback_path = frames_dir / "frame_0001.jpg"
        _, stderr = await _run_subprocess(
            [
                ffmpeg_exec,
                "-hide_banner",
                "-y",
                "-i",
                str(video_path),
                "-vf",
                "showinfo",
                "-frames:v",
                "1",
                "-q:v",
                "3",
                str(fallback_path),
            ],
            timeout_seconds=max(5.0, timeout_seconds),
            error_prefix="Fallback frame extraction",
        )
        frame_files = sorted(frames_dir.glob("frame_*.jpg"))
        if not frame_files:
            raise HTTPException(
                status_code=422,
                detail="No video frames could be extracted from the uploaded video.",
            )

    stderr_text = stderr.decode("utf-8", errors="ignore")
    pts_by_index: dict[int, float] = {}
    for match in SHOWINFO_RE.finditer(stderr_text):
        idx = int(match.group(1))
        pts_by_index[idx] = float(match.group(2))

    extracted: list[ExtractedFrame] = []
    for zero_idx, frame_path in enumerate(frame_files):
        raw_pts = pts_by_index.get(zero_idx, float(zero_idx) * interval_seconds)
        extracted.append(
            ExtractedFrame(
                file_path=frame_path,
                timestamp_seconds=_normalize_timestamp(raw_pts),
            )
        )

    return extracted


async def extract_audio_track(
    video_path: Path,
    audio_path: Path,
    has_audio: bool,
    settings: Settings,
    timeout_seconds: float,
) -> Path | None:
    """
    Extract audio stream as mono 16kHz PCM WAV (compact & Whisper/AI friendly).
    Returns None cleanly if the source video has no audio track.
    """
    if not has_audio:
        return None

    audio_path.parent.mkdir(parents=True, exist_ok=True)
    ffmpeg_exec = resolve_media_binary(settings.ffmpeg_bin) or settings.ffmpeg_bin
    await _run_subprocess(
        [
            ffmpeg_exec,
            "-hide_banner",
            "-y",
            "-i",
            str(video_path),
            "-vn",
            "-acodec",
            "pcm_s16le",
            "-ar",
            "16000",
            "-ac",
            "1",
            str(audio_path),
        ],
        timeout_seconds=timeout_seconds,
        error_prefix="Audio extraction",
    )

    if not audio_path.exists() or audio_path.stat().st_size == 0:
        return None

    if audio_path.stat().st_size > settings.max_audio_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Extracted audio exceeds the 50 MB processed-audio bucket limit.",
        )

    return audio_path


@dataclass(frozen=True)
class TimeInterval:
    start: float
    end: float


def _validate_finite(value: float, label: str) -> float:
    if not math.isfinite(value) or value < 0:
        raise HTTPException(
            status_code=422,
            detail=f"{label} must be a non-negative finite number.",
        )
    return float(value)


def merge_intervals(intervals: Sequence[TimeInterval]) -> list[TimeInterval]:
    if not intervals:
        return []
    ordered = sorted(intervals, key=lambda iv: (iv.start, iv.end))
    merged: list[TimeInterval] = [ordered[0]]
    for curr in ordered[1:]:
        prev = merged[-1]
        if curr.start <= prev.end + 1e-6:
            merged[-1] = TimeInterval(start=prev.start, end=max(prev.end, curr.end))
        else:
            merged.append(curr)
    return merged


def _extend_fractional_tail(
    intervals: Sequence[TimeInterval],
    duration_seconds: float | None,
    snap_window_seconds: float,
) -> list[TimeInterval]:
    """Extend trailing intervals that stop at the last sampled second cleanly through video EOF."""
    if not intervals or duration_seconds is None or duration_seconds <= 0 or snap_window_seconds <= 0:
        return list(intervals)

    adjusted: list[TimeInterval] = []
    for iv in intervals:
        end = iv.end
        if end < duration_seconds and (duration_seconds - end) < snap_window_seconds:
            end = round(duration_seconds, 3)
        adjusted.append(TimeInterval(start=iv.start, end=end))
    return adjusted


def _ffmpeg_between_expr(
    intervals: Sequence[TimeInterval],
    duration_seconds: float,
) -> str:
    """Format FFmpeg enable='between(t,s,e)' terms, adding a small EOF margin for trailing spans."""
    parts: list[str] = []
    for iv in intervals:
        end_bound = (
            iv.end + 0.25
            if duration_seconds > 0 and iv.end >= duration_seconds - 0.01
            else iv.end
        )
        parts.append(f"between(t,{iv.start:.3f},{end_bound:.3f})")
    return "+".join(parts)


def normalize_visual_intervals(
    instructions: Sequence[VisualRepairInstruction],
    duration_seconds: float | None,
    default_window_seconds: float,
    snap_window_seconds: float = 1.0,
) -> list[TimeInterval]:
    raw_intervals: list[TimeInterval] = []
    for idx, item in enumerate(instructions, start=1):
        action = item.action.strip().upper()
        if action != "BLUR":
            raise HTTPException(
                status_code=422,
                detail=f"Unsupported visual repair action '{item.action}' at item {idx}. Expected 'BLUR'.",
            )

        explicit_start = (
            item.timestamp_start_seconds
            if item.timestamp_start_seconds is not None
            else item.start_timestamp_seconds
        )
        explicit_end = (
            item.timestamp_end_seconds
            if item.timestamp_end_seconds is not None
            else item.end_timestamp_seconds
        )

        if explicit_start is not None:
            start = _validate_finite(explicit_start, f"visual_repairs[{idx - 1}] start")
            if explicit_end is None:
                raise HTTPException(
                    status_code=422,
                    detail=f"visual_repairs[{idx - 1}] end timestamp is required when start timestamp is set.",
                )
            end = _validate_finite(explicit_end, f"visual_repairs[{idx - 1}] end")
            if end <= start:
                raise HTTPException(
                    status_code=422,
                    detail=f"visual_repairs[{idx - 1}] end ({end}s) must be greater than start ({start}s).",
                )
        elif item.timestamp_seconds is not None:
            start = _validate_finite(
                item.timestamp_seconds, f"visual_repairs[{idx - 1}].timestamp_seconds"
            )
            if explicit_end is not None:
                end = _validate_finite(explicit_end, f"visual_repairs[{idx - 1}] end")
                if end <= start:
                    raise HTTPException(
                        status_code=422,
                        detail=f"visual_repairs[{idx - 1}] end ({end}s) must be greater than timestamp_seconds ({start}s).",
                    )
            else:
                end = start + default_window_seconds
        else:
            raise HTTPException(
                status_code=422,
                detail=f"visual_repairs[{idx - 1}] must specify start/end timestamps or timestamp_seconds.",
            )

        if duration_seconds is not None and duration_seconds > 0:
            if start >= duration_seconds:
                raise HTTPException(
                    status_code=422,
                    detail=(
                        f"visual_repairs[{idx - 1}] start ({start:.2f}s) exceeds "
                        f"video duration ({duration_seconds:.2f}s)."
                    ),
                )
            end = min(end, duration_seconds)
            if end <= start:
                raise HTTPException(
                    status_code=422,
                    detail=f"visual_repairs[{idx - 1}] interval becomes empty after clamping to video duration.",
                )

        raw_intervals.append(TimeInterval(start=round(start, 3), end=round(end, 3)))

    merged = merge_intervals(raw_intervals)
    return _extend_fractional_tail(merged, duration_seconds, snap_window_seconds)


def normalize_audio_intervals(
    instructions: Sequence[AudioRepairInstruction],
    duration_seconds: float | None,
    snap_window_seconds: float = 1.0,
) -> list[TimeInterval]:
    raw_intervals: list[TimeInterval] = []
    for idx, item in enumerate(instructions, start=1):
        action = item.action.strip().upper()
        if action != "MUTE":
            raise HTTPException(
                status_code=422,
                detail=f"Unsupported audio repair action '{item.action}' at item {idx}. Expected 'MUTE'.",
            )

        start_val = (
            item.timestamp_start_seconds
            if item.timestamp_start_seconds is not None
            else item.start_timestamp_seconds
        )
        end_val = (
            item.timestamp_end_seconds
            if item.timestamp_end_seconds is not None
            else item.end_timestamp_seconds
        )

        if start_val is None or end_val is None:
            raise HTTPException(
                status_code=422,
                detail=f"audio_repairs[{idx - 1}] must specify both start and end timestamps.",
            )

        start = _validate_finite(start_val, f"audio_repairs[{idx - 1}] start")
        end = _validate_finite(end_val, f"audio_repairs[{idx - 1}] end")
        if end <= start:
            raise HTTPException(
                status_code=422,
                detail=f"audio_repairs[{idx - 1}] end ({end}s) must be greater than start ({start}s).",
            )

        if duration_seconds is not None and duration_seconds > 0:
            if start >= duration_seconds:
                raise HTTPException(
                    status_code=422,
                    detail=(
                        f"audio_repairs[{idx - 1}] start ({start:.2f}s) exceeds "
                        f"video duration ({duration_seconds:.2f}s)."
                    ),
                )
            end = min(end, duration_seconds)
            if end <= start:
                raise HTTPException(
                    status_code=422,
                    detail=f"audio_repairs[{idx - 1}] interval becomes empty after clamping to video duration.",
                )

        raw_intervals.append(TimeInterval(start=round(start, 3), end=round(end, 3)))

    merged = merge_intervals(raw_intervals)
    return _extend_fractional_tail(merged, duration_seconds, snap_window_seconds)


async def repair_video_with_ffmpeg(
    video_path: Path,
    output_path: Path,
    metadata: VideoMetadata,
    visual_intervals: Sequence[TimeInterval],
    audio_intervals: Sequence[TimeInterval],
    settings: Settings,
    timeout_seconds: float,
) -> Path:
    """
    Apply timestamp-scoped BLUR and audio MUTE filters with FFmpeg while leaving
    all safe portions of the video and audio intact. Writes a new MP4 file.
    """
    output_path.parent.mkdir(parents=True, exist_ok=True)
    ffmpeg_exec = resolve_media_binary(settings.ffmpeg_bin) or settings.ffmpeg_bin

    cmd: list[str] = [
        ffmpeg_exec,
        "-hide_banner",
        "-y",
        "-i",
        str(video_path),
    ]

    if visual_intervals:
        luma_max = max(2, min(metadata.width, metadata.height) // 4)
        target_luma = max(
            settings.repair_blur_radius,
            min(metadata.width, metadata.height) // 10,
        )
        luma_radius = max(2, min(target_luma, luma_max))
        chroma_max = max(1, min(metadata.width, metadata.height) // 8)
        chroma_radius = max(1, min(luma_radius // 2, chroma_max))
        vis_enable = _ffmpeg_between_expr(visual_intervals, metadata.duration_seconds)
        cmd.extend(
            [
                "-vf",
                (
                    f"boxblur={luma_radius}:4:{chroma_radius}:2:enable='{vis_enable}',"
                    "scale=trunc(iw/2)*2:trunc(ih/2)*2"
                ),
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-crf",
                "23",
                "-pix_fmt",
                "yuv420p",
                "-threads",
                "2",
            ]
        )
    elif metadata.video_codec.lower() in ("h264", "hevc", "mpeg4"):
        # Fast stream copy when only audio requires muting and codec is MP4-compatible
        cmd.extend(["-c:v", "copy"])
    else:
        cmd.extend(
            [
                "-vf",
                "scale=trunc(iw/2)*2:trunc(ih/2)*2",
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-crf",
                "23",
                "-pix_fmt",
                "yuv420p",
                "-threads",
                "2",
            ]
        )

    if metadata.has_audio:
        if audio_intervals:
            aud_enable = _ffmpeg_between_expr(audio_intervals, metadata.duration_seconds)
            cmd.extend(["-af", f"volume=0:enable='{aud_enable}'"])
        cmd.extend(["-c:a", "aac", "-b:a", "128k"])
    else:
        cmd.append("-an")

    cmd.extend(["-movflags", "+faststart", str(output_path)])

    await _run_subprocess(
        cmd,
        timeout_seconds=timeout_seconds,
        error_prefix="Video repair",
    )

    if not output_path.exists() or output_path.stat().st_size == 0:
        raise HTTPException(
            status_code=500,
            detail="FFmpeg repair completed without producing an output video file.",
        )

    if output_path.stat().st_size > settings.max_video_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Repaired video exceeds the 200 MB repaired-videos bucket limit.",
        )

    return output_path
