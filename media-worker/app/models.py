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


class VisualRepairInstruction(BaseModel):
    timestamp_start_seconds: Optional[float] = Field(default=None, ge=0.0)
    timestamp_end_seconds: Optional[float] = Field(default=None, ge=0.0)
    start_timestamp_seconds: Optional[float] = Field(default=None, ge=0.0)
    end_timestamp_seconds: Optional[float] = Field(default=None, ge=0.0)
    timestamp_seconds: Optional[float] = Field(default=None, ge=0.0)
    frame_number: Optional[int] = Field(default=None, ge=1)
    action: str = Field(default="BLUR", min_length=1, max_length=32)
    reason: Optional[str] = Field(default=None, max_length=1000)


class AudioRepairInstruction(BaseModel):
    timestamp_start_seconds: Optional[float] = Field(default=None, ge=0.0)
    timestamp_end_seconds: Optional[float] = Field(default=None, ge=0.0)
    start_timestamp_seconds: Optional[float] = Field(default=None, ge=0.0)
    end_timestamp_seconds: Optional[float] = Field(default=None, ge=0.0)
    action: str = Field(default="MUTE", min_length=1, max_length=32)
    reason: Optional[str] = Field(default=None, max_length=1000)


class RepairVideoRequest(BaseModel):
    content_id: UUID
    user_id: UUID
    signed_url: Optional[str] = Field(default=None, min_length=10, max_length=4096)
    visual_repairs: list[VisualRepairInstruction] = Field(default_factory=list)
    audio_repairs: list[AudioRepairInstruction] = Field(default_factory=list)


class RepairedVideoResult(BaseModel):
    storage_bucket: str
    storage_path: str
    signed_url: str
    duration_seconds: float
    file_size_bytes: int


class RepairVideoResponse(BaseModel):
    success: bool = True
    content_id: UUID
    repaired_video: RepairedVideoResult
    applied_visual_repairs: int
    applied_audio_repairs: int

