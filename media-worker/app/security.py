import hmac
import ipaddress
from urllib.parse import parse_qs, unquote, urlparse
from fastapi import Depends, Header, HTTPException, status
from .config import Settings, get_settings


def redact_url(raw_url: str) -> str:
    """Return URL scheme + host + path without any query string or token."""
    try:
        parsed = urlparse(raw_url)
        if parsed.scheme and parsed.netloc:
            return f"{parsed.scheme}://{parsed.netloc}{parsed.path}?[REDACTED]"
    except Exception:
        pass
    return "[URL_REDACTED]"


def verify_worker_secret(
    x_media_worker_secret: str | None = Header(default=None),
    settings: Settings = Depends(get_settings),
) -> None:
    """Authenticate callers strictly via the X-Media-Worker-Secret header."""
    expected = (settings.media_worker_secret or "").strip()
    if not expected:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Media worker secret is not configured on the server.",
        )

    provided = (x_media_worker_secret or "").strip()
    if not provided or not hmac.compare_digest(provided, expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing X-Media-Worker-Secret header.",
        )


def validate_signed_supabase_url(
    signed_url: str,
    configured_supabase_url: str,
    expected_bucket: str | None = None,
    expected_storage_path: str | None = None,
) -> str:
    """
    Validate that the provided signed URL belongs strictly to the configured
    Supabase project host, Storage signed-object endpoint, and optionally the
    exact bucket and storage_path from `content_uploads`, preventing SSRF or substitution.
    """
    base_url = configured_supabase_url.strip()
    if not base_url:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="SUPABASE_URL is not configured on the server.",
        )

    candidate = signed_url.strip()
    parsed = urlparse(candidate)
    expected = urlparse(base_url)

    if parsed.scheme.lower() != "https":
        raise HTTPException(
            status_code=422,
            detail="signed_url must use HTTPS.",
        )

    if parsed.username or parsed.password:
        raise HTTPException(
            status_code=422,
            detail="signed_url must not contain embedded credentials.",
        )

    expected_host = (expected.hostname or "").lower()
    candidate_host = (parsed.hostname or "").lower()

    if not expected_host or not candidate_host or candidate_host != expected_host:
        raise HTTPException(
            status_code=422,
            detail="signed_url host does not match configured SUPABASE_URL host.",
        )

    if parsed.port not in (None, expected.port, 443):
        raise HTTPException(
            status_code=422,
            detail="signed_url uses an unsupported port.",
        )

    # Disallow literal private/loopback IP addresses as an extra SSRF guard
    try:
        ip_obj = ipaddress.ip_address(candidate_host)
        if ip_obj.is_private or ip_obj.is_loopback or ip_obj.is_link_local:
            raise HTTPException(
                status_code=422,
                detail="signed_url host resolves to a restricted network address.",
            )
    except ValueError:
        pass  # Hostname (expected for Supabase cloud domain)

    prefix = "/storage/v1/object/sign/"
    if not parsed.path.startswith(prefix):
        raise HTTPException(
            status_code=422,
            detail="signed_url must point to a valid Supabase Storage signed URL path.",
        )

    if expected_bucket and expected_storage_path:
        actual_object = unquote(parsed.path[len(prefix):]).lstrip("/")
        expected_object = f"{expected_bucket.strip('/')}/{expected_storage_path.lstrip('/')}"
        if actual_object != expected_object:
            raise HTTPException(
                status_code=422,
                detail="signed_url object path does not match content_uploads storage record.",
            )

    query_params = parse_qs(parsed.query)
    if not query_params.get("token"):
        raise HTTPException(
            status_code=422,
            detail="signed_url is missing its temporary Storage signature token.",
        )

    return candidate
