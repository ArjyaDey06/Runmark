"""GitHub Actions webhook event processors (separate from future deployment events)."""

from datetime import datetime
from typing import Any
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import (
    GitHubInstallation,
    Repository,
    WorkflowJob,
    WorkflowRun,
)

STATUS_PRECEDENCE = {
    "queued": 1,
    "requested": 1,
    "waiting": 1,
    "pending": 1,
    "in_progress": 2,
    "completed": 3,
}


def _parse_dt(value: str | None) -> datetime | None:
    if not value:
        return None
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def _should_advance_status(current: str, incoming: str) -> bool:
    return STATUS_PRECEDENCE.get(incoming, 0) >= STATUS_PRECEDENCE.get(current, 0)


async def _find_monitored_repos(
    session: AsyncSession, github_repo_id: int
) -> list[Repository]:
    result = await session.execute(
        select(Repository).where(
            Repository.github_repo_id == github_repo_id,
            Repository.monitoring_enabled.is_(True),
        )
    )
    return list(result.scalars().all())


async def handle_workflow_run_event(
    session: AsyncSession, payload: dict[str, Any]
) -> dict[str, Any]:
    """Process GitHub `workflow_run` webhook events across all monitoring workspaces."""
    repo_data = payload.get("repository") or {}
    run_data = payload.get("workflow_run") or {}
    github_repo_id = repo_data.get("id")
    github_run_id = run_data.get("id")

    if not github_repo_id or not github_run_id:
        return {"status": "ignored", "reason": "missing_ids"}

    repos = await _find_monitored_repos(session, int(github_repo_id))
    if not repos:
        return {"status": "ignored", "reason": "repo_not_monitored"}

    incoming_status = run_data.get("status") or "queued"
    incoming_conclusion = run_data.get("conclusion")
    head_commit = run_data.get("head_commit") or {}
    actor = run_data.get("actor") or payload.get("sender") or {}

    failed_run_ids: list[str] = []
    last_run_id: str | None = None

    for repo in repos:
        result = await session.execute(
            select(WorkflowRun).where(
                WorkflowRun.workspace_id == repo.workspace_id,
                WorkflowRun.github_run_id == int(github_run_id),
            )
        )
        wf_run = result.scalar_one_or_none()

        if wf_run is None:
            new_run = WorkflowRun(
                workspace_id=repo.workspace_id,
                repository_id=repo.id,
                github_run_id=int(github_run_id),
                workflow_name=run_data.get("name") or "Workflow",
                run_number=int(run_data.get("run_number") or 1),
                run_attempt=int(run_data.get("run_attempt") or 1),
                event=run_data.get("event") or "push",
                status=incoming_status,
                conclusion=incoming_conclusion,
                head_branch=run_data.get("head_branch"),
                head_sha=run_data.get("head_sha"),
                commit_message=(head_commit.get("message") or "").splitlines()[0][:512]
                if head_commit.get("message")
                else None,
                actor_login=actor.get("login"),
                html_url=run_data.get("html_url") or "",
                started_at=_parse_dt(
                    run_data.get("run_started_at") or run_data.get("created_at")
                ),
                completed_at=_parse_dt(run_data.get("updated_at"))
                if incoming_status == "completed"
                else None,
            )
            try:
                async with session.begin_nested():
                    session.add(new_run)
                    await session.flush()
                wf_run = new_run
            except IntegrityError:
                wf_run = (
                    await session.execute(
                        select(WorkflowRun).where(
                            WorkflowRun.workspace_id == repo.workspace_id,
                            WorkflowRun.github_run_id == int(github_run_id),
                        )
                    )
                ).scalar_one()

        if _should_advance_status(wf_run.status, incoming_status):
            wf_run.status = incoming_status
            if incoming_conclusion is not None:
                wf_run.conclusion = incoming_conclusion
        if run_data.get("event") and wf_run.event == "workflow_job":
            wf_run.event = run_data["event"]
        if run_data.get("run_number"):
            wf_run.run_number = max(wf_run.run_number, int(run_data["run_number"]))
        if head_commit.get("message") and not wf_run.commit_message:
            wf_run.commit_message = head_commit["message"].splitlines()[0][:512]
        if actor.get("login") and not wf_run.actor_login:
            wf_run.actor_login = actor["login"]
        if run_data.get("html_url"):
            wf_run.html_url = run_data["html_url"]
        wf_run.run_attempt = max(
            wf_run.run_attempt, int(run_data.get("run_attempt") or 1)
        )
        if incoming_status == "completed" and wf_run.completed_at is None:
            wf_run.completed_at = _parse_dt(run_data.get("updated_at"))

        last_run_id = str(wf_run.id)
        if wf_run.status == "completed" and wf_run.conclusion in (
            "failure",
            "timed_out",
        ):
            failed_run_ids.append(str(wf_run.id))

    return {
        "status": "processed",
        "workflow_run_id": last_run_id,
        "conclusion": incoming_conclusion,
        "failed_run_ids": failed_run_ids,
    }


async def handle_workflow_job_event(
    session: AsyncSession, payload: dict[str, Any]
) -> dict[str, Any]:
    """Process GitHub `workflow_job` webhook events across all monitoring workspaces."""
    repo_data = payload.get("repository") or {}
    job_data = payload.get("workflow_job") or {}
    github_repo_id = repo_data.get("id")
    github_run_id = job_data.get("run_id")
    github_job_id = job_data.get("id")

    if not github_repo_id or not github_run_id or not github_job_id:
        return {"status": "ignored", "reason": "missing_ids"}

    repos = await _find_monitored_repos(session, int(github_repo_id))
    if not repos:
        return {"status": "ignored", "reason": "repo_not_monitored"}

    incoming_status = job_data.get("status") or "queued"
    incoming_conclusion = job_data.get("conclusion")
    steps = job_data.get("steps") or []
    failed_steps = [
        {
            "number": s.get("number"),
            "name": s.get("name"),
            "conclusion": s.get("conclusion"),
        }
        for s in steps
        if s.get("conclusion") in ("failure", "timed_out", "cancelled")
    ]

    for repo in repos:
        run_result = await session.execute(
            select(WorkflowRun).where(
                WorkflowRun.workspace_id == repo.workspace_id,
                WorkflowRun.github_run_id == int(github_run_id),
            )
        )
        wf_run = run_result.scalar_one_or_none()
        if wf_run is None:
            new_run = WorkflowRun(
                workspace_id=repo.workspace_id,
                repository_id=repo.id,
                github_run_id=int(github_run_id),
                workflow_name=job_data.get("workflow_name") or "Workflow",
                run_number=1,
                run_attempt=int(job_data.get("run_attempt") or 1),
                event="workflow_job",
                status="in_progress",
                head_branch=job_data.get("head_branch"),
                head_sha=job_data.get("head_sha"),
                html_url=job_data.get("html_url") or "",
                started_at=_parse_dt(job_data.get("started_at")),
            )
            try:
                async with session.begin_nested():
                    session.add(new_run)
                    await session.flush()
                wf_run = new_run
            except IntegrityError:
                wf_run = (
                    await session.execute(
                        select(WorkflowRun).where(
                            WorkflowRun.workspace_id == repo.workspace_id,
                            WorkflowRun.github_run_id == int(github_run_id),
                        )
                    )
                ).scalar_one()

        job_result = await session.execute(
            select(WorkflowJob).where(
                WorkflowJob.workflow_run_id == wf_run.id,
                WorkflowJob.github_job_id == int(github_job_id),
            )
        )
        wf_job = job_result.scalar_one_or_none()

        if wf_job is None:
            new_job = WorkflowJob(
                workflow_run_id=wf_run.id,
                github_job_id=int(github_job_id),
                name=job_data.get("name") or "job",
                status=incoming_status,
                conclusion=incoming_conclusion,
                failed_steps=failed_steps or None,
                html_url=job_data.get("html_url") or "",
                started_at=_parse_dt(job_data.get("started_at")),
                completed_at=_parse_dt(job_data.get("completed_at")),
            )
            try:
                async with session.begin_nested():
                    session.add(new_job)
                    await session.flush()
                wf_job = new_job
            except IntegrityError:
                wf_job = (
                    await session.execute(
                        select(WorkflowJob).where(
                            WorkflowJob.workflow_run_id == wf_run.id,
                            WorkflowJob.github_job_id == int(github_job_id),
                        )
                    )
                ).scalar_one()

        if _should_advance_status(wf_job.status, incoming_status):
            wf_job.status = incoming_status
            if incoming_conclusion is not None:
                wf_job.conclusion = incoming_conclusion
        if failed_steps:
            wf_job.failed_steps = failed_steps
        if job_data.get("completed_at"):
            wf_job.completed_at = _parse_dt(job_data.get("completed_at"))

    return {"status": "processed", "github_job_id": int(github_job_id)}


async def handle_installation_repositories_event(
    session: AsyncSession, payload: dict[str, Any]
) -> dict[str, Any]:
    """Keep all linked workspaces' repositories synced when repos are added/removed."""
    inst_data = payload.get("installation") or {}
    gh_inst_id = inst_data.get("id")
    if not gh_inst_id:
        return {"status": "ignored", "reason": "missing_installation_id"}

    result = await session.execute(
        select(GitHubInstallation).where(
            GitHubInstallation.installation_id == int(gh_inst_id)
        )
    )
    installations = list(result.scalars().all())
    if not installations:
        return {"status": "ignored", "reason": "installation_not_linked"}

    for installation in installations:
        for added in payload.get("repositories_added") or []:
            gh_repo_id = int(added["id"])
            existing = await session.execute(
                select(Repository).where(
                    Repository.workspace_id == installation.workspace_id,
                    Repository.github_repo_id == gh_repo_id,
                )
            )
            if existing.scalar_one_or_none() is None:
                full_name = added["full_name"]
                owner = full_name.split("/")[0]
                session.add(
                    Repository(
                        workspace_id=installation.workspace_id,
                        installation_id=installation.id,
                        github_repo_id=gh_repo_id,
                        owner=owner,
                        name=added["name"],
                        full_name=full_name,
                        is_private=bool(added.get("private", False)),
                        monitoring_enabled=False,
                    )
                )

        for removed in payload.get("repositories_removed") or []:
            gh_repo_id = int(removed["id"])
            existing = await session.execute(
                select(Repository).where(
                    Repository.workspace_id == installation.workspace_id,
                    Repository.github_repo_id == gh_repo_id,
                )
            )
            repo = existing.scalar_one_or_none()
            if repo is not None:
                await session.delete(repo)

    return {"status": "processed", "event": "installation_repositories"}
