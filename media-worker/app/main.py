import asyncio
import logging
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
)
from .security import validate_signed_supabase_url, verify_worker_secret
from .supabase_service import (
    get_supabase_client,
    storage_upload_session,
    upload_file_and_sign,
    verify_content_ownership,
)
from .video_processor import (
    download_video_with_limits,
    extract_audio_track,
    extract_video_frames,
    probe_video_metadata,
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
