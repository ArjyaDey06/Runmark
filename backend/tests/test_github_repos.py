"""Milestone 3 tests: GitHub App installation linking, repo sync, and monitoring toggles."""

from collections.abc import AsyncGenerator
from unittest.mock import AsyncMock
import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_firebase_identity
from app.core.firebase import FirebaseIdentity
from app.db.session import get_db_session
from app.main import create_app
from app.services import github_app


def _make_client(db_session: AsyncSession, identity: FirebaseIdentity) -> AsyncClient:
    app = create_app()

    async def _override_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    app.dependency_overrides[get_db_session] = _override_db
    app.dependency_overrides[get_firebase_identity] = lambda: identity
    return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")


async def test_github_installation_sync_and_monitoring_toggles(
    db_session: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(
        github_app,
        "get_installation_info",
        AsyncMock(
            return_value=github_app.GitHubInstallationInfo(
                installation_id=999001,
                account_login="ArjyaDey06",
                account_type="User",
            )
        ),
    )
    monkeypatch.setattr(
        github_app,
        "list_installation_repositories",
        AsyncMock(
            return_value=[
                github_app.GitHubRepoInfo(
                    github_repo_id=101,
                    owner="ArjyaDey06",
                    name="ci-pass-demo",
                    full_name="ArjyaDey06/ci-pass-demo",
                    default_branch="main",
                    is_private=False,
                ),
                github_app.GitHubRepoInfo(
                    github_repo_id=102,
                    owner="ArjyaDey06",
                    name="ci-fail-demo",
                    full_name="ArjyaDey06/ci-fail-demo",
                    default_branch="main",
                    is_private=True,
                ),
            ]
        ),
    )

    alice = FirebaseIdentity(
        uid="fb-gh-alice", email="gh-alice@example.com", email_verified=True, name="Alice"
    )
    async with _make_client(db_session, alice) as ac:
        session_data = (await ac.post("/api/v1/auth/session")).json()
        ws_id = session_data["workspaces"][0]["id"]

        # Link installation & sync 2 repos
        cb_resp = await ac.post(
            f"/api/v1/workspaces/{ws_id}/github/installations/callback",
            json={"installation_id": 999001},
        )
        assert cb_resp.status_code == 200
        body = cb_resp.json()
        assert body["synced_count"] == 2
        assert body["installation"]["account_login"] == "ArjyaDey06"
        assert all(r["monitoring_enabled"] is False for r in body["repositories"])

        fail_repo = next(
            r for r in body["repositories"] if r["name"] == "ci-fail-demo"
        )

        # Enable monitoring for ci-fail-demo
        patch_resp = await ac.patch(
            f"/api/v1/workspaces/{ws_id}/repos/{fail_repo['id']}",
            json={"monitoring_enabled": True},
        )
        assert patch_resp.status_code == 200
        assert patch_resp.json()["monitoring_enabled"] is True

        # Re-sync must preserve monitoring_enabled=True
        sync_resp = await ac.post(
            f"/api/v1/workspaces/{ws_id}/github/installations/{body['installation']['id']}/sync"
        )
        assert sync_resp.status_code == 200
        synced_fail = next(
            r for r in sync_resp.json()["repositories"] if r["name"] == "ci-fail-demo"
        )
        assert synced_fail["monitoring_enabled"] is True

        # Bulk enable all
        bulk_resp = await ac.post(
            f"/api/v1/workspaces/{ws_id}/repos/bulk-monitoring",
            json={"monitoring_enabled": True},
        )
        assert bulk_resp.status_code == 200
        assert all(r["monitoring_enabled"] is True for r in bulk_resp.json())

    # Another workspace can also link the same GitHub App installation cleanly
    bob = FirebaseIdentity(
        uid="fb-gh-bob", email="gh-bob@example.com", email_verified=True, name="Bob"
    )
    async with _make_client(db_session, bob) as ac_bob:
        bob_ws_id = (await ac_bob.post("/api/v1/auth/session")).json()["workspaces"][0]["id"]
        shared = await ac_bob.post(
            f"/api/v1/workspaces/{bob_ws_id}/github/installations/callback",
            json={"installation_id": 999001},
        )
        assert shared.status_code == 200
        assert shared.json()["synced_count"] == 2

        # Delete one repo from Bob's workspace only
        bob_repo_id = shared.json()["repositories"][0]["id"]
        del_resp = await ac_bob.delete(
            f"/api/v1/workspaces/{bob_ws_id}/repos/{bob_repo_id}"
        )
        assert del_resp.status_code == 204
        bob_list = (await ac_bob.get(f"/api/v1/workspaces/{bob_ws_id}/repos")).json()
        assert len(bob_list) == 1
