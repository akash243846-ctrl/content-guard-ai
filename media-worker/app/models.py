from typing import Optional
from uuid import UUID
from pydantic import BaseModel, Field


class ProcessVideoRequest(BaseModel):
    content_id: UUID
    user_id: UUID
    signed_url: str = Field(..., min_length=10, max_length=4096)
    frame_interval_seconds: Optional[float] = Field(
        default=None,
        gt=0.0,
        le=60.0,
        description="Optional override for frame sampling interval in seconds.",
    )


class ExtractedFrameResult(BaseModel):
    timestamp_seconds: float | int
    storage_path: str
    signed_url: str


class ExtractedAudioResult(BaseModel):
    available: bool
    storage_path: Optional[str] = None
    signed_url: Optional[str] = None


class ProcessVideoResponse(BaseModel):
    success: bool = True
    content_id: UUID
    frames: list[ExtractedFrameResult]
    audio: ExtractedAudioResult


class HealthResponse(BaseModel):
    status: str
    service: str
    ffmpeg_available: bool
    ffprobe_available: bool
    supabase_configured: bool
