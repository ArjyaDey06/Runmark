"""Background worker tasks for workflow failure investigation."""

import logging
import uuid
from typing import Any
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import (
    GitHubInstallation,
    Incident,
    IncidentCitation,
    Repository,
    WorkflowRun,
)
from app.db.session import AsyncSessionLocal
from app.services import github_app, github_rest, investigator, notifier

logger = logging.getLogger(__name__)


async def run_workflow_investigation(
    session: AsyncSession, incident_id: uuid.UUID
) -> Incident:
    """Execute the full log-fetch -> LLM -> citation-verify pipeline for an Incident."""
    result = await session.execute(select(Incident).where(Incident.id == incident_id))
    incident = result.scalar_one()

    incident.status = "investigating"
    incident.error_message = None
    await session.commit()

    try:
        run_row = (
            await session.execute(
                select(WorkflowRun, Repository, GitHubInstallation)
                .join(Repository, Repository.id == WorkflowRun.repository_id)
                .join(
                    GitHubInstallation,
                    GitHubInstallation.id == Repository.installation_id,
                )
                .where(WorkflowRun.id == incident.source_id)
            )
        ).one()
        wf_run, repo, installation = run_row

        token = await github_app.get_installation_token(installation.installation_id)
        failed_jobs = await github_rest.get_failed_jobs(
            repo.owner, repo.name, wf_run.github_run_id, token=token
        )

        log_sections: list[str] = []
        for job in failed_jobs[:4]:
            job_id = int(job["id"])
            job_name = job.get("name", f"job-{job_id}")
            sliced = await github_rest.get_job_logs(
                repo.owner, repo.name, job_id, token=token, max_lines=120
            )
            log_sections.append(f"--- JOB: {job_name} (id={job_id}) ---\n{sliced}")

        log_bundle = "\n\n".join(log_sections)

        verdict, verified_pairs, provider_name, model_name = (
            await investigator.investigate_logs(
                repo_full_name=repo.full_name,
                workflow_name=wf_run.workflow_name,
                run_number=wf_run.run_number,
                branch=wf_run.head_branch,
                commit_message=wf_run.commit_message,
                log_bundle=log_bundle,
            )
        )

        await session.execute(
            delete(IncidentCitation).where(IncidentCitation.incident_id == incident.id)
        )
        for citation, is_verified in verified_pairs:
            session.add(
                IncidentCitation(
                    incident_id=incident.id,
                    source_type=citation.source_type,
                    reference=citation.reference[:255],
                    excerpt=citation.excerpt,
                    verified=is_verified,
                )
            )

        incident.status = "completed"
        incident.category = verdict.category
        incident.summary = verdict.summary[:512]
        incident.root_cause = verdict.root_cause
        incident.next_action = verdict.next_action
        incident.confidence = verdict.confidence
        incident.provider = provider_name
        incident.model_name = model_name
        incident.error_message = None
        await session.commit()
        await session.refresh(incident)

        await notifier.notify_incident(session, incident.id)
        return incident
    except Exception as exc:
        logger.exception("Investigation failed for incident %s", incident_id)
        incident.status = "failed"
        incident.error_message = str(exc)[:1000]
        await session.commit()
        await session.refresh(incident)
        return incident


async def investigate_workflow_run(ctx: dict[str, Any], incident_id_str: str) -> str:
    """ARQ entrypoint for background workflow failure investigation."""
    incident_id = uuid.UUID(incident_id_str)
    async with AsyncSessionLocal() as session:
        incident = await run_workflow_investigation(session, incident_id)
        return incident.status
