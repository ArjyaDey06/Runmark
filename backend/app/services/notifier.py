"""Flexible, per-destination notification dispatcher (Email via Resend, Discord, Slack)."""

from dataclasses import dataclass
from html import escape
import logging
import uuid
import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.db.models import (
    Deployment,
    Incident,
    MonitoredService,
    NotificationDelivery,
    NotificationDestination,
    Repository,
    WorkflowRun,
)

logger = logging.getLogger(__name__)


@dataclass(frozen=True, slots=True)
class AlertPayload:
    title: str
    repo_full_name: str
    workflow_label: str
    category: str
    summary: str
    root_cause: str
    next_action: str
    confidence_pct: int | None
    run_url: str


async def _send_email_resend(target_email: str, alert: AlertPayload) -> None:
    settings = get_settings()
    if not settings.resend_api_key:
        raise RuntimeError("RESEND_API_KEY is not configured.")

    conf_str = f"{alert.confidence_pct}%" if alert.confidence_pct is not None else "n/a"
    subject = f"[Runmark] {alert.repo_full_name}: {alert.summary}"[:180]
    html_body = f"""
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#faf8f5;color:#181715;border:1px solid #e6e1d7;border-radius:10px;">
      <p style="font-size:11px;text-transform:uppercase;letter-spacing:0.12em;color:#d95338;margin:0 0 8px;">{escape(alert.category.replace('_', ' '))} · {conf_str} confidence</p>
      <h2 style="margin:0 0 8px;font-size:20px;line-height:1.3;">{escape(alert.summary)}</h2>
      <p style="margin:0 0 18px;font-size:13px;color:#6b655c;">{escape(alert.repo_full_name)} · {escape(alert.workflow_label)}</p>
      <div style="background:#ffffff;border:1px solid #e6e1d7;border-radius:8px;padding:14px;margin-bottom:14px;">
        <p style="margin:0 0 4px;font-size:11px;text-transform:uppercase;color:#7a7367;">Root Cause</p>
        <p style="margin:0;font-size:14px;line-height:1.5;">{escape(alert.root_cause)}</p>
      </div>
      <div style="background:#eef7f1;border:1px solid #c8e4d3;border-radius:8px;padding:14px;margin-bottom:18px;">
        <p style="margin:0 0 4px;font-size:11px;text-transform:uppercase;color:#286646;">Suggested Fix</p>
        <p style="margin:0;font-size:14px;line-height:1.5;">{escape(alert.next_action)}</p>
      </div>
      {f'<a href="{escape(alert.run_url)}" style="display:inline-block;background:#181715;color:#faf8f5;text-decoration:none;padding:10px 16px;border-radius:6px;font-size:13px;font-weight:500;">View GitHub Run →</a>' if alert.run_url else ''}
    </div>
    """
    text_body = (
        f"{alert.summary}\n"
        f"{alert.repo_full_name} ({alert.workflow_label})\n\n"
        f"Category: {alert.category} (Confidence: {conf_str})\n"
        f"Root Cause: {alert.root_cause}\n"
        f"Next Action: {alert.next_action}\n"
        f"GitHub Run: {alert.run_url}\n"
    )

    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": f"Bearer {settings.resend_api_key}",
                "Content-Type": "application/json",
            },
            json={
                "from": settings.email_from,
                "to": [target_email],
                "subject": subject,
                "html": html_body,
                "text": text_body,
            },
        )
        if resp.is_error:
            raise RuntimeError(f"Resend API {resp.status_code}: {resp.text[:300]}")


async def _send_discord_webhook(webhook_url: str, alert: AlertPayload) -> None:
    conf_str = f"{alert.confidence_pct}%" if alert.confidence_pct is not None else "n/a"
    embed = {
        "title": f"{alert.repo_full_name} — {alert.workflow_label}",
        "url": alert.run_url or None,
        "description": alert.summary,
        "color": 0xD95338,
        "fields": [
            {"name": "Category", "value": alert.category.replace("_", " "), "inline": True},
            {"name": "Confidence", "value": conf_str, "inline": True},
            {"name": "Root Cause", "value": alert.root_cause[:1024], "inline": False},
            {"name": "Suggested Fix", "value": alert.next_action[:1024], "inline": False},
        ],
    }
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(webhook_url, json={"embeds": [embed]})
        if resp.is_error:
            raise RuntimeError(f"Discord webhook {resp.status_code}: {resp.text[:300]}")


async def _send_slack_webhook(webhook_url: str, alert: AlertPayload) -> None:
    conf_str = f"{alert.confidence_pct}%" if alert.confidence_pct is not None else "n/a"
    link_line = f"\n<{alert.run_url}|View GitHub Run →>" if alert.run_url else ""
    text = (
        f"*{alert.repo_full_name}* · {alert.workflow_label}\n"
        f"*{alert.summary}*\n"
        f"• *Category:* {alert.category.replace('_', ' ')} ({conf_str})\n"
        f"• *Root Cause:* {alert.root_cause}\n"
        f"• *Next Action:* {alert.next_action}"
        f"{link_line}"
    )
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(webhook_url, json={"text": text})
        if resp.is_error:
            raise RuntimeError(f"Slack webhook {resp.status_code}: {resp.text[:300]}")


async def dispatch_to_destination(
    destination: NotificationDestination, alert: AlertPayload
) -> None:
    """Route an AlertPayload to the destination's configured channel."""
    if destination.channel_type == "email":
        await _send_email_resend(destination.target, alert)
    elif destination.channel_type == "discord_webhook":
        await _send_discord_webhook(destination.target, alert)
    elif destination.channel_type == "slack_webhook":
        await _send_slack_webhook(destination.target, alert)
    else:
        raise RuntimeError(f"Unsupported notification channel: {destination.channel_type}")


async def send_test_notification(destination: NotificationDestination) -> None:
    """Send a sample alert to verify a notification destination."""
    sample = AlertPayload(
        title="Runmark Test Alert",
        repo_full_name="ArjyaDey06/runmark-test",
        workflow_label="CI #1",
        category="code_regression",
        summary="This is a test alert from Runmark.",
        root_cause="Your notification destination is connected and receiving failure reports.",
        next_action="No action needed — you are all set.",
        confidence_pct=100,
        run_url="https://github.com/ArjyaDey06/Runmark",
    )
    await dispatch_to_destination(destination, sample)


async def notify_incident(session: AsyncSession, incident_id: uuid.UUID) -> int:
    """Notify all enabled workspace destinations for an incident, deduped per destination."""
    inc = (
        await session.execute(select(Incident).where(Incident.id == incident_id))
    ).scalar_one_or_none()
    if inc is None or inc.status != "completed":
        return 0

    destinations = (
        await session.execute(
            select(NotificationDestination).where(
                NotificationDestination.workspace_id == inc.workspace_id,
                NotificationDestination.is_enabled.is_(True),
            )
        )
    ).scalars().all()
    if not destinations:
        return 0

    repo_name = "Workflow"
    workflow_label = "Run"
    run_url = ""
    if inc.source_type == "github_workflow_run":
        row = (
            await session.execute(
                select(WorkflowRun, Repository.full_name)
                .join(Repository, Repository.id == WorkflowRun.repository_id)
                .where(WorkflowRun.id == inc.source_id)
            )
        ).one_or_none()
        if row:
            wf_run, repo_name = row
            workflow_label = f"{wf_run.workflow_name} #{wf_run.run_number}"
            run_url = wf_run.html_url
    elif inc.source_type == "deployment":
        row = (
            await session.execute(
                select(Deployment, MonitoredService)
                .join(MonitoredService, MonitoredService.id == Deployment.service_id)
                .where(Deployment.id == inc.source_id)
            )
        ).one_or_none()
        if row:
            dep, svc = row
            repo_name = svc.repo_full_name or svc.name
            workflow_label = f"{dep.provider} · {dep.environment}"
            run_url = dep.inspector_url or dep.deploy_url or ""

    alert = AlertPayload(
        title=f"{repo_name} — {workflow_label}",
        repo_full_name=repo_name,
        workflow_label=workflow_label,
        category=inc.category or "inconclusive",
        summary=inc.summary or "Workflow execution failed.",
        root_cause=inc.root_cause or "See GitHub Actions run for details.",
        next_action=inc.next_action or "Inspect the failed workflow run on GitHub.",
        confidence_pct=round(inc.confidence * 100) if inc.confidence is not None else None,
        run_url=run_url,
    )

    sent_count = 0
    for dest in destinations:
        # Per-destination deduplication check
        existing = (
            await session.execute(
                select(NotificationDelivery.id).where(
                    NotificationDelivery.incident_id == inc.id,
                    NotificationDelivery.destination_id == dest.id,
                )
            )
        ).scalar_one_or_none()
        if existing is not None:
            continue

        try:
            await dispatch_to_destination(dest, alert)
            session.add(
                NotificationDelivery(
                    incident_id=inc.id,
                    destination_id=dest.id,
                    status="sent",
                )
            )
            sent_count += 1
        except Exception as exc:
            logger.warning(
                "Notification failed for incident %s -> destination %s: %s",
                inc.id,
                dest.id,
                exc,
            )
            session.add(
                NotificationDelivery(
                    incident_id=inc.id,
                    destination_id=dest.id,
                    status="failed",
                    error_message=str(exc)[:500],
                )
            )

    await session.commit()
    return sent_count
