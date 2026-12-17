"""Workflow run history and job detail endpoints."""

from collections import defaultdict
from datetime import datetime, timedelta, timezone
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_workspace_role
from app.db.models import Incident, Repository, WorkflowRun, WorkspaceMembership
from app.db.session import get_db_session
from app.schemas.workflow import (
    CategoryStat,
    DailyRunStat,
    WorkflowJobOut,
    WorkflowRunDetailOut,
    WorkflowRunSummaryOut,
    WorkspaceStatsOut,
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

    stmt = stmt.order_by(
        func.coalesce(
            WorkflowRun.completed_at,
            WorkflowRun.started_at,
            WorkflowRun.created_at,
        ).desc()
    ).limit(limit)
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


@router.get("/stats", response_model=WorkspaceStatsOut)
async def get_workspace_stats(
    workspace_id: uuid.UUID,
    days: int = Query(default=14, ge=1, le=90),
    _: WorkspaceMembership = Depends(require_workspace_role()),
    session: AsyncSession = Depends(get_db_session),
) -> WorkspaceStatsOut:
    """Return daily pass/fail activity and incident category breakdown for charts."""
    today = datetime.now(timezone.utc).date()
    start_date = today - timedelta(days=days - 1)
    start_dt = datetime.combine(start_date, datetime.min.time(), tzinfo=timezone.utc)

    runs_result = await session.execute(
        select(WorkflowRun.status, WorkflowRun.conclusion, WorkflowRun.created_at).where(
            WorkflowRun.workspace_id == workspace_id,
            WorkflowRun.created_at >= start_dt,
        )
    )
    daily_counts: dict[str, dict[str, int]] = {
        (start_date + timedelta(days=i)).isoformat(): {"passed": 0, "failed": 0, "total": 0}
        for i in range(days)
    }

    total_runs = 0
    passed_runs = 0
    failed_runs = 0
    for status_val, conclusion, created_at in runs_result.all():
        total_runs += 1
        day_key = created_at.date().isoformat()
        bucket = daily_counts.get(day_key)
        if bucket is not None:
            bucket["total"] += 1
        if conclusion == "success":
            passed_runs += 1
            if bucket is not None:
                bucket["passed"] += 1
        elif conclusion in ("failure", "timed_out"):
            failed_runs += 1
            if bucket is not None:
                bucket["failed"] += 1

    completed = passed_runs + failed_runs
    pass_rate = round((passed_runs / completed) * 100, 1) if completed > 0 else None

    inc_result = await session.execute(
        select(Incident.category).where(Incident.workspace_id == workspace_id)
    )
    cat_counts: dict[str, int] = defaultdict(int)
    total_incidents = 0
    for (cat,) in inc_result.all():
        total_incidents += 1
        cat_counts[cat or "pending"] += 1

    return WorkspaceStatsOut(
        total_runs=total_runs,
        passed_runs=passed_runs,
        failed_runs=failed_runs,
        pass_rate=pass_rate,
        total_incidents=total_incidents,
        daily_runs=[
            DailyRunStat(date=d, **counts) for d, counts in sorted(daily_counts.items())
        ],
        incident_categories=[
            CategoryStat(category=cat, count=cnt)
            for cat, cnt in sorted(cat_counts.items(), key=lambda x: -x[1])
        ],
    )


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
