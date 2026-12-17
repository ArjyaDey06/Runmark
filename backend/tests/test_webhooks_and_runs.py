"""Milestone 4 tests: GitHub webhook signature, idempotency, out-of-order events, and runs API."""

from collections.abc import AsyncGenerator
import hashlib
import hmac
import json
import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.deps import get_firebase_identity
from app.core.firebase import FirebaseIdentity
from app.db.models import GitHubInstallation, Repository
from app.db.session import get_db_session
from app.main import create_app


def _sign(body: bytes, secret: str) -> str:
    return "sha256=" + hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()


async def _setup_workspace_with_repo(
    db_session: AsyncSession, monitoring_enabled: bool = True
) -> tuple[object, str, int]:
    app = create_app()

    async def _override_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    identity = FirebaseIdentity(
        uid="fb-wh-user", email="wh@example.com", email_verified=True, name="WH User"
    )
    app.dependency_overrides[get_db_session] = _override_db
    app.dependency_overrides[get_firebase_identity] = lambda: identity

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        session_data = (await ac.post("/api/v1/auth/session")).json()
    ws_id = session_data["workspaces"][0]["id"]

    inst = GitHubInstallation(
        workspace_id=__import__("uuid").UUID(ws_id),
        installation_id=777001,
        account_login="ArjyaDey06",
        account_type="User",
    )
    db_session.add(inst)
    await db_session.flush()

    gh_repo_id = 555001
    repo = Repository(
        workspace_id=__import__("uuid").UUID(ws_id),
        installation_id=inst.id,
        github_repo_id=gh_repo_id,
        owner="ArjyaDey06",
        name="ci-fail-demo",
        full_name="ArjyaDey06/ci-fail-demo",
        default_branch="main",
        is_private=False,
        monitoring_enabled=monitoring_enabled,
    )
    db_session.add(repo)
    await db_session.commit()
    return app, ws_id, gh_repo_id


async def test_webhook_rejects_invalid_signature(
    db_session: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(get_settings(), "github_webhook_secret", "super-secret")
    app, _, _ = await _setup_workspace_with_repo(db_session)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        resp = await ac.post(
            "/api/v1/webhooks/github",
            content=b'{"zen":"keep it logically awesome"}',
            headers={
                "X-GitHub-Event": "ping",
                "X-GitHub-Delivery": "deliv-1",
                "X-Hub-Signature-256": "sha256=bad",
            },
        )
        assert resp.status_code == 401


async def test_webhook_idempotency_and_run_job_ingestion(
    db_session: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    secret = "test-webhook-secret"
    monkeypatch.setattr(get_settings(), "github_webhook_secret", secret)
    app, ws_id, gh_repo_id = await _setup_workspace_with_repo(db_session, monitoring_enabled=True)

    run_payload = json.dumps(
        {
            "action": "completed",
            "repository": {"id": gh_repo_id, "full_name": "ArjyaDey06/ci-fail-demo"},
            "workflow_run": {
                "id": 888001,
                "name": "CI",
                "run_number": 42,
                "run_attempt": 1,
                "event": "push",
                "status": "completed",
                "conclusion": "failure",
                "head_branch": "main",
                "head_sha": "abc123def",
                "head_commit": {"message": "Break auth test intentionally"},
                "actor": {"login": "ArjyaDey06"},
                "html_url": "https://github.com/ArjyaDey06/ci-fail-demo/actions/runs/888001",
                "run_started_at": "2026-12-17T12:00:00Z",
                "updated_at": "2026-12-17T12:01:00Z",
            },
        }
    ).encode("utf-8")

    job_payload = json.dumps(
        {
            "action": "completed",
            "repository": {"id": gh_repo_id},
            "workflow_job": {
                "id": 999001,
                "run_id": 888001,
                "run_attempt": 1,
                "name": "pytest",
                "status": "completed",
                "conclusion": "failure",
                "html_url": "https://github.com/ArjyaDey06/ci-fail-demo/actions/runs/888001/job/999001",
                "steps": [
                    {"number": 1, "name": "Checkout", "conclusion": "success"},
                    {"number": 2, "name": "Run pytest", "conclusion": "failure"},
                ],
            },
        }
    ).encode("utf-8")

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        # 1. First delivery succeeds
        r1 = await ac.post(
            "/api/v1/webhooks/github",
            content=run_payload,
            headers={
                "X-GitHub-Event": "workflow_run",
                "X-GitHub-Delivery": "deliv-run-1",
                "X-Hub-Signature-256": _sign(run_payload, secret),
            },
        )
        assert r1.status_code == 200
        assert r1.json()["status"] == "processed"

        # 2. Duplicate delivery ID returns duplicate
        r_dup = await ac.post(
            "/api/v1/webhooks/github",
            content=run_payload,
            headers={
                "X-GitHub-Event": "workflow_run",
                "X-GitHub-Delivery": "deliv-run-1",
                "X-Hub-Signature-256": _sign(run_payload, secret),
            },
        )
        assert r_dup.status_code == 200
        assert r_dup.json()["status"] == "duplicate"

        # 3. Job event attaches failed steps
        r_job = await ac.post(
            "/api/v1/webhooks/github",
            content=job_payload,
            headers={
                "X-GitHub-Event": "workflow_job",
                "X-GitHub-Delivery": "deliv-job-1",
                "X-Hub-Signature-256": _sign(job_payload, secret),
            },
        )
        assert r_job.status_code == 200

        # 4. Out-of-order in_progress event must NOT overwrite completed run
        stale_payload = json.dumps(
            {
                "action": "in_progress",
                "repository": {"id": gh_repo_id},
                "workflow_run": {
                    "id": 888001,
                    "name": "CI",
                    "status": "in_progress",
                    "conclusion": None,
                    "html_url": "https://github.com/ArjyaDey06/ci-fail-demo/actions/runs/888001",
                },
            }
        ).encode("utf-8")
        await ac.post(
            "/api/v1/webhooks/github",
            content=stale_payload,
            headers={
                "X-GitHub-Event": "workflow_run",
                "X-GitHub-Delivery": "deliv-run-stale",
                "X-Hub-Signature-256": _sign(stale_payload, secret),
            },
        )

        # 5. Query runs API
        runs_resp = await ac.get(f"/api/v1/workspaces/{ws_id}/runs")
        assert runs_resp.status_code == 200
        runs = runs_resp.json()
        assert len(runs) == 1
        assert runs[0]["status"] == "completed"
        assert runs[0]["conclusion"] == "failure"

        detail_resp = await ac.get(
            f"/api/v1/workspaces/{ws_id}/runs/{runs[0]['id']}"
        )
        assert detail_resp.status_code == 200
        detail = detail_resp.json()
        assert len(detail["jobs"]) == 1
        assert detail["jobs"][0]["failed_steps"][0]["name"] == "Run pytest"

        # 6. Query workspace stats endpoint
        stats_resp = await ac.get(f"/api/v1/workspaces/{ws_id}/runs/stats")
        assert stats_resp.status_code == 200
        stats = stats_resp.json()
        assert stats["total_runs"] == 1
        assert stats["failed_runs"] == 1
        assert len(stats["daily_runs"]) == 14
