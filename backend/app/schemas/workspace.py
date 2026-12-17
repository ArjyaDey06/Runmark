"""Pydantic schemas for workspaces, memberships, and invites."""

import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field

from app.db.models import WorkspaceRole


class WorkspaceCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)


class WorkspaceSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    slug: str
    is_personal: bool
    role: WorkspaceRole
    created_at: datetime


class WorkspaceMemberOut(BaseModel):
    user_id: uuid.UUID
    email: str
    full_name: str | None = None
    avatar_url: str | None = None
    role: WorkspaceRole
    joined_at: datetime


class MemberRoleUpdate(BaseModel):
    role: WorkspaceRole


class InviteCreate(BaseModel):
    role: WorkspaceRole = WorkspaceRole.MEMBER
    restricted_email: str | None = Field(default=None, max_length=320)
    expires_in_hours: int = Field(default=72, ge=1, le=720)


class InviteCreateResponse(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    role: WorkspaceRole
    restricted_email: str | None = None
    expires_at: datetime
    invite_token: str


class InviteAcceptRequest(BaseModel):
    token: str = Field(min_length=10)
