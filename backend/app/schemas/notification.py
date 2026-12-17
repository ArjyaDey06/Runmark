"""Pydantic schemas for flexible workspace notification destinations."""

from typing import Literal
import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field

ChannelType = Literal["email", "discord_webhook", "slack_webhook"]


class NotificationDestinationCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    channel_type: ChannelType
    target: str = Field(min_length=3, max_length=1024)
    is_enabled: bool = True


class NotificationDestinationUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    is_enabled: bool | None = None


class NotificationDestinationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    workspace_id: uuid.UUID
    name: str
    channel_type: str
    target: str
    is_enabled: bool
    created_at: datetime
