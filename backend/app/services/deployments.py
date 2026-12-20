"""Service layer for connecting hosting providers, syncing services, and polling deployments."""

from datetime import datetime, timezone
import uuid
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import (
    Deployment,
    Incident,
    MonitoredService,
    ProviderConnection,
)
from app.providers import get_provider_adapter
from app.workers.queue import enqueue_deployment_investigation


async def connect_provider(
    session: AsyncSession,
    workspace_id: uuid.UUID,
    user_id: uuid.UUID,
    provider: str,
    api_token: str,
    display_name: str | None = None,
) -> tuple[ProviderConnection, list[MonitoredService]]:
    """Verify a provider token, store the connection, and sync its projects/services."""
    adapter = get_provider_adapter(provider)
    account = await adapter.verify_token(api_token)

    conn = ProviderConnection(
        workspace_id=workspace_id,
        provider=adapter.provider_id,
        display_name=(display_name or account.display_name)[:120],
        api_token=api_token.strip(),
        external_account_id=account.external_account_id,
        is_active=True,
        last_synced_at=datetime.now(timezone.utc),
        created_by_id=user_id,
    )
    session.add(conn)
    await session.flush()

    services = await sync_connection_services(session, conn)
    await session.commit()
    await session.refresh(conn)
    return conn, services


async def sync_connection_services(
    session: AsyncSession, connection: ProviderConnection
) -> list[MonitoredService]:
    """Fetch projects/services from the provider and upsert MonitoredService rows."""
    adapter = get_provider_adapter(connection.provider)
    remote_services = await adapter.list_services(
        connection.api_token, connection.external_account_id
    )

    existing_rows = (
        await session.execute(
            select(MonitoredService).where(
                MonitoredService.workspace_id == connection.workspace_id,
                MonitoredService.provider == connection.provider,
            )
        )
    ).scalars().all()
    by_ext_id = {row.external_service_id: row for row in existing_rows}

    synced: list[MonitoredService] = []
    for item in remote_services:
        svc = by_ext_id.get(item.external_service_id)
        if svc is None:
            svc = MonitoredService(
                workspace_id=connection.workspace_id,
                connection_id=connection.id,
                provider=connection.provider,
                external_service_id=item.external_service_id,
                name=item.name[:255],
                framework=item.framework,
                production_url=item.production_url,
                repo_full_name=item.repo_full_name,
                monitoring_enabled=True,
            )
            session.add(svc)
            await session.flush()
        else:
            svc.connection_id = connection.id
            svc.name = item.name[:255]
            svc.framework = item.framework
            svc.production_url = item.production_url
            svc.repo_full_name = item.repo_full_name
        synced.append(svc)

    connection.last_synced_at = datetime.now(timezone.utc)
    return synced


async def ensure_deployment_incident(
    session: AsyncSession,
    deployment: Deployment,
    enqueue: bool = True,
) -> tuple[Incident, bool]:
    """Get or create an Incident for a failed deployment and optionally enqueue ARQ."""
    existing = (
        await session.execute(
            select(Incident).where(
                Incident.source_type == "deployment",
                Incident.source_id == deployment.id,
            )
        )
    ).scalar_one_or_none()

    if existing is not None:
        return existing, False

    inc = Incident(
        workspace_id=deployment.workspace_id,
        source_type="deployment",
        source_id=deployment.id,
        status="pending",
    )
    session.add(inc)
    await session.flush()
    if enqueue:
        await enqueue_deployment_investigation(str(inc.id))
    return inc, True


async def sync_workspace_deployments(
    session: AsyncSession,
    workspace_id: uuid.UUID,
    limit_per_service: int = 10,
) -> tuple[int, int]:
    """Poll recent deployments for all enabled MonitoredServices in a workspace."""
    rows = (
        await session.execute(
            select(MonitoredService, ProviderConnection)
            .join(
                ProviderConnection,
                ProviderConnection.id == MonitoredService.connection_id,
            )
            .where(
                MonitoredService.workspace_id == workspace_id,
                MonitoredService.monitoring_enabled.is_(True),
                ProviderConnection.is_active.is_(True),
            )
        )
    ).all()

    synced_count = 0
    triggered_count = 0
    incidents_to_enqueue: list[uuid.UUID] = []

    for service, conn in rows:
        adapter = get_provider_adapter(conn.provider)
        remote_deployments = await adapter.list_deployments(
            conn.api_token, service.external_service_id, limit=limit_per_service
        )

        existing_deps = (
            await session.execute(
                select(Deployment).where(Deployment.service_id == service.id)
            )
        ).scalars().all()
        by_ext = {d.external_deployment_id: d for d in existing_deps}

        for item in remote_deployments:
            dep = by_ext.get(item.external_deployment_id)
            if dep is None:
                dep = Deployment(
                    workspace_id=workspace_id,
                    service_id=service.id,
                    provider=conn.provider,
                    external_deployment_id=item.external_deployment_id,
                    status=item.status,
                    environment=item.environment[:64],
                    branch=item.branch,
                    commit_sha=item.commit_sha,
                    commit_message=item.commit_message,
                    actor_login=item.actor_login,
                    deploy_url=item.deploy_url,
                    inspector_url=item.inspector_url,
                    started_at=item.started_at,
                    completed_at=item.completed_at,
                )
                session.add(dep)
                await session.flush()
            else:
                dep.status = item.status
                dep.deploy_url = item.deploy_url or dep.deploy_url
                dep.inspector_url = item.inspector_url or dep.inspector_url
                dep.completed_at = item.completed_at or dep.completed_at

            synced_count += 1
            if dep.status == "failed":
                inc, created = await ensure_deployment_incident(
                    session, dep, enqueue=False
                )
                if created:
                    incidents_to_enqueue.append(inc.id)
                    triggered_count += 1

    await session.commit()
    for inc_id in incidents_to_enqueue:
        await enqueue_deployment_investigation(str(inc_id))

    return synced_count, triggered_count
