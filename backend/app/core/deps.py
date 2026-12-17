"""FastAPI dependencies for Firebase authentication and workspace RBAC."""

import uuid
from collections.abc import Callable, Coroutine
from typing import Any
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.firebase import FirebaseIdentity, verify_firebase_id_token
from app.db.models import User, WorkspaceMembership, WorkspaceRole
from app.db.session import get_db_session

_bearer_scheme = HTTPBearer(auto_error=False)


async def get_firebase_identity(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
) -> FirebaseIdentity:
    """Extract Bearer token and verify it server-side with Firebase."""
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return verify_firebase_id_token(credentials.credentials)


async def get_current_user(
    identity: FirebaseIdentity = Depends(get_firebase_identity),
    session: AsyncSession = Depends(get_db_session),
) -> User:
    """Resolve the verified Firebase identity to an active local User record."""
    result = await session.execute(
        select(User).where(User.firebase_uid == identity.uid)
    )
    user = result.scalar_one_or_none()
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account is not provisioned or is inactive. Call /auth/session first.",
        )
    return user


def require_workspace_role(
    *allowed_roles: WorkspaceRole,
) -> Callable[..., Coroutine[Any, Any, WorkspaceMembership]]:
    """Dependency factory enforcing membership and role within a workspace."""
    allowed = set(allowed_roles) if allowed_roles else set(WorkspaceRole)

    async def _dependency(
        workspace_id: uuid.UUID,
        current_user: User = Depends(get_current_user),
        session: AsyncSession = Depends(get_db_session),
    ) -> WorkspaceMembership:
        result = await session.execute(
            select(WorkspaceMembership).where(
                WorkspaceMembership.workspace_id == workspace_id,
                WorkspaceMembership.user_id == current_user.id,
            )
        )
        membership = result.scalar_one_or_none()
        if membership is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Workspace not found.",
            )
        if membership.role not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action in this workspace.",
            )
        return membership

    return _dependency
