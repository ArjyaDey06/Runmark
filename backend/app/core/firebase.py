"""Server-side Firebase ID token verification using Google's public certificates."""

from dataclasses import dataclass
import logging
from fastapi import HTTPException, status
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token

from app.core.config import get_settings

logger = logging.getLogger(__name__)
_request_adapter = google_requests.Request()


@dataclass(frozen=True, slots=True)
class FirebaseIdentity:
    """Verified identity claims extracted from a Firebase ID token."""

    uid: str
    email: str
    email_verified: bool
    name: str | None = None
    picture: str | None = None


def verify_firebase_id_token(id_token: str) -> FirebaseIdentity:
    """Cryptographically verify a Firebase ID token against Google's public certs."""
    settings = get_settings()
    if not settings.firebase_project_id:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="FIREBASE_PROJECT_ID is not configured on the backend.",
        )

    try:
        decoded = google_id_token.verify_firebase_token(
            id_token,
            _request_adapter,
            audience=settings.firebase_project_id,
            clock_skew_in_seconds=10,
        )
    except Exception as exc:
        logger.warning("Firebase ID token verification failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    uid = decoded.get("user_id") or decoded.get("sub")
    email = decoded.get("email")
    if not uid or not email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token is missing required identity claims.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return FirebaseIdentity(
        uid=uid,
        email=email.lower(),
        email_verified=bool(decoded.get("email_verified", False)),
        name=decoded.get("name"),
        picture=decoded.get("picture"),
    )
