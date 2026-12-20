"""Phase 2 endpoints for hosting provider integrations, monitored services, and deployments."""

import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_workspace_role
from app.db.models import (
    Deployment,
    Incident,
    MonitoredService,
    ProviderConnection,
    WorkspaceMembership,
    WorkspaceRole,
)
from app.db.session import get_db_session
from app.providers import list_supported_providers
from app.schemas.deployment import (
    DeploymentDetailOut,
    DeploymentOut,
    MonitoredServiceOut,
    MonitoredServicePatchIn,
    ProviderConnectIn,
    ProviderConnectResponse,
    ProviderConnectionOut,
    SupportedProviderOut,
    SyncDeploymentsResponse,
)
from app.schemas.incident import IncidentCitationOut, IncidentOut
from app.services import deployments as deployment_service
from app.workers.queue import enqueue_deployment_investigation
from app.workers.tasks import run_deployment_investigation

router = APIRouter(prefix="/workspaces/{workspace_id}", tags=["deployments"])


def _to_connection_out(conn: ProviderConnection) -> ProviderConnectionOut:
    return ProviderConnectionOut(
        id=conn.id,
        workspace_id=conn.workspace_id,
        provider=conn.provider,
        display_name=conn.display_name,
        external_account_id=conn.external_account_id,
        is_active=conn.is_active,
        last_synced_at=conn.last_synced_at,
        created_at=conn.created_at,
    )


def _to_service_out(svc: MonitoredService) -> MonitoredServiceOut:
    return MonitoredServiceOut(
        id=svc.id,
        workspace_id=svc.workspace_id,
        connection_id=svc.connection_id,
        provider=svc.provider,
        external_service_id=svc.external_service_id,
        name=svc.name,
        framework=svc.framework,
        production_url=svc.production_url,
        repo_full_name=svc.repo_full_name,
        monitoring_enabled=svc.monitoring_enabled,
        created_at=svc.created_at,
    )


def _to_deployment_out(dep: Deployment, service_name: str) -> DeploymentOut:
    return DeploymentOut(
        id=dep.id,
        workspace_id=dep.workspace_id,
        service_id=dep.service_id,
        service_name=service_name,
        provider=dep.provider,
        external_deployment_id=dep.external_deployment_id,
        status=dep.status,
        environment=dep.environment,
        branch=dep.branch,
        commit_sha=dep.commit_sha,
        commit_message=dep.commit_message,
        actor_login=dep.actor_login,
        deploy_url=dep.deploy_url,
        inspector_url=dep.inspector_url,
        started_at=dep.started_at,
        completed_at=dep.completed_at,
        created_at=dep.created_at,
    )


@router.get("/integrations/supported", response_model=list[SupportedProviderOut])
async def get_supported_providers(
    workspace_id: uuid.UUID,
    _: WorkspaceMembership = Depends(require_workspace_role()),
) -> list[SupportedProviderOut]:
    return [SupportedProviderOut(**p) for p in list_supported_providers()]


@router.get("/integrations", response_model=list[ProviderConnectionOut])
async def list_integrations(
    workspace_id: uuid.UUID,
    _: WorkspaceMembership = Depends(require_workspace_role()),
    session: AsyncSession = Depends(get_db_session),
) -> list[ProviderConnectionOut]:
    rows = (
        await session.execute(
            select(ProviderConnection)
            .where(ProviderConnection.workspace_id == workspace_id)
            .order_by(ProviderConnection.created_at.desc())
        )
    ).scalars().all()
    return [_to_connection_out(r) for r in rows]


@router.post(
    "/integrations",
    response_model=ProviderConnectResponse,
    status_code=status.HTTP_201_CREATED,
)
async def connect_integration(
    workspace_id: uuid.UUID,
    payload: ProviderConnectIn,
    membership: WorkspaceMembership = Depends(
        require_workspace_role(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
    ),
    session: AsyncSession = Depends(get_db_session),
) -> ProviderConnectResponse:
    try:
        conn, services = await deployment_service.connect_provider(
            session=session,
            workspace_id=workspace_id,
            user_id=membership.user_id,
            provider=payload.provider,
            api_token=payload.api_token,
            display_name=payload.display_name,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    return ProviderConnectResponse(
        connection=_to_connection_out(conn),
        services=[_to_service_out(s) for s in services],
    )


@router.post("/integrations/{connection_id}/sync", response_model=list[MonitoredServiceOut])
async def sync_integration(
    workspace_id: uuid.UUID,
    connection_id: uuid.UUID,
    _: WorkspaceMembership = Depends(
        require_workspace_role(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
    ),
    session: AsyncSession = Depends(get_db_session),
) -> list[MonitoredServiceOut]:
    conn = (
        await session.execute(
            select(ProviderConnection).where(
                ProviderConnection.id == connection_id,
                ProviderConnection.workspace_id == workspace_id,
            )
        )
    ).scalar_one_or_none()
    if conn is None:
        raise HTTPException(status_code=404, detail="Integration not found.")

    services = await deployment_service.sync_connection_services(session, conn)
    await session.commit()
    return [_to_service_out(s) for s in services]


@router.delete("/integrations/{connection_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_integration(
    workspace_id: uuid.UUID,
    connection_id: uuid.UUID,
    _: WorkspaceMembership = Depends(
        require_workspace_role(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
    ),
    session: AsyncSession = Depends(get_db_session),
) -> None:
    conn = (
        await session.execute(
            select(ProviderConnection).where(
                ProviderConnection.id == connection_id,
                ProviderConnection.workspace_id == workspace_id,
            )
        )
    ).scalar_one_or_none()
    if conn is None:
        raise HTTPException(status_code=404, detail="Integration not found.")
    await session.delete(conn)
    await session.commit()


@router.get("/services", response_model=list[MonitoredServiceOut])
async def list_services(
    workspace_id: uuid.UUID,
    _: WorkspaceMembership = Depends(require_workspace_role()),
    session: AsyncSession = Depends(get_db_session),
) -> list[MonitoredServiceOut]:
    rows = (
        await session.execute(
            select(MonitoredService)
            .where(MonitoredService.workspace_id == workspace_id)
            .order_by(MonitoredService.monitoring_enabled.desc(), MonitoredService.name.asc())
        )
    ).scalars().all()
    return [_to_service_out(s) for s in rows]


@router.patch("/services/{service_id}", response_model=MonitoredServiceOut)
async def toggle_service(
    workspace_id: uuid.UUID,
    service_id: uuid.UUID,
    payload: MonitoredServicePatchIn,
    _: WorkspaceMembership = Depends(
        require_workspace_role(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
    ),
    session: AsyncSession = Depends(get_db_session),
) -> MonitoredServiceOut:
    svc = (
        await session.execute(
            select(MonitoredService).where(
                MonitoredService.id == service_id,
                MonitoredService.workspace_id == workspace_id,
            )
        )
    ).scalar_one_or_none()
    if svc is None:
        raise HTTPException(status_code=404, detail="Service not found.")
    svc.monitoring_enabled = payload.monitoring_enabled
    await session.commit()
    await session.refresh(svc)
    return _to_service_out(svc)


@router.get("/deployments", response_model=list[DeploymentOut])
async def list_deployments(
    workspace_id: uuid.UUID,
    status_filter: str | None = Query(default=None, alias="status"),
    provider: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    _: WorkspaceMembership = Depends(require_workspace_role()),
    session: AsyncSession = Depends(get_db_session),
) -> list[DeploymentOut]:
    stmt = (
        select(Deployment, MonitoredService.name)
        .join(MonitoredService, MonitoredService.id == Deployment.service_id)
        .where(Deployment.workspace_id == workspace_id)
        .order_by(Deployment.created_at.desc())
        .limit(limit)
    )
    if status_filter:
        stmt = stmt.where(Deployment.status == status_filter)
    if provider:
        stmt = stmt.where(Deployment.provider == provider)

    rows = (await session.execute(stmt)).all()
    return [_to_deployment_out(dep, svc_name) for dep, svc_name in rows]


@router.post("/deployments/sync", response_model=SyncDeploymentsResponse)
async def sync_deployments(
    workspace_id: uuid.UUID,
    _: WorkspaceMembership = Depends(
        require_workspace_role(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
    ),
    session: AsyncSession = Depends(get_db_session),
) -> SyncDeploymentsResponse:
    synced, triggered = await deployment_service.sync_workspace_deployments(
        session, workspace_id
    )
    return SyncDeploymentsResponse(
        synced_deployments=synced,
        triggered_investigations=triggered,
    )


@router.get("/deployments/{deployment_id}", response_model=DeploymentDetailOut)
async def get_deployment_detail(
    workspace_id: uuid.UUID,
    deployment_id: uuid.UUID,
    _: WorkspaceMembership = Depends(require_workspace_role()),
    session: AsyncSession = Depends(get_db_session),
) -> DeploymentDetailOut:
    row = (
        await session.execute(
            select(Deployment, MonitoredService.name)
            .join(MonitoredService, MonitoredService.id == Deployment.service_id)
            .where(
                Deployment.id == deployment_id,
                Deployment.workspace_id == workspace_id,
            )
        )
    ).one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Deployment not found.")
    dep, svc_name = row

    inc = (
        await session.execute(
            select(Incident)
            .options(selectinload(Incident.citations))
            .where(
                Incident.source_type == "deployment",
                Incident.source_id == dep.id,
            )
        )
    ).scalar_one_or_none()

    inc_out = None
    if inc is not None:
        inc_out = IncidentOut(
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
                IncidentCitationOut(
                    id=c.id,
                    source_type=c.source_type,
                    reference=c.reference,
                    excerpt=c.excerpt,
                    verified=c.verified,
                )
                for c in inc.citations
            ],
        )

    base = _to_deployment_out(dep, svc_name)
    return DeploymentDetailOut(**base.model_dump(), incident=inc_out)


@router.post("/deployments/{deployment_id}/investigate", response_model=IncidentOut)
async def trigger_deployment_investigation(
    workspace_id: uuid.UUID,
    deployment_id: uuid.UUID,
    _: WorkspaceMembership = Depends(require_workspace_role()),
    session: AsyncSession = Depends(get_db_session),
) -> IncidentOut:
    dep = (
        await session.execute(
            select(Deployment).where(
                Deployment.id == deployment_id,
                Deployment.workspace_id == workspace_id,
            )
        )
    ).scalar_one_or_none()
    if dep is None:
        raise HTTPException(status_code=404, detail="Deployment not found.")

    inc, _ = await deployment_service.ensure_deployment_incident(
        session, dep, enqueue=False
    )
    inc.status = "pending"
    inc.error_message = None
    await session.commit()

    enqueued = await enqueue_deployment_investigation(str(inc.id))
    if not enqueued:
        inc = await run_deployment_investigation(session, inc.id)

    inc = (
        await session.execute(
            select(Incident)
            .options(selectinload(Incident.citations))
            .where(Incident.id == inc.id)
        )
    ).scalar_one()

    return IncidentOut(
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
            IncidentCitationOut(
                id=c.id,
                source_type=c.source_type,
                reference=c.reference,
                excerpt=c.excerpt,
                verified=c.verified,
            )
            for c in inc.citations
        ],
    )
