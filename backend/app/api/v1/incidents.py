"""Incident listing, detail, and manual investigation endpoints."""

import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_workspace_role
from app.db.models import (
    Incident,
    Repository,
    WorkflowRun,
    WorkspaceMembership,
)
from app.db.session import get_db_session
from app.schemas.incident import IncidentCitationOut, IncidentListItemOut, IncidentOut
from app.workers.queue import enqueue_workflow_investigation
from app.workers.tasks import run_workflow_investigation

router = APIRouter(prefix="/workspaces/{workspace_id}", tags=["incidents"])


@router.get("/incidents", response_model=list[IncidentListItemOut])
async def list_incidents(
    workspace_id: uuid.UUID,
    limit: int = Query(default=50, ge=1, le=200),
    _: WorkspaceMembership = Depends(require_workspace_role()),
    session: AsyncSession = Depends(get_db_session),
) -> list[IncidentListItemOut]:
    rows = await session.execute(
        select(Incident, WorkflowRun, Repository.full_name)
        .outerjoin(
            WorkflowRun,
            (Incident.source_type == "github_workflow_run")
            & (Incident.source_id == WorkflowRun.id),
        )
        .outerjoin(Repository, Repository.id == WorkflowRun.repository_id)
        .options(selectinload(Incident.citations))
        .where(Incident.workspace_id == workspace_id)
        .order_by(Incident.created_at.desc())
        .limit(limit)
    )

    items: list[IncidentListItemOut] = []
    for inc, wf_run, repo_full_name in rows.all():
        items.append(
            IncidentListItemOut(
                id=inc.id,
                workspace_id=inc.workspace_id,
                source_type=inc.source_type,
                source_id=inc.source_id,
                status=inc.status,
                category=inc.category,
                summary=inc.summary,
                root_cause=inc.root_cause,
                next_action=inc.next_action,
                confidence=inc.confidence,
                provider=inc.provider,
                model_name=inc.model_name,
                error_message=inc.error_message,
                created_at=inc.created_at,
                updated_at=inc.updated_at,
                citations=[
                    IncidentCitationOut.model_validate(c) for c in inc.citations
                ],
                repository_full_name=repo_full_name,
                workflow_name=wf_run.workflow_name if wf_run else None,
                run_number=wf_run.run_number if wf_run else None,
                html_url=wf_run.html_url if wf_run else None,
            )
        )
    return items


@router.get("/incidents/{incident_id}", response_model=IncidentListItemOut)
async def get_incident_detail(
    workspace_id: uuid.UUID,
    incident_id: uuid.UUID,
    _: WorkspaceMembership = Depends(require_workspace_role()),
    session: AsyncSession = Depends(get_db_session),
) -> IncidentListItemOut:
    row = (
        await session.execute(
            select(Incident, WorkflowRun, Repository.full_name)
            .outerjoin(
                WorkflowRun,
                (Incident.source_type == "github_workflow_run")
                & (Incident.source_id == WorkflowRun.id),
            )
            .outerjoin(Repository, Repository.id == WorkflowRun.repository_id)
            .options(selectinload(Incident.citations))
            .where(
                Incident.id == incident_id,
                Incident.workspace_id == workspace_id,
            )
        )
    ).one_or_none()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found."
        )

    inc, wf_run, repo_full_name = row
    return IncidentListItemOut(
        id=inc.id,
        workspace_id=inc.workspace_id,
        source_type=inc.source_type,
        source_id=inc.source_id,
        status=inc.status,
        category=inc.category,
        summary=inc.summary,
        root_cause=inc.root_cause,
        next_action=inc.next_action,
        confidence=inc.confidence,
        provider=inc.provider,
        model_name=inc.model_name,
        error_message=inc.error_message,
        created_at=inc.created_at,
        updated_at=inc.updated_at,
        citations=[IncidentCitationOut.model_validate(c) for c in inc.citations],
        repository_full_name=repo_full_name,
        workflow_name=wf_run.workflow_name if wf_run else None,
        run_number=wf_run.run_number if wf_run else None,
        html_url=wf_run.html_url if wf_run else None,
    )


@router.get("/runs/{run_id}/incident", response_model=IncidentOut | None)
async def get_run_incident(
    workspace_id: uuid.UUID,
    run_id: uuid.UUID,
    _: WorkspaceMembership = Depends(require_workspace_role()),
    session: AsyncSession = Depends(get_db_session),
) -> IncidentOut | None:
    inc = (
        await session.execute(
            select(Incident)
            .options(selectinload(Incident.citations))
            .where(
                Incident.workspace_id == workspace_id,
                Incident.source_type == "github_workflow_run",
                Incident.source_id == run_id,
            )
        )
    ).scalar_one_or_none()
    if inc is None:
        return None
    return IncidentOut.model_validate(inc)


@router.post("/runs/{run_id}/investigate", response_model=IncidentOut)
async def trigger_run_investigation(
    workspace_id: uuid.UUID,
    run_id: uuid.UUID,
    _: WorkspaceMembership = Depends(require_workspace_role()),
    session: AsyncSession = Depends(get_db_session),
) -> IncidentOut:
    wf_run = (
        await session.execute(
            select(WorkflowRun).where(
                WorkflowRun.id == run_id,
                WorkflowRun.workspace_id == workspace_id,
            )
        )
    ).scalar_one_or_none()
    if wf_run is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Workflow run not found."
        )

    inc = (
        await session.execute(
            select(Incident)
            .options(selectinload(Incident.citations))
            .where(
                Incident.workspace_id == workspace_id,
                Incident.source_type == "github_workflow_run",
                Incident.source_id == run_id,
            )
        )
    ).scalar_one_or_none()

    if inc is None:
        inc = Incident(
            workspace_id=workspace_id,
            source_type="github_workflow_run",
            source_id=run_id,
            status="pending",
        )
        session.add(inc)
        await session.commit()
        await session.refresh(inc)
    else:
        inc.status = "pending"
        inc.error_message = None
        await session.commit()

    enqueued = await enqueue_workflow_investigation(str(inc.id))
    if not enqueued:
        # Fallback: run inline when Redis is not running locally
        inc = await run_workflow_investigation(session, inc.id)

    refreshed = (
        await session.execute(
            select(Incident)
            .options(selectinload(Incident.citations))
            .where(Incident.id == inc.id)
        )
    ).scalar_one()
    return IncidentOut.model_validate(refreshed)
