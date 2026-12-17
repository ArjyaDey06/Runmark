"""Workflow run history and job detail endpoints."""

import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_workspace_role
from app.db.models import Repository, WorkflowRun, WorkspaceMembership
from app.db.session import get_db_session
from app.schemas.workflow import (
    WorkflowJobOut,
    WorkflowRunDetailOut,
    WorkflowRunSummaryOut,
)

router = APIRouter(prefix="/workspaces/{workspace_id}/runs", tags=["workflows"])


@router.get("", response_model=list[WorkflowRunSummaryOut])
async def list_workflow_runs(
    workspace_id: uuid.UUID,
    repository_id: uuid.UUID | None = Query(default=None),
    conclusion: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    _: WorkspaceMembership = Depends(require_workspace_role()),
    session: AsyncSession = Depends(get_db_session),
) -> list[WorkflowRunSummaryOut]:
    stmt = (
        select(WorkflowRun, Repository.full_name)
        .join(Repository, Repository.id == WorkflowRun.repository_id)
        .where(WorkflowRun.workspace_id == workspace_id)
    )
    if repository_id is not None:
        stmt = stmt.where(WorkflowRun.repository_id == repository_id)
    if conclusion is not None:
        stmt = stmt.where(WorkflowRun.conclusion == conclusion)

    stmt = stmt.order_by(WorkflowRun.created_at.desc()).limit(limit)
    rows = await session.execute(stmt)

    return [
        WorkflowRunSummaryOut(
            id=run.id,
            workspace_id=run.workspace_id,
            repository_id=run.repository_id,
            repository_full_name=repo_full_name,
            github_run_id=run.github_run_id,
            workflow_name=run.workflow_name,
            run_number=run.run_number,
            run_attempt=run.run_attempt,
            event=run.event,
            status=run.status,
            conclusion=run.conclusion,
            head_branch=run.head_branch,
            head_sha=run.head_sha,
            commit_message=run.commit_message,
            actor_login=run.actor_login,
            html_url=run.html_url,
            started_at=run.started_at,
            completed_at=run.completed_at,
            created_at=run.created_at,
        )
        for run, repo_full_name in rows.all()
    ]


@router.get("/{run_id}", response_model=WorkflowRunDetailOut)
async def get_workflow_run_detail(
    workspace_id: uuid.UUID,
    run_id: uuid.UUID,
    _: WorkspaceMembership = Depends(require_workspace_role()),
    session: AsyncSession = Depends(get_db_session),
) -> WorkflowRunDetailOut:
    stmt = (
        select(WorkflowRun, Repository.full_name)
        .join(Repository, Repository.id == WorkflowRun.repository_id)
        .options(selectinload(WorkflowRun.jobs))
        .where(
            WorkflowRun.id == run_id,
            WorkflowRun.workspace_id == workspace_id,
        )
    )
    row = (await session.execute(stmt)).one_or_none()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Workflow run not found."
        )

    run, repo_full_name = row
    return WorkflowRunDetailOut(
        id=run.id,
        workspace_id=run.workspace_id,
        repository_id=run.repository_id,
        repository_full_name=repo_full_name,
        github_run_id=run.github_run_id,
        workflow_name=run.workflow_name,
        run_number=run.run_number,
        run_attempt=run.run_attempt,
        event=run.event,
        status=run.status,
        conclusion=run.conclusion,
        head_branch=run.head_branch,
        head_sha=run.head_sha,
        commit_message=run.commit_message,
        actor_login=run.actor_login,
        html_url=run.html_url,
        started_at=run.started_at,
        completed_at=run.completed_at,
        created_at=run.created_at,
        jobs=[WorkflowJobOut.model_validate(j) for j in run.jobs],
    )
