import asyncio
import logging
import math
import shutil
import tempfile
import time
from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException, status

from .config import Settings, get_settings
from .models import (
    ExtractedAudioResult,
    ExtractedFrameResult,
    HealthResponse,
    ProcessVideoRequest,
    ProcessVideoResponse,
    RepairVideoRequest,
    RepairVideoResponse,
    RepairedVideoResult,
)
from .security import validate_signed_supabase_url, verify_worker_secret
from .supabase_service import (
    create_download_signed_url,
    get_supabase_client,
    storage_upload_session,
    upload_file_and_sign,
    verify_content_ownership,
)
from .video_processor import (
    download_video_with_limits,
    extract_audio_track,
    extract_video_frames,
    normalize_audio_intervals,
    normalize_visual_intervals,
    probe_video_metadata,
    repair_video_with_ffmpeg,
    resolve_media_binary,
)

# Prevent httpx/httpcore from logging signed URL tokens or query strings
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)

logger = logging.getLogger("media-worker")

app = FastAPI(
    title="ContentGuard AI Media Processing Worker",
    version="1.0.0",
    description=(
        "Dedicated FFmpeg worker that extracts video frames and audio tracks into "
        "private Supabase Storage buckets for downstream n8n moderation."
    ),
)


@app.get("/health", response_model=HealthResponse, tags=["Health"])
async def health_check() -> HealthResponse:
    try:
        settings = get_settings()
        ffmpeg_ok = bool(resolve_media_binary(settings.ffmpeg_bin))
        ffprobe_ok = bool(resolve_media_binary(settings.ffprobe_bin))
        supabase_ok = bool(
            settings.supabase_url.strip().startswith("https://")
            and settings.supabase_service_role_key.strip()
            and settings.media_worker_secret.strip()
        )
    except Exception:
        ffmpeg_ok = bool(resolve_media_binary("ffmpeg"))
        ffprobe_ok = bool(resolve_media_binary("ffprobe"))
        supabase_ok = False

    return HealthResponse(
        status="ok",
        service="contentguard-media-worker",
        ffmpeg_available=ffmpeg_ok,
        ffprobe_available=ffprobe_ok,
        supabase_configured=supabase_ok,
    )


@app.post(
    "/process-video",
    response_model=ProcessVideoResponse,
    dependencies=[Depends(verify_worker_secret)],
    tags=["Processing"],
)
async def process_video(
    payload: ProcessVideoRequest,
    settings: Settings = Depends(get_settings),
) -> ProcessVideoResponse:
    if not settings.supabase_url.strip() or not settings.supabase_service_role_key.strip():
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Supabase server configuration is incomplete.",
        )

    # 1. Validate signed URL belongs strictly to configured Supabase Storage host
    validated_signed_url = validate_signed_supabase_url(
        payload.signed_url,
        settings.supabase_url,
    )

    interval_seconds = (
        payload.frame_interval_seconds
        if payload.frame_interval_seconds is not None
        else settings.frame_interval_seconds
    )

    # 2. Verify content ownership in Supabase using server-side service role client
    supabase_client = get_supabase_client(settings)
    content_record = await verify_content_ownership(
        supabase_client,
        payload.content_id,
        payload.user_id,
    )

    # Re-verify signed_url bucket and object path match the authoritative DB row
    validated_signed_url = validate_signed_supabase_url(
        validated_signed_url,
        settings.supabase_url,
        expected_bucket=content_record.get("storage_bucket"),
        expected_storage_path=content_record.get("storage_path"),
    )

    work_dir = Path(
        tempfile.mkdtemp(
            prefix=f"cg_worker_{payload.content_id}_",
            dir=settings.temp_work_dir or None,
        )
    )

    started_monotonic = time.monotonic()

    def _remaining_processing_budget() -> float:
        elapsed = time.monotonic() - started_monotonic
        remaining = float(settings.max_processing_seconds) - elapsed
        if remaining <= 0:
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Maximum processing duration exceeded.",
            )
        return remaining

    try:
        video_path = work_dir / "source_video"
        frames_dir = work_dir / "frames"
        audio_path = work_dir / "audio" / "audio.wav"

        # 3. Securely download source video with strict byte & timeout limits
        await download_video_with_limits(
            validated_signed_url,
            video_path,
            settings,
        )

        # 4. Probe video stream & detect audio track
        metadata = await probe_video_metadata(
            video_path,
            settings,
            timeout_seconds=_remaining_processing_budget(),
        )

        # 5. Extract frames (with exact FFmpeg pts_time timestamps) and audio
        extracted_frames = await extract_video_frames(
            video_path=video_path,
            frames_dir=frames_dir,
            interval_seconds=interval_seconds,
            settings=settings,
            timeout_seconds=_remaining_processing_budget(),
        )

        extracted_audio_path = await extract_audio_track(
            video_path=video_path,
            audio_path=audio_path,
            has_audio=metadata.has_audio,
            settings=settings,
            timeout_seconds=_remaining_processing_budget(),
        )

        # 6. Upload extracted artifacts to private buckets and generate signed URLs
        upload_semaphore = asyncio.Semaphore(3)
        user_prefix = f"{payload.user_id}/{payload.content_id}"

        async def _upload_frame(frame) -> ExtractedFrameResult:
            storage_path = f"{user_prefix}/frames/{frame.file_path.name}"
            async with upload_semaphore:
                signed = await upload_file_and_sign(
                    client=supabase_client,
                    bucket=settings.extracted_frames_bucket,
                    storage_path=storage_path,
                    local_file=frame.file_path,
                    content_type="image/jpeg",
                    signed_url_expiry_seconds=settings.signed_url_expiry_seconds,
                )
            return ExtractedFrameResult(
                timestamp_seconds=frame.timestamp_seconds,
                storage_path=storage_path,
                signed_url=signed,
            )

        async with storage_upload_session():
            frame_results = await asyncio.gather(
                *(_upload_frame(frame) for frame in extracted_frames)
            )

            if extracted_audio_path is not None:
                audio_storage_path = f"{user_prefix}/audio/audio.wav"
                audio_signed_url = await upload_file_and_sign(
                    client=supabase_client,
                    bucket=settings.processed_audio_bucket,
                    storage_path=audio_storage_path,
                    local_file=extracted_audio_path,
                    content_type="audio/wav",
                    signed_url_expiry_seconds=settings.signed_url_expiry_seconds,
                )
                audio_result = ExtractedAudioResult(
                    available=True,
                    storage_path=audio_storage_path,
                    signed_url=audio_signed_url,
                )
            else:
                audio_result = ExtractedAudioResult(
                    available=False,
                    storage_path=None,
                    signed_url=None,
                )

        return ProcessVideoResponse(
            success=True,
            content_id=payload.content_id,
            frames=frame_results,
            audio=audio_result,
        )
    finally:
        # Always delete temporary video, frame, and audio files
        shutil.rmtree(work_dir, ignore_errors=True)


def _prevalidate_repair_payload(payload: RepairVideoRequest) -> None:
    """Validate repair actions and timestamps locally before making network or Supabase calls."""
    if not payload.visual_repairs and not payload.audio_repairs:
        raise HTTPException(
            status_code=422,
            detail="At least one visual_repairs or audio_repairs instruction is required.",
        )

    for idx, item in enumerate(payload.visual_repairs):
        action = str(getattr(item, "action", "")).strip().upper()
        if action != "BLUR":
            raise HTTPException(
                status_code=422,
                detail=f"Unsupported visual repair action at index {idx}: only BLUR is supported.",
            )
        start = (
            item.timestamp_start_seconds
            if getattr(item, "timestamp_start_seconds", None) is not None
            else getattr(item, "start_timestamp_seconds", None)
        )
        end = (
            item.timestamp_end_seconds
            if getattr(item, "timestamp_end_seconds", None) is not None
            else getattr(item, "end_timestamp_seconds", None)
        )
        single = getattr(item, "timestamp_seconds", None)
        if start is not None or end is not None:
            if start is None or end is None:
                raise HTTPException(
                    status_code=422,
                    detail=f"Visual repair at index {idx} must include both start and end timestamps.",
                )
            if not (math.isfinite(start) and math.isfinite(end)) or start < 0 or end <= start:
                raise HTTPException(
                    status_code=422,
                    detail=f"Invalid visual repair timestamp range at index {idx}.",
                )
        elif single is not None:
            if not math.isfinite(single) or single < 0:
                raise HTTPException(
                    status_code=422,
                    detail=f"Invalid visual repair timestamp_seconds at index {idx}.",
                )
        else:
            raise HTTPException(
                status_code=422,
                detail=f"Visual repair at index {idx} requires timestamp_start_seconds/timestamp_end_seconds or timestamp_seconds.",
            )

    for idx, item in enumerate(payload.audio_repairs):
        action = str(getattr(item, "action", "")).strip().upper()
        if action != "MUTE":
            raise HTTPException(
                status_code=422,
                detail=f"Unsupported audio repair action at index {idx}: only MUTE is supported.",
            )
        start = (
            item.timestamp_start_seconds
            if getattr(item, "timestamp_start_seconds", None) is not None
            else getattr(item, "start_timestamp_seconds", None)
        )
        end = (
            item.timestamp_end_seconds
            if getattr(item, "timestamp_end_seconds", None) is not None
            else getattr(item, "end_timestamp_seconds", None)
        )
        if start is None or end is None:
            raise HTTPException(
                status_code=422,
                detail=f"Audio repair at index {idx} requires timestamp_start_seconds and timestamp_end_seconds.",
            )
        if not (math.isfinite(start) and math.isfinite(end)) or start < 0 or end <= start:
            raise HTTPException(
                status_code=422,
                detail=f"Invalid audio repair timestamp range at index {idx}.",
            )


@app.post(
    "/repair-video",
    response_model=RepairVideoResponse,
    dependencies=[Depends(verify_worker_secret)],
    tags=["Repair"],
)
async def repair_video(
    payload: RepairVideoRequest,
    settings: Settings = Depends(get_settings),
) -> RepairVideoResponse:
    """Apply timestamp-based FFmpeg BLUR and MUTE repairs and upload to the private repaired-videos bucket."""
    if not settings.supabase_url.strip() or not settings.supabase_service_role_key.strip():
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Supabase server configuration is incomplete.",
        )

    _prevalidate_repair_payload(payload)

    validated_signed_url: str | None = None
    if payload.signed_url:
        validated_signed_url = validate_signed_supabase_url(
            payload.signed_url,
            settings.supabase_url,
        )

    supabase = get_supabase_client(settings)
    content_record = await verify_content_ownership(
        supabase,
        payload.content_id,
        payload.user_id,
    )

    if validated_signed_url is not None:
        validated_signed_url = validate_signed_supabase_url(
            validated_signed_url,
            settings.supabase_url,
            expected_bucket=content_record.get("storage_bucket"),
            expected_storage_path=content_record.get("storage_path"),
        )
    else:
        source_bucket = (
            (content_record or {}).get("storage_bucket")
            or (content_record or {}).get("bucket_name")
            or "original-media"
        )
        source_path = (
            (content_record or {}).get("storage_path")
            or (content_record or {}).get("file_path")
        )
        if not source_path:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Original video storage path not found for content record.",
            )
        validated_signed_url = await create_download_signed_url(
            client=supabase,
            bucket=source_bucket,
            storage_path=source_path,
            expiry_seconds=settings.signed_url_expiry_seconds,
        )

    if settings.temp_work_dir:
        Path(settings.temp_work_dir).mkdir(parents=True, exist_ok=True)
    work_dir = Path(
        tempfile.mkdtemp(
            prefix=f"cg_repair_{payload.content_id}_",
            dir=settings.temp_work_dir or None,
        )
    )
    started_monotonic = time.monotonic()

    def _remaining_processing_budget() -> float:
        elapsed = time.monotonic() - started_monotonic
        remaining = float(settings.max_processing_seconds) - elapsed
        if remaining <= 0:
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Maximum processing duration exceeded.",
            )
        return remaining

    try:
        input_video_path = work_dir / "source_video"
        video_path = await download_video_with_limits(
            validated_signed_url,
            input_video_path,
            settings,
        )
        metadata = await probe_video_metadata(
            video_path,
            settings,
            timeout_seconds=_remaining_processing_budget(),
        )

        visual_intervals = normalize_visual_intervals(
            payload.visual_repairs,
            metadata.duration_seconds,
            settings.default_frame_repair_window_seconds,
            settings.frame_interval_seconds,
        )
        audio_intervals = normalize_audio_intervals(
            payload.audio_repairs,
            metadata.duration_seconds,
            settings.frame_interval_seconds,
        )

        if not visual_intervals and not audio_intervals:
            raise HTTPException(
                status_code=422,
                detail="No valid repair intervals remain within video duration.",
            )

        repaired_output_path = work_dir / "repaired.mp4"
        await repair_video_with_ffmpeg(
            video_path=video_path,
            output_path=repaired_output_path,
            metadata=metadata,
            visual_intervals=visual_intervals,
            audio_intervals=audio_intervals,
            settings=settings,
            timeout_seconds=_remaining_processing_budget(),
        )

        repaired_file_size = repaired_output_path.stat().st_size
        repaired_storage_path = f"{payload.user_id}/{payload.content_id}/repaired/repaired.mp4"
        async with storage_upload_session():
            repaired_signed_url = await upload_file_and_sign(
                client=supabase,
                bucket=settings.repaired_videos_bucket,
                storage_path=repaired_storage_path,
                local_file=repaired_output_path,
                content_type="video/mp4",
                signed_url_expiry_seconds=settings.signed_url_expiry_seconds,
            )

        return RepairVideoResponse(
            success=True,
            content_id=payload.content_id,
            repaired_video=RepairedVideoResult(
                storage_bucket=settings.repaired_videos_bucket,
                storage_path=repaired_storage_path,
                signed_url=repaired_signed_url,
                duration_seconds=metadata.duration_seconds,
                file_size_bytes=repaired_file_size,
            ),
            applied_visual_repairs=len(visual_intervals),
            applied_audio_repairs=len(audio_intervals) if metadata.has_audio else 0,
        )
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)
