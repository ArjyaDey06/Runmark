"""Pydantic schemas for GitHub App installations and repository monitoring."""

import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict


class GitHubInstallUrlOut(BaseModel):
    install_url: str


class GitHubInstallationCallbackRequest(BaseModel):
    installation_id: int


class GitHubInstallationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    workspace_id: uuid.UUID
    installation_id: int
    account_login: str
    account_type: str
    created_at: datetime


class RepositoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    workspace_id: uuid.UUID
    installation_id: uuid.UUID
    github_repo_id: int
    owner: str
    name: str
    full_name: str
    default_branch: str
    is_private: bool
    monitoring_enabled: bool
    created_at: datetime


class RepositoryMonitoringUpdate(BaseModel):
    monitoring_enabled: bool


class BulkMonitoringUpdate(BaseModel):
    monitoring_enabled: bool


class SyncReposResponse(BaseModel):
    installation: GitHubInstallationOut
    synced_count: int
    repositories: list[RepositoryOut]
