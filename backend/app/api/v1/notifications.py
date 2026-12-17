"""Workspace notification destination CRUD and test-send endpoints."""

import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_workspace_role
from app.db.models import (
    NotificationDestination,
    WorkspaceMembership,
    WorkspaceRole,
)
from app.db.session import get_db_session
from app.schemas.notification import (
    NotificationDestinationCreate,
    NotificationDestinationOut,
    NotificationDestinationUpdate,
)
from app.services import notifier

router = APIRouter(
    prefix="/workspaces/{workspace_id}/notifications", tags=["notifications"]
)


def _validate_target(channel_type: str, target: str) -> str:
    clean = target.strip()
    if channel_type == "email":
        if "@" not in clean or "." not in clean.split("@")[-1]:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Please provide a valid email address.",
            )
    elif channel_type in ("discord_webhook", "slack_webhook"):
        if not clean.startswith("https://"):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Webhook URL must start with https://",
            )
    return clean


@router.get("", response_model=list[NotificationDestinationOut])
async def list_notification_destinations(
    workspace_id: uuid.UUID,
    _: WorkspaceMembership = Depends(require_workspace_role()),
    session: AsyncSession = Depends(get_db_session),
) -> list[NotificationDestinationOut]:
    result = await session.execute(
        select(NotificationDestination)
        .where(NotificationDestination.workspace_id == workspace_id)
        .order_by(NotificationDestination.created_at.asc())
    )
    return [
        NotificationDestinationOut.model_validate(d) for d in result.scalars().all()
    ]


@router.post(
    "",
    response_model=NotificationDestinationOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_notification_destination(
    workspace_id: uuid.UUID,
    payload: NotificationDestinationCreate,
    _: WorkspaceMembership = Depends(
        require_workspace_role(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
    ),
    session: AsyncSession = Depends(get_db_session),
) -> NotificationDestinationOut:
    clean_target = _validate_target(payload.channel_type, payload.target)
    dest = NotificationDestination(
        workspace_id=workspace_id,
        name=payload.name.strip(),
        channel_type=payload.channel_type,
        target=clean_target,
        is_enabled=payload.is_enabled,
    )
    session.add(dest)
    await session.commit()
    await session.refresh(dest)
    return NotificationDestinationOut.model_validate(dest)


@router.patch("/{destination_id}", response_model=NotificationDestinationOut)
async def update_notification_destination(
    workspace_id: uuid.UUID,
    destination_id: uuid.UUID,
    payload: NotificationDestinationUpdate,
    _: WorkspaceMembership = Depends(
        require_workspace_role(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
    ),
    session: AsyncSession = Depends(get_db_session),
) -> NotificationDestinationOut:
    dest = (
        await session.execute(
            select(NotificationDestination).where(
                NotificationDestination.id == destination_id,
                NotificationDestination.workspace_id == workspace_id,
            )
        )
    ).scalar_one_or_none()
    if dest is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification destination not found.",
        )

    if payload.name is not None:
        dest.name = payload.name.strip()
    if payload.is_enabled is not None:
        dest.is_enabled = payload.is_enabled
    await session.commit()
    await session.refresh(dest)
    return NotificationDestinationOut.model_validate(dest)


@router.post("/{destination_id}/test")
async def test_notification_destination(
    workspace_id: uuid.UUID,
    destination_id: uuid.UUID,
    _: WorkspaceMembership = Depends(
        require_workspace_role(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
    ),
    session: AsyncSession = Depends(get_db_session),
) -> dict[str, str]:
    dest = (
        await session.execute(
            select(NotificationDestination).where(
                NotificationDestination.id == destination_id,
                NotificationDestination.workspace_id == workspace_id,
            )
        )
    ).scalar_one_or_none()
    if dest is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification destination not found.",
        )

    try:
        await notifier.send_test_notification(dest)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to deliver test notification: {exc}",
        ) from exc

    return {"status": "sent"}


@router.delete("/{destination_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_notification_destination(
    workspace_id: uuid.UUID,
    destination_id: uuid.UUID,
    _: WorkspaceMembership = Depends(
        require_workspace_role(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
    ),
    session: AsyncSession = Depends(get_db_session),
) -> None:
    dest = (
        await session.execute(
            select(NotificationDestination).where(
                NotificationDestination.id == destination_id,
                NotificationDestination.workspace_id == workspace_id,
            )
        )
    ).scalar_one_or_none()
    if dest is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification destination not found.",
        )
    await session.delete(dest)
    await session.commit()
