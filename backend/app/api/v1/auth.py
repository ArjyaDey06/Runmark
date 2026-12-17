"""Authentication and session provisioning endpoints (Firebase Auth)."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, get_firebase_identity
from app.core.firebase import FirebaseIdentity
from app.core.security import slugify_workspace
from app.db.models import User, Workspace, WorkspaceMembership, WorkspaceRole
from app.db.session import get_db_session
from app.schemas.auth import AuthSessionResponse, UserOut
from app.schemas.workspace import WorkspaceSummary

router = APIRouter(prefix="/auth", tags=["auth"])


async def _load_user_workspaces(session: AsyncSession, user_id) -> list[WorkspaceSummary]:
    rows = await session.execute(
        select(Workspace, WorkspaceMembership.role)
        .join(WorkspaceMembership, WorkspaceMembership.workspace_id == Workspace.id)
        .where(WorkspaceMembership.user_id == user_id)
        .order_by(Workspace.is_personal.desc(), Workspace.created_at.asc())
    )
    return [
        WorkspaceSummary(
            id=ws.id,
            name=ws.name,
            slug=ws.slug,
            is_personal=ws.is_personal,
            role=role,
            created_at=ws.created_at,
        )
        for ws, role in rows.all()
    ]


@router.post("/session", response_model=AuthSessionResponse)
async def sync_auth_session(
    identity: FirebaseIdentity = Depends(get_firebase_identity),
    session: AsyncSession = Depends(get_db_session),
) -> AuthSessionResponse:
    """Verify Firebase ID token, upsert User, and ensure a Personal Workspace exists."""
    result = await session.execute(
        select(User).where(User.firebase_uid == identity.uid)
    )
    user = result.scalar_one_or_none()

    if user is None:
        # Check if email already exists without firebase_uid linked
        email_result = await session.execute(
            select(User).where(User.email == identity.email)
        )
        user = email_result.scalar_one_or_none()

    if user is None:
        user = User(
            email=identity.email,
            firebase_uid=identity.uid,
            full_name=identity.name,
            avatar_url=identity.picture,
            is_active=True,
        )
        session.add(user)
        await session.flush()
    else:
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This user account is disabled.",
            )
        user.firebase_uid = identity.uid
        if identity.name and user.full_name != identity.name:
            user.full_name = identity.name
        if identity.picture and user.avatar_url != identity.picture:
            user.avatar_url = identity.picture

    # Ensure personal workspace exists
    personal_check = await session.execute(
        select(Workspace.id)
        .join(WorkspaceMembership, WorkspaceMembership.workspace_id == Workspace.id)
        .where(
            WorkspaceMembership.user_id == user.id,
            Workspace.is_personal.is_(True),
        )
    )
    if personal_check.scalar_one_or_none() is None:
        display = (identity.name or identity.email.split("@")[0]).split()[0]
        personal_ws = Workspace(
            name=f"{display}'s Workspace",
            slug=slugify_workspace(f"{display}-personal"),
            is_personal=True,
            owner_id=user.id,
        )
        session.add(personal_ws)
        await session.flush()
        session.add(
            WorkspaceMembership(
                workspace_id=personal_ws.id,
                user_id=user.id,
                role=WorkspaceRole.OWNER,
            )
        )

    await session.commit()
    await session.refresh(user)

    workspaces = await _load_user_workspaces(session, user.id)
    return AuthSessionResponse(user=UserOut.model_validate(user), workspaces=workspaces)


@router.get("/me", response_model=AuthSessionResponse)
async def get_me(
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> AuthSessionResponse:
    """Return the authenticated user and their workspaces."""
    workspaces = await _load_user_workspaces(session, current_user.id)
    return AuthSessionResponse(
        user=UserOut.model_validate(current_user),
        workspaces=workspaces,
    )
