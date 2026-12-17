"""Pydantic schemas for GitHub Actions workflow runs and jobs."""

import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict


class FailedStepOut(BaseModel):
    number: int | None = None
    name: str | None = None
    conclusion: str | None = None


class WorkflowJobOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    github_job_id: int
    name: str
    status: str
    conclusion: str | None = None
    failed_steps: list[FailedStepOut] | None = None
    html_url: str
    started_at: datetime | None = None
    completed_at: datetime | None = None


class WorkflowRunSummaryOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    repository_id: uuid.UUID
    repository_full_name: str
    github_run_id: int
    workflow_name: str
    run_number: int
    run_attempt: int
    event: str
    status: str
    conclusion: str | None = None
    head_branch: str | None = None
    head_sha: str | None = None
    commit_message: str | None = None
    actor_login: str | None = None
    html_url: str
    started_at: datetime | None = None
    completed_at: datetime | None = None
    created_at: datetime


class WorkflowRunDetailOut(WorkflowRunSummaryOut):
    jobs: list[WorkflowJobOut] = []


class DailyRunStat(BaseModel):
    date: str
    passed: int
    failed: int
    total: int


class CategoryStat(BaseModel):
    category: str
    count: int


class WorkspaceStatsOut(BaseModel):
    total_runs: int
    passed_runs: int
    failed_runs: int
    pass_rate: float | None
    total_incidents: int
    daily_runs: list[DailyRunStat]
    incident_categories: list[CategoryStat]
