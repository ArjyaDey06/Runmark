"""Milestone 6 tests: flexible notification destinations and per-destination deduplication."""

from collections.abc import AsyncGenerator
import uuid
import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_firebase_identity
from app.core.firebase import FirebaseIdentity
from app.db.models import GitHubInstallation, Incident, Repository, WorkflowRun
from app.db.session import get_db_session
from app.main import create_app
from app.services import notifier


async def test_notification_destinations_and_per_destination_dedup(
    db_session: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    app = create_app()

    async def _override_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    identity = FirebaseIdentity(
        uid="fb-notif-user", email="notif@example.com", email_verified=True, name="Notif"
    )
    app.dependency_overrides[get_db_session] = _override_db
    app.dependency_overrides[get_firebase_identity] = lambda: identity

    sent_calls: list[tuple[str, str]] = []

    async def _fake_dispatch(dest, alert) -> None:
        sent_calls.append((dest.channel_type, dest.target))

    monkeypatch.setattr(notifier, "dispatch_to_destination", _fake_dispatch)

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        ws_id = (await ac.post("/api/v1/auth/session")).json()["workspaces"][0]["id"]

        # Create Email + Discord destinations
        r1 = await ac.post(
            f"/api/v1/workspaces/{ws_id}/notifications",
            json={
                "name": "Dev Email",
                "channel_type": "email",
                "target": "alerts@example.com",
            },
        )
        assert r1.status_code == 201
        email_dest = r1.json()

        r2 = await ac.post(
            f"/api/v1/workspaces/{ws_id}/notifications",
            json={
                "name": "Team Discord",
                "channel_type": "discord_webhook",
                "target": "https://discord.com/api/webhooks/123/abc",
            },
        )
        assert r2.status_code == 201

        # Create a completed incident
        inst = GitHubInstallation(
            workspace_id=uuid.UUID(ws_id),
            installation_id=444001,
            account_login="ArjyaDey06",
            account_type="User",
        )
        db_session.add(inst)
        await db_session.flush()

        repo = Repository(
            workspace_id=uuid.UUID(ws_id),
            installation_id=inst.id,
            github_repo_id=444101,
            owner="ArjyaDey06",
            name="ci-fail-demo",
            full_name="ArjyaDey06/ci-fail-demo",
            monitoring_enabled=True,
        )
        db_session.add(repo)
        await db_session.flush()

        run = WorkflowRun(
            workspace_id=uuid.UUID(ws_id),
            repository_id=repo.id,
            github_run_id=444201,
            workflow_name="CI",
            run_number=3,
            status="completed",
            conclusion="failure",
            html_url="https://github.com/ArjyaDey06/ci-fail-demo/actions/runs/444201",
        )
        db_session.add(run)
        await db_session.flush()

        inc = Incident(
            workspace_id=uuid.UUID(ws_id),
            source_type="github_workflow_run",
            source_id=run.id,
            status="completed",
            category="code_regression",
            summary="Checkout test failed",
            root_cause="HTTP 500",
            next_action="Fix handler",
            confidence=0.95,
        )
        db_session.add(inc)
        await db_session.commit()

        # First notify -> sends to both destinations
        count1 = await notifier.notify_incident(db_session, inc.id)
        assert count1 == 2
        assert len(sent_calls) == 2

        # Second notify (retry) -> deduped, 0 sent!
        count2 = await notifier.notify_incident(db_session, inc.id)
        assert count2 == 0
        assert len(sent_calls) == 2

        # Test endpoint works
        test_resp = await ac.post(
            f"/api/v1/workspaces/{ws_id}/notifications/{email_dest['id']}/test"
        )
        assert test_resp.status_code == 200
        assert len(sent_calls) == 3
