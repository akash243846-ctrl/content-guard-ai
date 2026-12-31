# ContentGuard AI — Media Processing Worker

Dedicated Python **FastAPI + FFmpeg + Supabase Storage** microservice for `CG-01-Main-Orchestrator`.
It securely downloads a user's uploaded video from private Supabase Storage, extracts **JPEG frames** (at configurable intervals with exact timestamps) and **WAV audio** (handling silent/no-audio videos gracefully), uploads artifacts back to private Supabase buckets (`extracted-frames` and `processed-audio`), and returns temporary signed URLs.

> **Scope note:** This service performs media extraction and private storage only — AI moderation inference (e.g., Gemini / Whisper) remains in downstream n8n nodes.

---

## Folder Structure

```text
media-worker/
├── app/
│   ├── __init__.py
│   ├── config.py           # Pydantic env configuration & security limits
│   ├── main.py             # FastAPI endpoints (/health, /process-video, /repair-video)
│   ├── models.py           # Request/response schemas
│   ├── security.py         # Header auth + SSRF/Supabase URL host validation
│   ├── supabase_service.py # Ownership verification & private Storage upload/signing
│   └── video_processor.py  # Streaming download, FFprobe validation, FFmpeg extraction
├── tests/
│   └── test_worker.py
├── .env.example
├── .gitignore
├── Dockerfile
├── README.md
└── requirements.txt
```

---

## Prerequisites

1. **Python 3.11+** (verified with Python 3.13)
2. **FFmpeg & FFprobe** installed and available on `PATH` (or via `FFMPEG_BIN` / `FFPROBE_BIN` env vars):
   - **Windows (PowerShell):**
     ```powershell
     winget install Gyan.FFmpeg
     ```
     Then restart your terminal and verify: `ffmpeg -version; ffprobe -version`
   - **Ubuntu/Debian:**
     ```bash
     sudo apt-get update && sudo apt-get install -y ffmpeg
     ```
   - **macOS:**
     ```bash
     brew install ffmpeg
     ```
3. **Private Supabase Buckets**:
   - `extracted-frames` (`public = false`, JPEG up to 10 MB/file — `supabase/migrations/002_storage_buckets.sql`)
   - `processed-audio` (`public = false`, WAV up to 50 MB/file — `supabase/migrations/002_storage_buckets.sql`)
   - `repaired-videos` (`public = false`, MP4/WebM/MOV up to 200 MB/file — run `supabase/migrations/005_repaired_videos_bucket.sql`)

---

## Local Setup & Run

```powershell
cd media-worker
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

Edit `media-worker\.env` with your **server-side** credentials (never commit `.env` or expose `SUPABASE_SERVICE_ROLE_KEY` in frontend code):

```env
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
MEDIA_WORKER_SECRET=your-strong-random-secret
```

Start the worker:

```powershell
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

---

## Endpoints

### `GET /health`

Returns worker readiness without leaking secrets:

```json
{
  "status": "ok",
  "service": "contentguard-media-worker",
  "ffmpeg_available": true,
  "ffprobe_available": true,
  "supabase_configured": true
}
```

### `POST /process-video`

**Required Header:**

```text
X-Media-Worker-Secret: <MEDIA_WORKER_SECRET>
```

**Request Body:**

```json
{
  "content_id": "UUID",
  "user_id": "UUID",
  "signed_url": "temporary-supabase-signed-url"
}
```

Optional field: `"frame_interval_seconds": 1.0` (defaults to `FRAME_INTERVAL_SECONDS=1.0`).

**Response Body:**

```json
{
  "success": true,
  "content_id": "UUID",
  "frames": [
    {
      "timestamp_seconds": 1,
      "storage_path": "user/content/frames/frame_0001.jpg",
      "signed_url": "temporary-url"
    }
  ],
  "audio": {
    "available": true,
    "storage_path": "user/content/audio/audio.wav",
    "signed_url": "temporary-url"
  }
}
```

If the uploaded video contains no audio stream, `audio` returns cleanly with `"available": false`, `"storage_path": null`, `"signed_url": null`.

### `POST /repair-video`

Applies timestamp-based FFmpeg visual `BLUR` (`boxblur` timeline filter) and audio `MUTE` (`volume=0` timeline filter) while preserving all safe portions of the original video, and uploads the repaired MP4 to the private `repaired-videos` bucket (`{user_id}/{content_id}/repaired/repaired.mp4`). Original files in `original-media` are never modified or deleted.

**Required Header:**

```text
X-Media-Worker-Secret: <MEDIA_WORKER_SECRET>
```

**Request Body:**

```json
{
  "content_id": "UUID",
  "user_id": "UUID",
  "signed_url": "optional-temporary-supabase-signed-url",
  "visual_repairs": [
    {
      "timestamp_start_seconds": 0.0,
      "timestamp_end_seconds": 2.0,
      "action": "BLUR",
      "reason": "Abusive overlaid text"
    }
  ],
  "audio_repairs": [
    {
      "timestamp_start_seconds": 1.0,
      "timestamp_end_seconds": 3.0,
      "action": "MUTE",
      "reason": "Profanity detected in speech"
    }
  ]
}
```

- `signed_url` is optional: if omitted, the worker resolves the record's `storage_path` from Supabase and creates a short-lived signed download URL server-side.
- `visual_repairs` also accepts single-frame entries (`"timestamp_seconds": 1.0`, expanded by `DEFAULT_FRAME_REPAIR_WINDOW_SECONDS=1.0`).

**Response Body:**

```json
{
  "success": true,
  "content_id": "UUID",
  "repaired_video": {
    "storage_bucket": "repaired-videos",
    "storage_path": "user/content/repaired/repaired.mp4",
    "signed_url": "temporary-url",
    "duration_seconds": 5.0,
    "file_size_bytes": 123456
  },
  "applied_visual_repairs": 1,
  "applied_audio_repairs": 1
}
```

---

## Local Testing

1. **Run unit tests (with mocked FFmpeg/Supabase):**

   ```powershell
   pytest -v
   ```

2. **Check `/health`:**

   ```powershell
   Invoke-RestMethod http://127.0.0.1:8000/health
   ```

3. **Test `POST /process-video` locally with a valid Supabase upload & signed URL:**

   ```powershell
   $headers = @{
     "Content-Type" = "application/json"
     "X-Media-Worker-Secret" = "<YOUR_MEDIA_WORKER_SECRET>"
   }
   $body = @{
     content_id = "<UPLOAD_UUID>"
     user_id = "<USER_UUID>"
     signed_url = "<SUPABASE_SIGNED_URL>"
   } | ConvertTo-Json

   Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:8000/process-video" -Headers $headers -Body $body
   ```

---

## Docker Run & Public HTTPS Deployment (Required for n8n Cloud)

> **Important:** **n8n Cloud runs on external cloud servers and cannot access `http://127.0.0.1:8000` or `http://localhost:8000` on your Windows machine.** Before wiring `CG-01-Main-Orchestrator` on n8n Cloud, deploy `media-worker` to a public HTTPS container host using the included `Dockerfile`.

### Local Docker Verification

```bash
cd media-worker
docker build -t contentguard-media-worker .
docker run --rm -p 8000:8000 --env-file .env contentguard-media-worker
```

### Deploying to a Public HTTPS Host (Render / Railway / Fly.io)

1. Push the repository (ensuring `media-worker/.env` is excluded by `.gitignore`) or deploy from the `media-worker/` directory as a **Docker** web service.
2. Configure **Health Check Path** to `/health`.
3. Configure these **Environment Variables** in your hosting provider's secret manager (never expose them in the frontend):
   - `SUPABASE_URL=https://fbznrxgovgznwhlxlfgj.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY=<your-supabase-service-role-key>`
   - `MEDIA_WORKER_SECRET=<strong-random-shared-secret>`
   - Optional overrides: `FRAME_INTERVAL_SECONDS=1.0`, `MAX_FRAMES=120`, `SIGNED_URL_EXPIRY_SECONDS=600`, `MAX_PROCESSING_SECONDS=180`, `REPAIRED_VIDEOS_BUCKET=repaired-videos`, `REPAIR_BLUR_RADIUS=20`, `DEFAULT_FRAME_REPAIR_WINDOW_SECONDS=1.0`
   - Make sure `supabase/migrations/005_repaired_videos_bucket.sql` has been executed in the Supabase SQL Editor before calling `/repair-video`.
4. Verify your deployed HTTPS endpoint responds cleanly:
   ```text
   GET https://<your-deployed-media-worker-host>/health
   -> {"status":"ok","service":"contentguard-media-worker","ffmpeg_available":true,"ffprobe_available":true,"supabase_configured":true}
   ```

---

## Testing Locally with Your Own Short MP4 File

Once you fill `SUPABASE_SERVICE_ROLE_KEY` and `MEDIA_WORKER_SECRET` inside `media-worker/.env` and restart the local server:

1. Upload a short `.mp4` video (5-15 seconds) through ContentGuard AI or into your private `original-media` bucket so a matching `content_uploads` row exists with `content_type = 'video'`.
2. Generate a temporary signed URL (`>= 300s`) for `{user_id}/{content_id}/<filename>.mp4` via Supabase Storage `createSignedUrl`.
3. Call the local worker:
   ```powershell
   $headers = @{
     "Content-Type" = "application/json"
     "X-Media-Worker-Secret" = "<YOUR_MEDIA_WORKER_SECRET>"
   }
   $body = @{
     content_id = "<UPLOAD_UUID>"
     user_id = "<USER_UUID>"
     signed_url = "<SUPABASE_SIGNED_URL>"
   } | ConvertTo-Json

   Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:8000/process-video" -Headers $headers -Body $body
   ```

---

## Calling from n8n Cloud (`CG-01-Main-Orchestrator`)

After your workflow branches on `media_type === 'video'`:
1. Add an **HTTP Request** node:
   - **Method:** `POST`
   - **URL:** `https://<your-deployed-media-worker-host>/process-video`
   - **Header:** `X-Media-Worker-Secret` = `<MEDIA_WORKER_SECRET>` (configured via n8n Header Auth credential or environment variable)
   - **JSON Body:**
     ```json
     {
       "content_id": "={{ $json.content_id }}",
       "user_id": "={{ $json.user_id }}",
       "signed_url": "={{ $json.signed_url }}"
     }
     ```
2. Route `frames[]` (`signed_url`, `timestamp_seconds`, `storage_path`) to visual frame moderation and `audio` (when `audio.available === true`) to audio speech transcription/moderation, then write findings to `moderation_results` + `moderation_findings`.
