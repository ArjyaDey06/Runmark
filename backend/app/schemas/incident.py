"""Pydantic schemas for AI investigation incidents and verified citations."""

import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict


class IncidentCitationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    source_type: str
    reference: str
    excerpt: str
    verified: bool


class IncidentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    workspace_id: uuid.UUID
    source_type: str
    source_id: uuid.UUID
    status: str
    category: str | None = None
    summary: str | None = None
    root_cause: str | None = None
    next_action: str | None = None
    confidence: float | None = None
    provider: str | None = None
    model_name: str | None = None
    error_message: str | None = None
    created_at: datetime
    updated_at: datetime
    citations: list[IncidentCitationOut] = []


class IncidentListItemOut(IncidentOut):
    repository_full_name: str | None = None
    workflow_name: str | None = None
    run_number: int | None = None
    html_url: str | None = None
