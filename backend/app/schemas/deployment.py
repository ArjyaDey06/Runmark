"""Pydantic schemas for Phase 2 deployment providers, services, and deployments."""

from datetime import datetime
import uuid
from pydantic import BaseModel, Field

from app.schemas.incident import IncidentOut


class SupportedProviderOut(BaseModel):
    id: str
    name: str


class ProviderConnectIn(BaseModel):
    provider: str = Field(..., min_length=2, max_length=32)
    api_token: str = Field(..., min_length=6, max_length=512)
    display_name: str | None = Field(default=None, max_length=120)


class ProviderConnectionOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    provider: str
    display_name: str
    external_account_id: str | None
    is_active: bool
    last_synced_at: datetime | None
    created_at: datetime


class MonitoredServiceOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    connection_id: uuid.UUID
    provider: str
    external_service_id: str
    name: str
    framework: str | None
    production_url: str | None
    repo_full_name: str | None
    monitoring_enabled: bool
    created_at: datetime


class MonitoredServicePatchIn(BaseModel):
    monitoring_enabled: bool


class DeploymentOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    service_id: uuid.UUID
    service_name: str
    provider: str
    external_deployment_id: str
    status: str
    environment: str
    branch: str | None
    commit_sha: str | None
    commit_message: str | None
    actor_login: str | None
    deploy_url: str | None
    inspector_url: str | None
    started_at: datetime | None
    completed_at: datetime | None
    created_at: datetime


class DeploymentDetailOut(DeploymentOut):
    incident: IncidentOut | None = None


class ProviderConnectResponse(BaseModel):
    connection: ProviderConnectionOut
    services: list[MonitoredServiceOut]


class SyncDeploymentsResponse(BaseModel):
    synced_deployments: int
    triggered_investigations: int
