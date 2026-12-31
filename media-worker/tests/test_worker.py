from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.main import app
from app.video_processor import ExtractedFrame, VideoMetadata


@pytest.fixture
def test_settings(tmp_path: Path) -> Settings:
    return Settings(
        supabase_url="https://exampleproj.supabase.co",
        supabase_service_role_key="service-role-test-key",
        media_worker_secret="super-secret-worker-token",
        temp_work_dir=str(tmp_path),
    )


@pytest.fixture
def client(test_settings: Settings):
    app.dependency_overrides[get_settings] = lambda: test_settings
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def test_health_endpoint(client: TestClient, test_settings: Settings):
    with patch("app.main.get_settings", return_value=test_settings):
        res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "contentguard-media-worker"
    assert body["supabase_configured"] is True


def test_process_video_rejects_missing_or_invalid_secret(client: TestClient):
    payload = {
        "content_id": str(uuid4()),
        "user_id": str(uuid4()),
        "signed_url": "https://exampleproj.supabase.co/storage/v1/object/sign/original-media/u/c/v.mp4?token=abc",
    }

    res_missing = client.post("/process-video", json=payload)
    assert res_missing.status_code == 401

    res_wrong = client.post(
        "/process-video",
        json=payload,
        headers={"X-Media-Worker-Secret": "wrong-secret"},
    )
    assert res_wrong.status_code == 401


def test_process_video_rejects_non_supabase_signed_url_host(client: TestClient):
    payload = {
        "content_id": str(uuid4()),
        "user_id": str(uuid4()),
        "signed_url": "https://evil.example.com/storage/v1/object/sign/original-media/u/c/v.mp4?token=abc",
    }
    res = client.post(
        "/process-video",
        json=payload,
        headers={"X-Media-Worker-Secret": "super-secret-worker-token"},
    )
    assert res.status_code == 422
    assert "host" in res.json()["detail"].lower()


def test_process_video_rejects_http_and_private_ip_ssrf(client: TestClient):
    payload = {
        "content_id": str(uuid4()),
        "user_id": str(uuid4()),
        "signed_url": "http://169.254.169.254/latest/meta-data/?token=abc",
    }
    res = client.post(
        "/process-video",
        json=payload,
        headers={"X-Media-Worker-Secret": "super-secret-worker-token"},
    )
    assert res.status_code == 422


def test_process_video_success_with_frames_and_audio_and_cleanup(
    client: TestClient,
    tmp_path: Path,
):
    content_id = uuid4()
    user_id = uuid4()
    signed_input = f"https://exampleproj.supabase.co/storage/v1/object/sign/original-media/{user_id}/{content_id}/clip.mp4?token=validtoken"

    async def fake_download(url: str, dest: Path, settings: Settings):
        dest.write_bytes(b"fake-mp4-data")
        return dest

    async def fake_extract_frames(
        video_path: Path,
        frames_dir: Path,
        interval_seconds: float,
        settings: Settings,
        timeout_seconds: float,
    ):
        frames_dir.mkdir(parents=True, exist_ok=True)
        f1 = frames_dir / "frame_0001.jpg"
        f2 = frames_dir / "frame_0002.jpg"
        f1.write_bytes(b"jpg1")
        f2.write_bytes(b"jpg2")
        return [
            ExtractedFrame(file_path=f1, timestamp_seconds=0),
            ExtractedFrame(file_path=f2, timestamp_seconds=1),
        ]

    async def fake_extract_audio(
        video_path: Path,
        audio_path: Path,
        has_audio: bool,
        settings: Settings,
        timeout_seconds: float,
    ):
        audio_path.parent.mkdir(parents=True, exist_ok=True)
        audio_path.write_bytes(b"RIFFwavdata")
        return audio_path

    async def fake_upload_and_sign(
        client,
        bucket: str,
        storage_path: str,
        local_file: Path,
        content_type: str,
        signed_url_expiry_seconds: int,
    ):
        return f"https://exampleproj.supabase.co/storage/v1/object/sign/{bucket}/{storage_path}?token=out"

    with (
        patch("app.main.get_supabase_client", return_value=MagicMock()),
        patch(
            "app.main.verify_content_ownership",
            new=AsyncMock(return_value={"id": str(content_id), "user_id": str(user_id), "content_type": "video"}),
        ),
        patch("app.main.download_video_with_limits", side_effect=fake_download),
        patch(
            "app.main.probe_video_metadata",
            new=AsyncMock(
                return_value=VideoMetadata(
                    duration_seconds=2.0,
                    has_audio=True,
                    video_codec="h264",
                    format_name="mov,mp4,m4a,3gp,3g2,mj2",
                    width=1280,
                    height=720,
                )
            ),
        ),
        patch("app.main.extract_video_frames", side_effect=fake_extract_frames),
        patch("app.main.extract_audio_track", side_effect=fake_extract_audio),
        patch("app.main.upload_file_and_sign", side_effect=fake_upload_and_sign),
    ):
        res = client.post(
            "/process-video",
            json={
                "content_id": str(content_id),
                "user_id": str(user_id),
                "signed_url": signed_input,
            },
            headers={"X-Media-Worker-Secret": "super-secret-worker-token"},
        )

    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert data["content_id"] == str(content_id)
    assert len(data["frames"]) == 2
    assert data["frames"][0]["timestamp_seconds"] == 0
    assert data["frames"][0]["storage_path"] == f"{user_id}/{content_id}/frames/frame_0001.jpg"
    assert data["frames"][1]["timestamp_seconds"] == 1
    assert data["frames"][1]["storage_path"] == f"{user_id}/{content_id}/frames/frame_0002.jpg"
    assert data["audio"]["available"] is True
    assert data["audio"]["storage_path"] == f"{user_id}/{content_id}/audio/audio.wav"
    assert data["audio"]["signed_url"].startswith("https://")
    # Ensure temporary processing folder was cleaned up
    assert list(tmp_path.iterdir()) == []


def test_process_video_handles_silent_video_without_audio(
    client: TestClient,
    tmp_path: Path,
):
    content_id = uuid4()
    user_id = uuid4()
    signed_input = f"https://exampleproj.supabase.co/storage/v1/object/sign/original-media/{user_id}/{content_id}/silent.mp4?token=validtoken"

    async def fake_download(url: str, dest: Path, settings: Settings):
        dest.write_bytes(b"fake-mp4-data")
        return dest

    async def fake_extract_frames(
        video_path: Path,
        frames_dir: Path,
        interval_seconds: float,
        settings: Settings,
        timeout_seconds: float,
    ):
        frames_dir.mkdir(parents=True, exist_ok=True)
        f1 = frames_dir / "frame_0001.jpg"
        f1.write_bytes(b"jpg1")
        return [ExtractedFrame(file_path=f1, timestamp_seconds=0)]

    async def fake_upload_and_sign(
        client,
        bucket: str,
        storage_path: str,
        local_file: Path,
        content_type: str,
        signed_url_expiry_seconds: int,
    ):
        return f"https://exampleproj.supabase.co/storage/v1/object/sign/{bucket}/{storage_path}?token=out"

    with (
        patch("app.main.get_supabase_client", return_value=MagicMock()),
        patch(
            "app.main.verify_content_ownership",
            new=AsyncMock(return_value={"id": str(content_id), "user_id": str(user_id), "content_type": "video"}),
        ),
        patch("app.main.download_video_with_limits", side_effect=fake_download),
        patch(
            "app.main.probe_video_metadata",
            new=AsyncMock(
                return_value=VideoMetadata(
                    duration_seconds=1.2,
                    has_audio=False,
                    video_codec="h264",
                    format_name="mp4",
                    width=640,
                    height=480,
                )
            ),
        ),
        patch("app.main.extract_video_frames", side_effect=fake_extract_frames),
        patch("app.main.upload_file_and_sign", side_effect=fake_upload_and_sign),
    ):
        res = client.post(
            "/process-video",
            json={
                "content_id": str(content_id),
                "user_id": str(user_id),
                "signed_url": signed_input,
            },
            headers={"X-Media-Worker-Secret": "super-secret-worker-token"},
        )

    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert len(data["frames"]) == 1
    assert data["audio"] == {
        "available": False,
        "storage_path": None,
        "signed_url": None,
    }
    assert list(tmp_path.iterdir()) == []


def test_showinfo_timestamp_parser_and_cleanup_on_failure(
    client: TestClient,
    tmp_path: Path,
):
    from app.video_processor import SHOWINFO_RE, _normalize_timestamp

    sample_log = (
        "[Parsed_showinfo_1 @ 0x55a1] n:   0 pts:      0 pts_time:0.5   pos:   123\n"
        "[Parsed_showinfo_1 @ 0x55a1] n:   1 pts:  90000 pts_time:1.5   pos:  4567\n"
        "[Parsed_showinfo_1 @ 0x55a1] n:   2 pts: 180000 pts_time:2     pos:  8910\n"
    )
    matches = [(int(m.group(1)), _normalize_timestamp(float(m.group(2)))) for m in SHOWINFO_RE.finditer(sample_log)]
    assert matches == [(0, 0.5), (1, 1.5), (2, 2)]

    content_id = uuid4()
    user_id = uuid4()
    signed_input = f"https://exampleproj.supabase.co/storage/v1/object/sign/original-media/{user_id}/{content_id}/bad.mp4?token=validtoken"

    from fastapi import HTTPException

    with (
        patch("app.main.get_supabase_client", return_value=MagicMock()),
        patch(
            "app.main.verify_content_ownership",
            new=AsyncMock(return_value={"id": str(content_id), "user_id": str(user_id), "content_type": "video"}),
        ),
        patch(
            "app.main.download_video_with_limits",
            new=AsyncMock(side_effect=HTTPException(status_code=413, detail="Too large")),
        ),
    ):
        res = client.post(
            "/process-video",
            json={
                "content_id": str(content_id),
                "user_id": str(user_id),
                "signed_url": signed_input,
            },
            headers={"X-Media-Worker-Secret": "super-secret-worker-token"},
        )

    assert res.status_code == 413
    assert list(tmp_path.iterdir()) == []


def test_verify_content_ownership_enforces_user_and_type():
    import asyncio
    from fastapi import HTTPException
    from app.supabase_service import verify_content_ownership

    owner_id = uuid4()
    other_id = uuid4()
    cid = uuid4()

    def make_client(rows):
        exec_res = MagicMock()
        exec_res.data = rows
        chain = MagicMock()
        chain.select.return_value = chain
        chain.eq.return_value = chain
        chain.limit.return_value = chain
        chain.execute.return_value = exec_res
        mock_sb = MagicMock()
        mock_sb.table.return_value = chain
        return mock_sb

    async def _run():
        with pytest.raises(HTTPException) as exc_404:
            await verify_content_ownership(make_client([]), cid, owner_id)
        assert exc_404.value.status_code == 404

        with pytest.raises(HTTPException) as exc_403:
            await verify_content_ownership(
                make_client([{"id": str(cid), "user_id": str(owner_id), "content_type": "video"}]),
                cid,
                other_id,
            )
        assert exc_403.value.status_code == 403

        with pytest.raises(HTTPException) as exc_422:
            await verify_content_ownership(
                make_client([{"id": str(cid), "user_id": str(owner_id), "content_type": "image"}]),
                cid,
                owner_id,
            )
        assert exc_422.value.status_code == 422

    asyncio.run(_run())


def test_health_endpoint_reports_unconfigured_supabase_when_secrets_blank(tmp_path: Path):
    blank_settings = Settings(
        supabase_url="https://exampleproj.supabase.co",
        supabase_service_role_key="",
        media_worker_secret="",
        temp_work_dir=str(tmp_path),
    )
    with patch("app.main.get_settings", return_value=blank_settings):
        with TestClient(app) as c:
            res = c.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["ffmpeg_available"] is True
    assert body["ffprobe_available"] is True
    assert body["supabase_configured"] is False


def test_process_video_rejects_signed_url_bucket_or_path_mismatch(client: TestClient):
    content_id = uuid4()
    user_id = uuid4()
    mismatched_signed = (
        f"https://exampleproj.supabase.co/storage/v1/object/sign/original-media/"
        f"{user_id}/{content_id}/other.mp4?token=validtoken"
    )

    with (
        patch("app.main.get_supabase_client", return_value=MagicMock()),
        patch(
            "app.main.verify_content_ownership",
            new=AsyncMock(
                return_value={
                    "id": str(content_id),
                    "user_id": str(user_id),
                    "content_type": "video",
                    "storage_bucket": "original-media",
                    "storage_path": f"{user_id}/{content_id}/expected.mp4",
                }
            ),
        ),
    ):
        res = client.post(
            "/process-video",
            json={
                "content_id": str(content_id),
                "user_id": str(user_id),
                "signed_url": mismatched_signed,
            },
            headers={"X-Media-Worker-Secret": "super-secret-worker-token"},
        )

    assert res.status_code == 422
    assert "does not match" in res.json()["detail"].lower()


def _generate_sample_mp4(target: Path, include_audio: bool) -> None:
    import subprocess
    from app.video_processor import resolve_media_binary

    ffmpeg_exec = resolve_media_binary("ffmpeg")
    assert ffmpeg_exec, "FFmpeg binary must be installed to run real media extraction tests."

    cmd = [
        ffmpeg_exec,
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "lavfi",
        "-i",
        "testsrc=duration=2:size=320x240:rate=10",
    ]
    if include_audio:
        cmd.extend(["-f", "lavfi", "-i", "sine=frequency=440:duration=2"])
    cmd.extend(["-c:v", "libx264", "-pix_fmt", "yuv420p"])
    if include_audio:
        cmd.extend(["-c:a", "aac", "-shortest"])
    else:
        cmd.append("-an")
    cmd.append(str(target))
    subprocess.run(cmd, check=True)


def test_real_ffmpeg_extraction_with_audio(tmp_path: Path):
    work_root = tmp_path / "work"
    work_root.mkdir()
    sample_video = tmp_path / "sample_with_audio.mp4"
    _generate_sample_mp4(sample_video, include_audio=True)

    settings = Settings(
        supabase_url="https://exampleproj.supabase.co",
        supabase_service_role_key="service-role-test-key",
        media_worker_secret="super-secret-worker-token",
        temp_work_dir=str(work_root),
    )

    content_id = uuid4()
    user_id = uuid4()
    object_path = f"{user_id}/{content_id}/sample_with_audio.mp4"
    signed_input = f"https://exampleproj.supabase.co/storage/v1/object/sign/original-media/{object_path}?token=valid"

    uploaded_objects: list[tuple[str, str, str, bytes]] = []

    async def copy_sample(url: str, dest: Path, cfg: Settings):
        dest.write_bytes(sample_video.read_bytes())
        return dest

    async def capture_upload(client, bucket: str, storage_path: str, local_file: Path, content_type: str, signed_url_expiry_seconds: int):
        data = local_file.read_bytes()
        uploaded_objects.append((bucket, storage_path, content_type, data))
        return f"https://exampleproj.supabase.co/storage/v1/object/sign/{bucket}/{storage_path}?token=out"

    app.dependency_overrides[get_settings] = lambda: settings
    try:
        with (
            TestClient(app) as c,
            patch("app.main.get_supabase_client", return_value=MagicMock()),
            patch(
                "app.main.verify_content_ownership",
                new=AsyncMock(
                    return_value={
                        "id": str(content_id),
                        "user_id": str(user_id),
                        "content_type": "video",
                        "storage_bucket": "original-media",
                        "storage_path": object_path,
                    }
                ),
            ),
            patch("app.main.download_video_with_limits", side_effect=copy_sample),
            patch("app.main.upload_file_and_sign", side_effect=capture_upload),
        ):
            res = c.post(
                "/process-video",
                json={"content_id": str(content_id), "user_id": str(user_id), "signed_url": signed_input},
                headers={"X-Media-Worker-Secret": "super-secret-worker-token"},
            )
    finally:
        app.dependency_overrides.clear()

    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert len(body["frames"]) >= 2
    timestamps = [frame["timestamp_seconds"] for frame in body["frames"]]
    assert timestamps == sorted(timestamps)
    assert body["audio"]["available"] is True
    assert body["audio"]["storage_path"] == f"{user_id}/{content_id}/audio/audio.wav"

    jpeg_uploads = [u for u in uploaded_objects if u[0] == "extracted-frames"]
    wav_uploads = [u for u in uploaded_objects if u[0] == "processed-audio"]
    assert len(jpeg_uploads) == len(body["frames"])
    assert all(item[3].startswith(b"\xff\xd8\xff") for item in jpeg_uploads)
    assert len(wav_uploads) == 1
    assert wav_uploads[0][3].startswith(b"RIFF") and b"WAVE" in wav_uploads[0][3][:16]
    assert list(work_root.iterdir()) == []


def test_real_ffmpeg_extraction_silent_video(tmp_path: Path):
    work_root = tmp_path / "work"
    work_root.mkdir()
    sample_video = tmp_path / "sample_silent.mp4"
    _generate_sample_mp4(sample_video, include_audio=False)

    settings = Settings(
        supabase_url="https://exampleproj.supabase.co",
        supabase_service_role_key="service-role-test-key",
        media_worker_secret="super-secret-worker-token",
        temp_work_dir=str(work_root),
    )

    content_id = uuid4()
    user_id = uuid4()
    object_path = f"{user_id}/{content_id}/sample_silent.mp4"
    signed_input = f"https://exampleproj.supabase.co/storage/v1/object/sign/original-media/{object_path}?token=valid"

    async def copy_sample(url: str, dest: Path, cfg: Settings):
        dest.write_bytes(sample_video.read_bytes())
        return dest

    async def capture_upload(client, bucket: str, storage_path: str, local_file: Path, content_type: str, signed_url_expiry_seconds: int):
        return f"https://exampleproj.supabase.co/storage/v1/object/sign/{bucket}/{storage_path}?token=out"

    app.dependency_overrides[get_settings] = lambda: settings
    try:
        with (
            TestClient(app) as c,
            patch("app.main.get_supabase_client", return_value=MagicMock()),
            patch(
                "app.main.verify_content_ownership",
                new=AsyncMock(
                    return_value={
                        "id": str(content_id),
                        "user_id": str(user_id),
                        "content_type": "video",
                        "storage_bucket": "original-media",
                        "storage_path": object_path,
                    }
                ),
            ),
            patch("app.main.download_video_with_limits", side_effect=copy_sample),
            patch("app.main.upload_file_and_sign", side_effect=capture_upload),
        ):
            res = c.post(
                "/process-video",
                json={"content_id": str(content_id), "user_id": str(user_id), "signed_url": signed_input},
                headers={"X-Media-Worker-Secret": "super-secret-worker-token"},
            )
    finally:
        app.dependency_overrides.clear()

    assert res.status_code == 200
    body = res.json()
    assert len(body["frames"]) >= 2
    assert body["audio"] == {"available": False, "storage_path": None, "signed_url": None}
    assert list(work_root.iterdir()) == []


def test_real_ffprobe_rejects_corrupted_video_and_cleans_up(tmp_path: Path):
    work_root = tmp_path / "work"
    work_root.mkdir()

    settings = Settings(
        supabase_url="https://exampleproj.supabase.co",
        supabase_service_role_key="service-role-test-key",
        media_worker_secret="super-secret-worker-token",
        temp_work_dir=str(work_root),
    )

    content_id = uuid4()
    user_id = uuid4()
    object_path = f"{user_id}/{content_id}/corrupt.mp4"
    signed_input = f"https://exampleproj.supabase.co/storage/v1/object/sign/original-media/{object_path}?token=valid"

    async def write_corrupt(url: str, dest: Path, cfg: Settings):
        dest.write_bytes(b"corrupted-not-an-mp4-container-payload")
        return dest

    app.dependency_overrides[get_settings] = lambda: settings
    try:
        with (
            TestClient(app) as c,
            patch("app.main.get_supabase_client", return_value=MagicMock()),
            patch(
                "app.main.verify_content_ownership",
                new=AsyncMock(
                    return_value={
                        "id": str(content_id),
                        "user_id": str(user_id),
                        "content_type": "video",
                        "storage_bucket": "original-media",
                        "storage_path": object_path,
                    }
                ),
            ),
            patch("app.main.download_video_with_limits", side_effect=write_corrupt),
        ):
            res = c.post(
                "/process-video",
                json={"content_id": str(content_id), "user_id": str(user_id), "signed_url": signed_input},
                headers={"X-Media-Worker-Secret": "super-secret-worker-token"},
            )
    finally:
        app.dependency_overrides.clear()

    assert res.status_code == 422
    assert list(work_root.iterdir()) == []


def test_upload_file_and_sign_retries_on_transient_read_error(tmp_path: Path):
    import asyncio
    import httpx
    from app.supabase_service import upload_file_and_sign

    sample = tmp_path / "frame_0005.jpg"
    sample.write_bytes(b"\xff\xd8\xff\xe0jpeg")

    attempts = {"count": 0}
    bucket_mock = MagicMock()

    def flaky_upload(*args, **kwargs):
        attempts["count"] += 1
        if attempts["count"] < 2:
            raise httpx.ReadError("simulated transient socket reset")
        return {"path": "frame_0005.jpg"}

    bucket_mock.upload.side_effect = flaky_upload
    bucket_mock.create_signed_url.return_value = {
        "signedURL": "https://exampleproj.supabase.co/storage/v1/object/sign/extracted-frames/frame_0005.jpg?token=ok"
    }
    client_mock = MagicMock()
    client_mock.storage.from_.return_value = bucket_mock

    signed = asyncio.run(
        upload_file_and_sign(
            client=client_mock,
            bucket="extracted-frames",
            storage_path="u/c/frames/frame_0005.jpg",
            local_file=sample,
            content_type="image/jpeg",
            signed_url_expiry_seconds=300,
        )
    )
    assert attempts["count"] == 2
    assert signed.startswith("https://")


def test_repair_video_rejects_missing_or_invalid_secret(client: TestClient):
    payload = {
        "content_id": str(uuid4()),
        "user_id": str(uuid4()),
        "signed_url": "https://exampleproj.supabase.co/storage/v1/object/sign/original-media/u/c/v.mp4?token=abc",
        "visual_repairs": [{"timestamp_start_seconds": 0, "timestamp_end_seconds": 1, "action": "BLUR"}],
        "audio_repairs": [],
    }

    res_missing = client.post("/repair-video", json=payload)
    assert res_missing.status_code == 401

    res_wrong = client.post(
        "/repair-video",
        json=payload,
        headers={"X-Media-Worker-Secret": "wrong-secret"},
    )
    assert res_wrong.status_code == 401


def test_repair_video_validation_errors(client: TestClient):
    headers = {"X-Media-Worker-Secret": "super-secret-worker-token"}
    cid = str(uuid4())
    uid = str(uuid4())
    valid_url = f"https://exampleproj.supabase.co/storage/v1/object/sign/original-media/{uid}/{cid}/v.mp4?token=abc"

    # Empty repairs rejected with 422
    res_empty = client.post(
        "/repair-video",
        json={
            "content_id": cid,
            "user_id": uid,
            "signed_url": valid_url,
            "visual_repairs": [],
            "audio_repairs": [],
        },
        headers=headers,
    )
    assert res_empty.status_code == 422

    # Unsupported visual action rejected with 422
    res_bad_action = client.post(
        "/repair-video",
        json={
            "content_id": cid,
            "user_id": uid,
            "signed_url": valid_url,
            "visual_repairs": [{"timestamp_start_seconds": 0, "timestamp_end_seconds": 1, "action": "CROP"}],
        },
        headers=headers,
    )
    assert res_bad_action.status_code == 422

    # Unsupported audio action rejected with 422
    res_bad_audio_action = client.post(
        "/repair-video",
        json={
            "content_id": cid,
            "user_id": uid,
            "signed_url": valid_url,
            "audio_repairs": [{"timestamp_start_seconds": 0, "timestamp_end_seconds": 1, "action": "BEEP"}],
        },
        headers=headers,
    )
    assert res_bad_audio_action.status_code == 422

    # end <= start rejected with 422
    res_bad_range = client.post(
        "/repair-video",
        json={
            "content_id": cid,
            "user_id": uid,
            "signed_url": valid_url,
            "visual_repairs": [{"timestamp_start_seconds": 2.0, "timestamp_end_seconds": 1.0, "action": "BLUR"}],
        },
        headers=headers,
    )
    assert res_bad_range.status_code == 422

    # Negative timestamp rejected with 422
    res_negative = client.post(
        "/repair-video",
        json={
            "content_id": cid,
            "user_id": uid,
            "signed_url": valid_url,
            "audio_repairs": [{"timestamp_start_seconds": -1.0, "timestamp_end_seconds": 1.0, "action": "MUTE"}],
        },
        headers=headers,
    )
    assert res_negative.status_code == 422

    # Invalid host SSRF rejected with 422
    res_bad_host = client.post(
        "/repair-video",
        json={
            "content_id": cid,
            "user_id": uid,
            "signed_url": f"https://evil.example.com/storage/v1/object/sign/original-media/{uid}/{cid}/v.mp4?token=abc",
            "visual_repairs": [{"timestamp_start_seconds": 0, "timestamp_end_seconds": 1, "action": "BLUR"}],
        },
        headers=headers,
    )
    assert res_bad_host.status_code == 422


def test_repair_video_rejects_ownership_missing_storage_and_beyond_duration(
    client: TestClient,
    tmp_path: Path,
):
    from fastapi import HTTPException

    headers = {"X-Media-Worker-Secret": "super-secret-worker-token"}
    cid = str(uuid4())
    uid = str(uuid4())
    valid_url = f"https://exampleproj.supabase.co/storage/v1/object/sign/original-media/{uid}/{cid}/v.mp4?token=abc"

    # 403 / 404 propagated from ownership check
    with (
        patch("app.main.get_supabase_client", return_value=MagicMock()),
        patch(
            "app.main.verify_content_ownership",
            new=AsyncMock(side_effect=HTTPException(status_code=403, detail="Forbidden")),
        ),
    ):
        res_403 = client.post(
            "/repair-video",
            json={
                "content_id": cid,
                "user_id": uid,
                "signed_url": valid_url,
                "visual_repairs": [{"timestamp_start_seconds": 0, "timestamp_end_seconds": 1, "action": "BLUR"}],
            },
            headers=headers,
        )
    assert res_403.status_code == 403

    # Omitted signed_url when storage_path missing -> 404
    with (
        patch("app.main.get_supabase_client", return_value=MagicMock()),
        patch(
            "app.main.verify_content_ownership",
            new=AsyncMock(return_value={"id": cid, "user_id": uid, "content_type": "video"}),
        ),
    ):
        res_no_path = client.post(
            "/repair-video",
            json={
                "content_id": cid,
                "user_id": uid,
                "visual_repairs": [{"timestamp_start_seconds": 0, "timestamp_end_seconds": 1, "action": "BLUR"}],
            },
            headers=headers,
        )
    assert res_no_path.status_code == 404

    # Start beyond video duration -> 422 and temp folder cleaned
    async def fake_download(url: str, dest: Path, settings: Settings):
        dest.write_bytes(b"fake-mp4")
        return dest

    with (
        patch("app.main.get_supabase_client", return_value=MagicMock()),
        patch(
            "app.main.verify_content_ownership",
            new=AsyncMock(
                return_value={
                    "id": cid,
                    "user_id": uid,
                    "content_type": "video",
                    "storage_bucket": "original-media",
                    "storage_path": f"{uid}/{cid}/v.mp4",
                }
            ),
        ),
        patch("app.main.download_video_with_limits", side_effect=fake_download),
        patch(
            "app.main.probe_video_metadata",
            new=AsyncMock(
                return_value=VideoMetadata(
                    duration_seconds=3.0,
                    has_audio=True,
                    video_codec="h264",
                    format_name="mp4",
                    width=320,
                    height=240,
                )
            ),
        ),
    ):
        res_oob = client.post(
            "/repair-video",
            json={
                "content_id": cid,
                "user_id": uid,
                "signed_url": valid_url,
                "visual_repairs": [{"timestamp_start_seconds": 5.0, "timestamp_end_seconds": 6.0, "action": "BLUR"}],
            },
            headers=headers,
        )
    assert res_oob.status_code == 422
    assert list(tmp_path.iterdir()) == []


def test_repair_video_uses_download_signed_url_fallback_and_cleans_temp_dir(
    client: TestClient,
    tmp_path: Path,
):
    cid = str(uuid4())
    uid = str(uuid4())
    source_path = f"{uid}/{cid}/original.mp4"
    generated_download_url = (
        f"https://exampleproj.supabase.co/storage/v1/object/sign/original-media/{source_path}?token=dl"
    )
    uploaded: list[tuple[str, str, str, bytes]] = []

    async def fake_download(url: str, dest: Path, settings: Settings):
        assert url == generated_download_url
        dest.write_bytes(b"source-mp4")
        return dest

    async def fake_repair(video_path: Path, output_path: Path, metadata, visual_intervals, audio_intervals, settings, timeout_seconds):
        assert len(visual_intervals) == 1
        assert len(audio_intervals) == 1
        output_path.write_bytes(b"repaired-mp4-bytes")
        return output_path

    async def fake_upload_and_sign(client, bucket: str, storage_path: str, local_file: Path, content_type: str, signed_url_expiry_seconds: int):
        uploaded.append((bucket, storage_path, content_type, local_file.read_bytes()))
        return f"https://exampleproj.supabase.co/storage/v1/object/sign/{bucket}/{storage_path}?token=out"

    with (
        patch("app.main.get_supabase_client", return_value=MagicMock()),
        patch(
            "app.main.verify_content_ownership",
            new=AsyncMock(
                return_value={
                    "id": cid,
                    "user_id": uid,
                    "content_type": "video",
                    "storage_bucket": "original-media",
                    "storage_path": source_path,
                }
            ),
        ),
        patch(
            "app.main.create_download_signed_url",
            new=AsyncMock(return_value=generated_download_url),
        ) as mock_dl_sign,
        patch("app.main.download_video_with_limits", side_effect=fake_download),
        patch(
            "app.main.probe_video_metadata",
            new=AsyncMock(
                return_value=VideoMetadata(
                    duration_seconds=5.0,
                    has_audio=True,
                    video_codec="h264",
                    format_name="mp4",
                    width=640,
                    height=360,
                )
            ),
        ),
        patch("app.main.repair_video_with_ffmpeg", side_effect=fake_repair),
        patch("app.main.upload_file_and_sign", side_effect=fake_upload_and_sign),
    ):
        res = client.post(
            "/repair-video",
            json={
                "content_id": cid,
                "user_id": uid,
                "visual_repairs": [{"timestamp_seconds": 1.0, "action": "BLUR"}],
                "audio_repairs": [{"timestamp_start_seconds": 2.0, "timestamp_end_seconds": 4.0, "action": "MUTE"}],
            },
            headers={"X-Media-Worker-Secret": "super-secret-worker-token"},
        )

    assert res.status_code == 200, res.text
    mock_dl_sign.assert_called_once()
    body = res.json()
    assert body["success"] is True
    assert body["content_id"] == cid
    assert body["applied_visual_repairs"] == 1
    assert body["applied_audio_repairs"] == 1
    expected_path = f"{uid}/{cid}/repaired/repaired.mp4"
    assert uploaded == [("repaired-videos", expected_path, "video/mp4", b"repaired-mp4-bytes")]
    assert body["repaired_video"]["storage_bucket"] == "repaired-videos"
    assert body["repaired_video"]["storage_path"] == expected_path
    assert body["repaired_video"]["file_size_bytes"] == len(b"repaired-mp4-bytes")
    assert body["repaired_video"]["signed_url"].startswith(
        f"https://exampleproj.supabase.co/storage/v1/object/sign/repaired-videos/{expected_path}"
    )
    assert list(tmp_path.iterdir()) == []


def test_repair_video_works_when_temp_work_dir_is_none():
    default_temp_settings = Settings(
        supabase_url="https://exampleproj.supabase.co",
        supabase_service_role_key="service-role-test-key",
        media_worker_secret="super-secret-worker-token",
        temp_work_dir=None,
    )
    cid = str(uuid4())
    uid = str(uuid4())
    source_path = f"{uid}/{cid}/original.mp4"
    signed_url = f"https://exampleproj.supabase.co/storage/v1/object/sign/original-media/{source_path}?token=abc"

    async def fake_download(url: str, dest: Path, cfg: Settings):
        assert dest.parent.exists()
        dest.write_bytes(b"source-mp4")
        return dest

    async def fake_repair(video_path: Path, output_path: Path, metadata, visual_intervals, audio_intervals, settings, timeout_seconds):
        output_path.write_bytes(b"ok-mp4")
        return output_path

    async def fake_upload_and_sign(client, bucket: str, storage_path: str, local_file: Path, content_type: str, signed_url_expiry_seconds: int):
        return f"https://exampleproj.supabase.co/storage/v1/object/sign/{bucket}/{storage_path}?token=out"

    app.dependency_overrides[get_settings] = lambda: default_temp_settings
    try:
        with (
            TestClient(app) as c,
            patch("app.main.get_supabase_client", return_value=MagicMock()),
            patch(
                "app.main.verify_content_ownership",
                new=AsyncMock(
                    return_value={
                        "id": cid,
                        "user_id": uid,
                        "content_type": "video",
                        "storage_bucket": "original-media",
                        "storage_path": source_path,
                    }
                ),
            ),
            patch("app.main.download_video_with_limits", side_effect=fake_download),
            patch(
                "app.main.probe_video_metadata",
                new=AsyncMock(
                    return_value=VideoMetadata(
                        duration_seconds=3.0,
                        has_audio=False,
                        video_codec="h264",
                        format_name="mp4",
                        width=320,
                        height=240,
                    )
                ),
            ),
            patch("app.main.repair_video_with_ffmpeg", side_effect=fake_repair),
            patch("app.main.upload_file_and_sign", side_effect=fake_upload_and_sign),
        ):
            res = c.post(
                "/repair-video",
                json={
                    "content_id": cid,
                    "user_id": uid,
                    "signed_url": signed_url,
                    "visual_repairs": [{"start_timestamp_seconds": 0.0, "end_timestamp_seconds": 1.0, "action": "BLUR"}],
                },
                headers={"X-Media-Worker-Secret": "super-secret-worker-token"},
            )
    finally:
        app.dependency_overrides.clear()

    assert res.status_code == 200, res.text
    assert res.json()["applied_visual_repairs"] == 1
    assert res.json()["applied_audio_repairs"] == 0


def _generate_custom_mp4(target: Path, duration: int, include_audio: bool) -> None:
    import subprocess
    from app.video_processor import resolve_media_binary

    ffmpeg_exec = resolve_media_binary("ffmpeg")
    assert ffmpeg_exec, "FFmpeg binary must be installed to run real media repair tests."

    cmd = [
        ffmpeg_exec,
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "lavfi",
        "-i",
        f"testsrc=duration={duration}:size=320x240:rate=10",
    ]
    if include_audio:
        cmd.extend(["-f", "lavfi", "-i", f"sine=frequency=440:duration={duration}"])
    cmd.extend(["-c:v", "libx264", "-pix_fmt", "yuv420p"])
    if include_audio:
        cmd.extend(["-c:a", "aac", "-shortest"])
    else:
        cmd.append("-an")
    cmd.append(str(target))
    subprocess.run(cmd, check=True)


def _extract_pcm_stats(media_path: Path, start_s: float, duration_s: float) -> tuple[float, int]:
    import math
    import struct
    import subprocess
    import tempfile
    import wave
    from app.video_processor import resolve_media_binary

    ffmpeg_exec = resolve_media_binary("ffmpeg")
    with tempfile.TemporaryDirectory() as td:
        wav_path = Path(td) / "slice.wav"
        subprocess.run(
            [
                ffmpeg_exec,
                "-hide_banner",
                "-loglevel",
                "error",
                "-y",
                "-ss",
                str(start_s),
                "-t",
                str(duration_s),
                "-i",
                str(media_path),
                "-vn",
                "-ac",
                "1",
                "-ar",
                "16000",
                "-f",
                "wav",
                str(wav_path),
            ],
            check=True,
        )
        with wave.open(str(wav_path), "rb") as wf:
            frames = wf.readframes(wf.getnframes())
    samples = struct.unpack(f"<{len(frames) // 2}h", frames)
    assert len(samples) > 0
    rms = math.sqrt(sum(s * s for s in samples) / len(samples))
    peak = max(abs(s) for s in samples)
    return rms, peak


def _extract_rgb_frame(media_path: Path, timestamp_s: float) -> bytes:
    import subprocess
    from app.video_processor import resolve_media_binary

    ffmpeg_exec = resolve_media_binary("ffmpeg")
    proc = subprocess.run(
        [
            ffmpeg_exec,
            "-hide_banner",
            "-loglevel",
            "error",
            "-ss",
            str(timestamp_s),
            "-i",
            str(media_path),
            "-vframes",
            "1",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "pipe:1",
        ],
        capture_output=True,
        check=True,
    )
    return proc.stdout


def _horizontal_edge_energy(rgb_bytes: bytes, width: int = 320) -> float:
    stride = width * 3
    total = 0
    count = 0
    for row_start in range(0, len(rgb_bytes), stride):
        row = rgb_bytes[row_start : row_start + stride]
        for idx in range(0, len(row) - 3, 3):
            total += abs(row[idx + 3] - row[idx])
            count += 1
    return total / max(count, 1)


def test_real_ffmpeg_repair_blur_and_mute_preserves_safe_segments(tmp_path: Path):
    import asyncio
    from app.video_processor import probe_video_metadata

    work_root = tmp_path / "work"
    work_root.mkdir()
    sample_video = tmp_path / "sample_4s.mp4"
    _generate_custom_mp4(sample_video, duration=4, include_audio=True)

    settings = Settings(
        supabase_url="https://exampleproj.supabase.co",
        supabase_service_role_key="service-role-test-key",
        media_worker_secret="super-secret-worker-token",
        temp_work_dir=str(work_root),
    )

    cid = uuid4()
    uid = uuid4()
    object_path = f"{uid}/{cid}/sample_4s.mp4"
    signed_input = f"https://exampleproj.supabase.co/storage/v1/object/sign/original-media/{object_path}?token=valid"

    repaired_copy = tmp_path / "repaired_out.mp4"

    async def copy_sample(url: str, dest: Path, cfg: Settings):
        dest.write_bytes(sample_video.read_bytes())
        return dest

    async def capture_upload(client, bucket: str, storage_path: str, local_file: Path, content_type: str, signed_url_expiry_seconds: int):
        assert bucket == "repaired-videos"
        assert content_type == "video/mp4"
        repaired_copy.write_bytes(local_file.read_bytes())
        return f"https://exampleproj.supabase.co/storage/v1/object/sign/{bucket}/{storage_path}?token=repaired"

    app.dependency_overrides[get_settings] = lambda: settings
    try:
        with (
            TestClient(app) as c,
            patch("app.main.get_supabase_client", return_value=MagicMock()),
            patch(
                "app.main.verify_content_ownership",
                new=AsyncMock(
                    return_value={
                        "id": str(cid),
                        "user_id": str(uid),
                        "content_type": "video",
                        "storage_bucket": "original-media",
                        "storage_path": object_path,
                    }
                ),
            ),
            patch("app.main.download_video_with_limits", side_effect=copy_sample),
            patch("app.main.upload_file_and_sign", side_effect=capture_upload),
        ):
            res = c.post(
                "/repair-video",
                json={
                    "content_id": str(cid),
                    "user_id": str(uid),
                    "signed_url": signed_input,
                    "visual_repairs": [
                        {"timestamp_start_seconds": 0.0, "timestamp_end_seconds": 1.0, "action": "BLUR"},
                        {"timestamp_seconds": 1.0, "action": "BLUR"},
                    ],
                    "audio_repairs": [
                        {"timestamp_start_seconds": 1.0, "timestamp_end_seconds": 3.0, "action": "MUTE"},
                    ],
                },
                headers={"X-Media-Worker-Secret": "super-secret-worker-token"},
            )
    finally:
        app.dependency_overrides.clear()

    assert res.status_code == 200, res.text
    body = res.json()
    assert body["success"] is True
    assert body["content_id"] == str(cid)
    assert body["repaired_video"]["storage_path"] == f"{uid}/{cid}/repaired/repaired.mp4"
    assert repaired_copy.exists() and repaired_copy.stat().st_size > 0
    assert list(work_root.iterdir()) == []

    # Probe repaired MP4 via FFprobe
    repaired_meta = asyncio.run(probe_video_metadata(repaired_copy, settings, settings.max_processing_seconds))
    assert repaired_meta.has_audio is True
    assert 3.8 <= repaired_meta.duration_seconds <= 4.3

    # Verify audio: muted interval [1.2s..2.8s] near-zero vs preserved safe [0.1s..0.8s] and [3.2s..3.9s]
    safe1_rms, _ = _extract_pcm_stats(repaired_copy, 0.1, 0.7)
    muted_rms, muted_peak = _extract_pcm_stats(repaired_copy, 1.2, 1.6)
    safe2_rms, _ = _extract_pcm_stats(repaired_copy, 3.2, 0.7)
    assert safe1_rms > 1000
    assert safe2_rms > 1000
    assert muted_rms < 50
    assert muted_peak < 200

    # Verify visuals: blurred frame at t=0.5s lost sharp edge energy vs original & preserved frame at t=3.0s
    src_blurred_window = _extract_rgb_frame(sample_video, 0.5)
    rep_blurred_window = _extract_rgb_frame(repaired_copy, 0.5)
    src_safe_window = _extract_rgb_frame(sample_video, 3.0)
    rep_safe_window = _extract_rgb_frame(repaired_copy, 3.0)

    assert _horizontal_edge_energy(rep_blurred_window) < _horizontal_edge_energy(src_blurred_window) * 0.55
    assert _horizontal_edge_energy(rep_safe_window) > _horizontal_edge_energy(src_safe_window) * 0.80


def test_real_ffmpeg_repair_silent_video_cleanly(tmp_path: Path):
    import asyncio
    from app.video_processor import probe_video_metadata

    work_root = tmp_path / "work"
    work_root.mkdir()
    silent_video = tmp_path / "silent_3s.mp4"
    _generate_custom_mp4(silent_video, duration=3, include_audio=False)

    settings = Settings(
        supabase_url="https://exampleproj.supabase.co",
        supabase_service_role_key="service-role-test-key",
        media_worker_secret="super-secret-worker-token",
        temp_work_dir=str(work_root),
    )

    cid = uuid4()
    uid = uuid4()
    object_path = f"{uid}/{cid}/silent_3s.mp4"
    signed_input = f"https://exampleproj.supabase.co/storage/v1/object/sign/original-media/{object_path}?token=valid"
    repaired_copy = tmp_path / "silent_repaired.mp4"

    async def copy_sample(url: str, dest: Path, cfg: Settings):
        dest.write_bytes(silent_video.read_bytes())
        return dest

    async def capture_upload(client, bucket: str, storage_path: str, local_file: Path, content_type: str, signed_url_expiry_seconds: int):
        repaired_copy.write_bytes(local_file.read_bytes())
        return f"https://exampleproj.supabase.co/storage/v1/object/sign/{bucket}/{storage_path}?token=repaired"

    app.dependency_overrides[get_settings] = lambda: settings
    try:
        with (
            TestClient(app) as c,
            patch("app.main.get_supabase_client", return_value=MagicMock()),
            patch(
                "app.main.verify_content_ownership",
                new=AsyncMock(
                    return_value={
                        "id": str(cid),
                        "user_id": str(uid),
                        "content_type": "video",
                        "storage_bucket": "original-media",
                        "storage_path": object_path,
                    }
                ),
            ),
            patch("app.main.download_video_with_limits", side_effect=copy_sample),
            patch("app.main.upload_file_and_sign", side_effect=capture_upload),
        ):
            res = c.post(
                "/repair-video",
                json={
                    "content_id": str(cid),
                    "user_id": str(uid),
                    "signed_url": signed_input,
                    "visual_repairs": [{"timestamp_start_seconds": 0.0, "timestamp_end_seconds": 1.5, "action": "BLUR"}],
                },
                headers={"X-Media-Worker-Secret": "super-secret-worker-token"},
            )
    finally:
        app.dependency_overrides.clear()

    assert res.status_code == 200, res.text
    repaired_meta = asyncio.run(probe_video_metadata(repaired_copy, settings, settings.max_processing_seconds))
    assert repaired_meta.has_audio is False
    assert 2.8 <= repaired_meta.duration_seconds <= 3.3
    assert list(work_root.iterdir()) == []


def test_real_ffmpeg_repair_extends_fractional_tail_and_strongly_blurs(tmp_path: Path):
    import asyncio
    import subprocess
    from app.models import VisualRepairInstruction
    from app.video_processor import (
        normalize_visual_intervals,
        probe_video_metadata,
        repair_video_with_ffmpeg,
        resolve_media_binary,
    )

    ffmpeg_exec = resolve_media_binary("ffmpeg")
    assert ffmpeg_exec

    sample_video = tmp_path / "tail_24s.mp4"
    subprocess.run(
        [
            ffmpeg_exec,
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-f",
            "lavfi",
            "-i",
            "testsrc=duration=2.45:size=320x240:rate=15",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-an",
            str(sample_video),
        ],
        check=True,
    )

    settings = Settings(
        supabase_url="https://exampleproj.supabase.co",
        supabase_service_role_key="service-role-test-key",
        media_worker_secret="super-secret-worker-token",
    )
    meta = asyncio.run(probe_video_metadata(sample_video, settings, 30))
    assert meta.duration_seconds > 2.3

    # Gemini sampled 2 frames (0s, 1s) and asked for 0..2s; fractional tail [2.0..2.45] must stay blurred!
    intervals = normalize_visual_intervals(
        [VisualRepairInstruction(timestamp_start_seconds=0.0, timestamp_end_seconds=2.0, action="BLUR")],
        duration_seconds=meta.duration_seconds,
        default_window_seconds=1.0,
        snap_window_seconds=1.0,
    )
    assert len(intervals) == 1
    assert intervals[0].end >= 2.35

    repaired_out = tmp_path / "tail_repaired.mp4"
    asyncio.run(
        repair_video_with_ffmpeg(
            video_path=sample_video,
            output_path=repaired_out,
            metadata=meta,
            visual_intervals=intervals,
            audio_intervals=[],
            settings=settings,
            timeout_seconds=60,
        )
    )

    src_tail = _extract_rgb_frame(sample_video, 2.25)
    rep_tail = _extract_rgb_frame(repaired_out, 2.25)
    assert _horizontal_edge_energy(rep_tail) < _horizontal_edge_energy(src_tail) * 0.45



