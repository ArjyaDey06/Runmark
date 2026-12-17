"""Security helpers for invite tokens and workspace slugs."""

import hashlib
import re
import secrets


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
