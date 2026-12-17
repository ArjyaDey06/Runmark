"""Idempotent GitHub webhook receiver endpoint."""

import json
from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.security import verify_github_webhook_signature
from app.db.models import Incident, WebhookDelivery
from app.db.session import get_db_session
from app.services import github_webhooks
from app.workers.queue import enqueue_workflow_investigation

router = APIRouter(prefix="/webhooks", tags=["webhooks"])


@router.post("/github")
async def receive_github_webhook(
    request: Request,
    x_github_event: str | None = Header(default=None),
    x_github_delivery: str | None = Header(default=None),
    x_hub_signature_256: str | None = Header(default=None),
    session: AsyncSession = Depends(get_db_session),
) -> dict:
    """Verify signature, enforce delivery idempotency, and ingest GitHub events."""
    raw_body = await request.body()
    settings = get_settings()

    if not settings.github_webhook_secret:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="GITHUB_WEBHOOK_SECRET is not configured.",
        )

    if not verify_github_webhook_signature(
        raw_body, x_hub_signature_256, settings.github_webhook_secret
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid webhook signature.",
        )

    if not x_github_delivery or not x_github_event:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Missing X-GitHub-Delivery or X-GitHub-Event header.",
        )

    # Idempotency check
    existing_delivery = await session.execute(
        select(WebhookDelivery.id).where(
            WebhookDelivery.delivery_id == x_github_delivery
        )
    )
    if existing_delivery.scalar_one_or_none() is not None:
        return {"status": "duplicate", "delivery_id": x_github_delivery}

    try:
        payload = json.loads(raw_body.decode("utf-8"))
    except json.JSONDecodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid JSON payload.",
        ) from exc

    session.add(
        WebhookDelivery(
            delivery_id=x_github_delivery,
            event_type=x_github_event,
            action=payload.get("action"),
        )
    )

    if x_github_event == "ping":
        outcome = {"status": "pong"}
    elif x_github_event == "workflow_run":
        outcome = await github_webhooks.handle_workflow_run_event(session, payload)
        # On failed workflow run, create/reset Incident and enqueue background investigation
        if (
            outcome.get("status") == "processed"
            and outcome.get("conclusion") in ("failure", "timed_out")
            and outcome.get("workflow_run_id")
        ):
            import uuid

            run_uuid = uuid.UUID(outcome["workflow_run_id"])
            existing_inc = (
                await session.execute(
                    select(Incident).where(
                        Incident.source_type == "github_workflow_run",
                        Incident.source_id == run_uuid,
                    )
                )
            ).scalar_one_or_none()
            if existing_inc is None:
                from app.db.models import WorkflowRun

                wf_run = (
                    await session.execute(
                        select(WorkflowRun).where(WorkflowRun.id == run_uuid)
                    )
                ).scalar_one()
                existing_inc = Incident(
                    workspace_id=wf_run.workspace_id,
                    source_type="github_workflow_run",
                    source_id=run_uuid,
                    status="pending",
                )
                session.add(existing_inc)
                await session.flush()
            outcome["incident_id"] = str(existing_inc.id)
    elif x_github_event == "workflow_job":
        outcome = await github_webhooks.handle_workflow_job_event(session, payload)
    elif x_github_event == "installation_repositories":
        outcome = await github_webhooks.handle_installation_repositories_event(
            session, payload
        )
    else:
        outcome = {"status": "ignored", "event": x_github_event}

    await session.commit()

    if outcome.get("incident_id"):
        outcome["enqueued"] = await enqueue_workflow_investigation(
            outcome["incident_id"]
        )

    return {"delivery_id": x_github_delivery, "event": x_github_event, **outcome}
