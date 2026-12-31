import asyncio
import contextlib
import contextvars
import logging
import threading
from functools import lru_cache
from pathlib import Path
from uuid import UUID

import httpx
from fastapi import HTTPException, status
from storage3 import AsyncStorageClient
from supabase import Client, ClientOptions, create_client

from .config import Settings

logger = logging.getLogger("media-worker.supabase")

_db_query_lock = threading.Lock()
_upload_http_var: contextvars.ContextVar[httpx.AsyncClient | None] = contextvars.ContextVar(
    "_upload_http_var",
    default=None,
)


@lru_cache(maxsize=4)
def _build_supabase_client(url: str, service_role_key: str) -> Client:
    return create_client(
        url,
        service_role_key,
        options=ClientOptions(
            persist_session=False,
            auto_refresh_token=False,
            postgrest_client_timeout=30,
            storage_client_timeout=60,
        ),
    )


def get_supabase_client(settings: Settings) -> Client:
    return _build_supabase_client(
        settings.supabase_url.strip(),
        settings.supabase_service_role_key.strip(),
    )


@contextlib.asynccontextmanager
async def storage_upload_session():
    """
    Provide a single-loop HTTP/1.1 AsyncClient for concurrent Storage uploads,
    avoiding thread-unsafe SyncClient sharing and HTTP/2 ReadError drops.
    """
    async with httpx.AsyncClient(
        http2=False,
        timeout=httpx.Timeout(60.0),
        follow_redirects=True,
        limits=httpx.Limits(max_connections=6, max_keepalive_connections=3),
    ) as http_client:
        token = _upload_http_var.set(http_client)
        try:
            yield http_client
        finally:
            _upload_http_var.reset(token)


async def verify_content_ownership(
    client: Client,
    content_id: UUID,
    user_id: UUID,
) -> dict:
    """
    Verify using server-side Supabase credentials that `content_id` exists in
    `content_uploads`, belongs to `user_id`, and represents video media.
    """

    def _query() -> list[dict]:
        with _db_query_lock:
            resp = (
                client.table("content_uploads")
                .select("id, user_id, content_type, storage_bucket, storage_path")
                .eq("id", str(content_id))
                .limit(1)
                .execute()
            )
            return list(getattr(resp, "data", None) or [])

    try:
        rows = await asyncio.to_thread(_query)
    except Exception as exc:
        logger.error("Supabase ownership lookup failed for content_id=%s: %s", content_id, type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to verify content ownership in Supabase.",
        ) from exc

    if not rows:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Content upload record not found.",
        )

    record = rows[0]
    if str(record.get("user_id", "")).lower() != str(user_id).lower():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Content upload does not belong to the supplied user_id.",
        )

    content_type = str(record.get("content_type", "")).strip().lower()
    if content_type != "video":
        raise HTTPException(
            status_code=422,
            detail=f"Expected content_type 'video', got '{content_type or 'unknown'}'.",
        )

    return record


async def create_download_signed_url(
    client: Client,
    bucket: str,
    storage_path: str,
    expiry_seconds: int = 300,
) -> str:
    """
    Generate a temporary private signed URL to read an existing Storage object
    verified from `content_uploads`. Never logs signed URLs.
    """

    def _sign() -> str:
        signed = client.storage.from_(bucket).create_signed_url(
            storage_path,
            expiry_seconds,
        )
        if not isinstance(signed, dict):
            raise RuntimeError("Unexpected response format from create_signed_url")
        url = signed.get("signedURL") or signed.get("signedUrl")
        if not url or not isinstance(url, str):
            raise RuntimeError("Storage create_signed_url returned empty URL")
        return url

    try:
        return await asyncio.to_thread(_sign)
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(
            "Failed to generate source signed URL (bucket=%s): %s",
            bucket,
            type(exc).__name__,
        )
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to create temporary download URL for original video.",
        ) from exc


async def _async_upload_and_sign(
    storage_url: str,
    headers: dict[str, str],
    bucket: str,
    storage_path: str,
    payload: bytes,
    content_type: str,
    signed_url_expiry_seconds: int,
    http_client: httpx.AsyncClient,
) -> str:
    storage = AsyncStorageClient(
        url=storage_url,
        headers=headers,
        http_client=http_client,
    )
    storage_bucket = storage.from_(bucket)
    await storage_bucket.upload(
        path=storage_path,
        file=payload,
        file_options={
            "content-type": content_type,
            "upsert": "true",
        },
    )
    signed = await storage_bucket.create_signed_url(
        storage_path,
        signed_url_expiry_seconds,
    )
    if not isinstance(signed, dict):
        raise RuntimeError("Unexpected response format from create_signed_url")
    url = signed.get("signedURL") or signed.get("signedUrl")
    if not url or not isinstance(url, str):
        raise RuntimeError("Storage create_signed_url returned empty URL")
    return url


async def upload_file_and_sign(
    client: Client,
    bucket: str,
    storage_path: str,
    local_file: Path,
    content_type: str,
    signed_url_expiry_seconds: int,
) -> str:
    """
    Upload a local artifact to a private Supabase Storage bucket and generate
    a temporary signed URL with automatic retries on transient transport drops.
    Never logs signed URLs.
    """
    payload = await asyncio.to_thread(local_file.read_bytes)

    def _sync_upload_and_sign() -> str:
        storage_bucket = client.storage.from_(bucket)
        storage_bucket.upload(
            path=storage_path,
            file=payload,
            file_options={
                "content-type": content_type,
                "upsert": "true",
            },
        )
        signed = storage_bucket.create_signed_url(
            storage_path,
            signed_url_expiry_seconds,
        )
        if not isinstance(signed, dict):
            raise RuntimeError("Unexpected response format from create_signed_url")
        url = signed.get("signedURL") or signed.get("signedUrl")
        if not url or not isinstance(url, str):
            raise RuntimeError("Storage create_signed_url returned empty URL")
        return url

    max_attempts = 3
    for attempt in range(1, max_attempts + 1):
        try:
            if isinstance(client, Client):
                session_client = _upload_http_var.get()
                if session_client is not None:
                    return await _async_upload_and_sign(
                        storage_url=str(client.storage_url),
                        headers=dict(client.options.headers),
                        bucket=bucket,
                        storage_path=storage_path,
                        payload=payload,
                        content_type=content_type,
                        signed_url_expiry_seconds=signed_url_expiry_seconds,
                        http_client=session_client,
                    )
                async with httpx.AsyncClient(
                    http2=False,
                    timeout=httpx.Timeout(60.0),
                    follow_redirects=True,
                ) as temp_http:
                    return await _async_upload_and_sign(
                        storage_url=str(client.storage_url),
                        headers=dict(client.options.headers),
                        bucket=bucket,
                        storage_path=storage_path,
                        payload=payload,
                        content_type=content_type,
                        signed_url_expiry_seconds=signed_url_expiry_seconds,
                        http_client=temp_http,
                    )

            return await asyncio.to_thread(_sync_upload_and_sign)
        except HTTPException:
            raise
        except (httpx.TransportError, httpx.TimeoutException, OSError) as exc:
            if attempt < max_attempts:
                logger.warning(
                    "Retrying Supabase Storage upload/sign (attempt %s/%s, bucket=%s, path=%s): %s",
                    attempt,
                    max_attempts,
                    bucket,
                    storage_path,
                    type(exc).__name__,
                )
                await asyncio.sleep(0.6 * attempt)
                continue
            logger.error(
                "Supabase Storage upload/sign failed after %s attempts (bucket=%s, path=%s): %s",
                max_attempts,
                bucket,
                storage_path,
                type(exc).__name__,
            )
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Failed to store or sign artifact in private bucket '{bucket}'.",
            ) from exc
        except Exception as exc:
            logger.error(
                "Supabase Storage upload/sign failed (bucket=%s, path=%s): %s",
                bucket,
                storage_path,
                type(exc).__name__,
            )
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Failed to store or sign artifact in private bucket '{bucket}'.",
            ) from exc

    raise HTTPException(
        status_code=status.HTTP_502_BAD_GATEWAY,
        detail=f"Failed to store or sign artifact in private bucket '{bucket}'.",
    )
