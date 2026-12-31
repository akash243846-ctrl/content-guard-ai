from functools import lru_cache
from pathlib import Path
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

_ENV_FILE = Path(__file__).resolve().parent.parent / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(_ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    supabase_url: str = Field(default="")
    supabase_service_role_key: str = Field(default="")
    media_worker_secret: str = Field(default="")

    port: int = Field(default=8000, ge=1, le=65535)
    log_level: str = Field(default="INFO")

    # Frame extraction & processing bounds
    frame_interval_seconds: float = Field(default=1.0, gt=0.0, le=60.0)
    max_frames: int = Field(default=120, ge=1, le=1000)
    max_video_size_bytes: int = Field(default=209_715_200, ge=1024)  # 200 MB
    max_audio_size_bytes: int = Field(default=52_428_800, ge=1024)   # 50 MB
    max_video_duration_seconds: float = Field(default=0.0, ge=0.0)
    max_processing_seconds: int = Field(default=180, ge=5, le=1800)
    download_timeout_seconds: int = Field(default=60, ge=5, le=600)
    signed_url_expiry_seconds: int = Field(default=600, ge=60, le=86400)

    # Private Supabase Storage bucket names
    extracted_frames_bucket: str = Field(default="extracted-frames")
    processed_audio_bucket: str = Field(default="processed-audio")
    repaired_videos_bucket: str = Field(default="repaired-videos")

    # Video repair settings
    repair_blur_radius: int = Field(default=45, ge=2, le=200)
    default_frame_repair_window_seconds: float = Field(default=1.0, gt=0.0, le=60.0)

    # FFmpeg binaries & workspace
    ffmpeg_bin: str = Field(default="ffmpeg")
    ffprobe_bin: str = Field(default="ffprobe")
    temp_work_dir: str | None = Field(default=None)

    allowed_video_content_types: tuple[str, ...] = (
        "video/mp4",
        "video/webm",
        "video/quicktime",
        "application/octet-stream",
        "binary/octet-stream",
    )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
