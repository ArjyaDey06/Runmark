"""Workspace CRUD, RBAC member management, and invite endpoints."""

import uuid
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, require_workspace_role
from app.core.security import generate_invite_token, hash_token, slugify_workspace
from app.db.models import (
    User,
    Workspace,
    WorkspaceInvite,
    WorkspaceMembership,
    WorkspaceRole,
)
from app.db.session import get_db_session
from app.schemas.workspace import (
    InviteAcceptRequest,
    InviteCreate,
    InviteCreateResponse,
    MemberRoleUpdate,
    WorkspaceCreate,
    WorkspaceMemberOut,
    WorkspaceSummary,
)

router = APIRouter(prefix="/workspaces", tags=["workspaces"])


def _ensure_utc(dt: datetime) -> datetime:
    """Normalize naive datetimes (e.g., SQLite in tests) to UTC."""
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


@router.get("", response_model=list[WorkspaceSummary])
async def list_workspaces(
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> list[WorkspaceSummary]:
    rows = await session.execute(
        select(Workspace, WorkspaceMembership.role)
        .join(WorkspaceMembership, WorkspaceMembership.workspace_id == Workspace.id)
        .where(WorkspaceMembership.user_id == current_user.id)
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


@router.post("", response_model=WorkspaceSummary, status_code=status.HTTP_201_CREATED)
async def create_team_workspace(
    payload: WorkspaceCreate,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> WorkspaceSummary:
    workspace = Workspace(
        name=payload.name.strip(),
        slug=slugify_workspace(payload.name),
        is_personal=False,
        owner_id=current_user.id,
    )
    session.add(workspace)
    await session.flush()

    session.add(
        WorkspaceMembership(
            workspace_id=workspace.id,
            user_id=current_user.id,
            role=WorkspaceRole.OWNER,
        )
    )
    await session.commit()
    await session.refresh(workspace)

    return WorkspaceSummary(
        id=workspace.id,
        name=workspace.name,
        slug=workspace.slug,
        is_personal=workspace.is_personal,
        role=WorkspaceRole.OWNER,
        created_at=workspace.created_at,
    )


@router.get("/{workspace_id}/members", response_model=list[WorkspaceMemberOut])
async def list_workspace_members(
    workspace_id: uuid.UUID,
    _: WorkspaceMembership = Depends(require_workspace_role()),
    session: AsyncSession = Depends(get_db_session),
) -> list[WorkspaceMemberOut]:
    rows = await session.execute(
        select(User, WorkspaceMembership)
        .join(WorkspaceMembership, WorkspaceMembership.user_id == User.id)
        .where(WorkspaceMembership.workspace_id == workspace_id)
        .order_by(WorkspaceMembership.created_at.asc())
    )
    return [
        WorkspaceMemberOut(
            user_id=user.id,
            email=user.email,
            full_name=user.full_name,
            avatar_url=user.avatar_url,
            role=membership.role,
            joined_at=membership.created_at,
        )
        for user, membership in rows.all()
    ]


@router.patch(
    "/{workspace_id}/members/{member_user_id}",
    response_model=WorkspaceMemberOut,
)
async def update_member_role(
    workspace_id: uuid.UUID,
    member_user_id: uuid.UUID,
    payload: MemberRoleUpdate,
    actor_membership: WorkspaceMembership = Depends(
        require_workspace_role(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
    ),
    session: AsyncSession = Depends(get_db_session),
) -> WorkspaceMemberOut:
    if payload.role == WorkspaceRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ownership cannot be assigned via role update.",
        )

    row = await session.execute(
        select(User, WorkspaceMembership)
        .join(WorkspaceMembership, WorkspaceMembership.user_id == User.id)
        .where(
            WorkspaceMembership.workspace_id == workspace_id,
            WorkspaceMembership.user_id == member_user_id,
        )
    )
    match = row.one_or_none()
    if match is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found.")

    target_user, target_membership = match
    if target_membership.role == WorkspaceRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot change the workspace owner's role.",
        )
    if (
        actor_membership.role == WorkspaceRole.ADMIN
        and (
            target_membership.role == WorkspaceRole.ADMIN
            or payload.role == WorkspaceRole.ADMIN
        )
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the workspace owner can promote or demote admins.",
        )

    target_membership.role = payload.role
    await session.commit()
    await session.refresh(target_membership)

    return WorkspaceMemberOut(
        user_id=target_user.id,
        email=target_user.email,
        full_name=target_user.full_name,
        avatar_url=target_user.avatar_url,
        role=target_membership.role,
        joined_at=target_membership.created_at,
    )


@router.delete(
    "/{workspace_id}/members/{member_user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def remove_workspace_member(
    workspace_id: uuid.UUID,
    member_user_id: uuid.UUID,
    actor_membership: WorkspaceMembership = Depends(require_workspace_role()),
    session: AsyncSession = Depends(get_db_session),
) -> None:
    is_self = actor_membership.user_id == member_user_id
    if not is_self and actor_membership.role not in (WorkspaceRole.OWNER, WorkspaceRole.ADMIN):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners and admins can remove other members.",
        )

    result = await session.execute(
        select(WorkspaceMembership).where(
            WorkspaceMembership.workspace_id == workspace_id,
            WorkspaceMembership.user_id == member_user_id,
        )
    )
    target = result.scalar_one_or_none()
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found.")
    if target.role == WorkspaceRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Workspace owner cannot be removed.",
        )
    if (
        not is_self
        and actor_membership.role == WorkspaceRole.ADMIN
        and target.role == WorkspaceRole.ADMIN
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admins cannot remove other admins.",
        )

    await session.delete(target)
    await session.commit()


@router.post(
    "/{workspace_id}/invites",
    response_model=InviteCreateResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_workspace_invite(
    workspace_id: uuid.UUID,
    payload: InviteCreate,
    actor_membership: WorkspaceMembership = Depends(
        require_workspace_role(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
    ),
    session: AsyncSession = Depends(get_db_session),
) -> InviteCreateResponse:
    if payload.role == WorkspaceRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot invite someone as workspace owner.",
        )

    ws_result = await session.execute(select(Workspace).where(Workspace.id == workspace_id))
    workspace = ws_result.scalar_one_or_none()
    if workspace is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found.")
    if workspace.is_personal:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Personal workspaces cannot invite team members. Create a team workspace first.",
        )

    raw_token, token_hash = generate_invite_token()
    expires_at = datetime.now(timezone.utc) + timedelta(hours=payload.expires_in_hours)
    restricted_email = payload.restricted_email.strip().lower() if payload.restricted_email else None

    invite = WorkspaceInvite(
        workspace_id=workspace_id,
        invited_by_id=actor_membership.user_id,
        token_hash=token_hash,
        role=payload.role,
        restricted_email=restricted_email,
        expires_at=expires_at,
    )
    session.add(invite)
    await session.commit()
    await session.refresh(invite)

    return InviteCreateResponse(
        id=invite.id,
        workspace_id=invite.workspace_id,
        role=invite.role,
        restricted_email=invite.restricted_email,
        expires_at=invite.expires_at,
        invite_token=raw_token,
    )


@router.post("/invites/accept", response_model=WorkspaceSummary)
async def accept_workspace_invite(
    payload: InviteAcceptRequest,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> WorkspaceSummary:
    token_hash = hash_token(payload.token.strip())
    result = await session.execute(
        select(WorkspaceInvite).where(WorkspaceInvite.token_hash == token_hash)
    )
    invite = result.scalar_one_or_none()
    if invite is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invite not found.")
    if invite.accepted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invite has already been used.",
        )
    if _ensure_utc(invite.expires_at) < datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invite has expired.",
        )
    if invite.restricted_email and invite.restricted_email != current_user.email.lower():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This invite is restricted to a different email address.",
        )

    existing = await session.execute(
        select(WorkspaceMembership).where(
            WorkspaceMembership.workspace_id == invite.workspace_id,
            WorkspaceMembership.user_id == current_user.id,
        )
    )
    membership = existing.scalar_one_or_none()
    if membership is None:
        membership = WorkspaceMembership(
            workspace_id=invite.workspace_id,
            user_id=current_user.id,
            role=invite.role,
        )
        session.add(membership)

    invite.accepted_at = datetime.now(timezone.utc)
    await session.commit()

    ws_result = await session.execute(select(Workspace).where(Workspace.id == invite.workspace_id))
    workspace = ws_result.scalar_one()

    return WorkspaceSummary(
        id=workspace.id,
        name=workspace.name,
        slug=workspace.slug,
        is_personal=workspace.is_personal,
        role=membership.role,
        created_at=workspace.created_at,
    )
