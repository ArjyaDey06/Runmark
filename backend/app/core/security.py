"""Security helpers for invite tokens, workspace slugs, and webhook signatures."""

import hashlib
import hmac
import re
import secrets


def verify_github_webhook_signature(
    raw_body: bytes, signature_header: str | None, secret: str
) -> bool:
    """Verify GitHub X-Hub-Signature-256 HMAC-SHA256 header in constant time."""
    if not signature_header or not signature_header.startswith("sha256="):
        return False
    expected = "sha256=" + hmac.new(
        secret.encode("utf-8"), raw_body, hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(expected, signature_header)


def generate_invite_token() -> tuple[str, str]:
    """Return (raw_token, sha256_hex_hash) for workspace invitations."""
    raw = secrets.token_urlsafe(32)
    return raw, hash_token(raw)


def hash_token(raw_token: str) -> str:
    """Hash a raw token with SHA-256 for safe database storage."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def slugify_workspace(name: str) -> str:
    """Create a URL-safe workspace slug with a short random suffix for uniqueness."""
    base = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "workspace"
    base = base[:48].rstrip("-")
    suffix = secrets.token_hex(3)
    return f"{base}-{suffix}"
