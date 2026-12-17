"""Pydantic schemas for authentication and user session responses."""

import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict

from app.schemas.workspace import WorkspaceSummary


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    full_name: str | None = None
    avatar_url: str | None = None
    is_active: bool
    created_at: datetime


class AuthSessionResponse(BaseModel):
    user: UserOut
    workspaces: list[WorkspaceSummary]
