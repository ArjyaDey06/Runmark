"""Milestone 2 tests: Firebase auth session sync, personal workspaces, and RBAC."""

from collections.abc import AsyncGenerator
import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_firebase_identity
from app.core.firebase import FirebaseIdentity
from app.db.session import get_db_session
from app.main import create_app


def _make_client_for_identity(
    db_session: AsyncSession, identity: FirebaseIdentity | None
) -> AsyncClient:
    app = create_app()

    async def _override_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    app.dependency_overrides[get_db_session] = _override_db
    if identity is not None:
        app.dependency_overrides[get_firebase_identity] = lambda: identity

    return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")


async def test_unauthenticated_requests_return_401(client: AsyncClient) -> None:
    resp = await client.get("/api/v1/auth/me")
    assert resp.status_code == 401

    resp_ws = await client.get("/api/v1/workspaces")
    assert resp_ws.status_code == 401


async def test_auth_session_provisions_user_and_personal_workspace(
    db_session: AsyncSession,
) -> None:
    alice = FirebaseIdentity(
        uid="fb-alice",
        email="alice@example.com",
        email_verified=True,
        name="Alice Dev",
    )
    async with _make_client_for_identity(db_session, alice) as ac:
        resp1 = await ac.post("/api/v1/auth/session")
        assert resp1.status_code == 200
        data1 = resp1.json()
        assert data1["user"]["email"] == "alice@example.com"
        assert len(data1["workspaces"]) == 1
        assert data1["workspaces"][0]["is_personal"] is True
        assert data1["workspaces"][0]["role"] == "owner"

        # Calling /auth/session again must not duplicate the personal workspace
        resp2 = await ac.post("/api/v1/auth/session")
        assert resp2.status_code == 200
        assert len(resp2.json()["workspaces"]) == 1


async def test_team_workspace_invites_and_rbac(db_session: AsyncSession) -> None:
    alice = FirebaseIdentity(
        uid="fb-alice-2", email="alice2@example.com", email_verified=True, name="Alice"
    )
    bob = FirebaseIdentity(
        uid="fb-bob-2", email="bob2@example.com", email_verified=True, name="Bob"
    )

    # 1. Provision both users
    async with _make_client_for_identity(db_session, alice) as ac_alice:
        alice_session = (await ac_alice.post("/api/v1/auth/session")).json()
        personal_ws_id = alice_session["workspaces"][0]["id"]

        # Personal workspace cannot create invites
        bad_invite = await ac_alice.post(
            f"/api/v1/workspaces/{personal_ws_id}/invites",
            json={"role": "member"},
        )
        assert bad_invite.status_code == 400

        # Create a team workspace
        team_resp = await ac_alice.post(
            "/api/v1/workspaces", json={"name": "Platform Engineering"}
        )
        assert team_resp.status_code == 201
        team_ws = team_resp.json()
        assert team_ws["is_personal"] is False
        assert team_ws["role"] == "owner"

        # Create invite for Bob
        inv_resp = await ac_alice.post(
            f"/api/v1/workspaces/{team_ws['id']}/invites",
            json={"role": "member", "restricted_email": "bob2@example.com"},
        )
        assert inv_resp.status_code == 201
        invite_token = inv_resp.json()["invite_token"]

    # 2. Bob signs in and accepts the invite
    async with _make_client_for_identity(db_session, bob) as ac_bob:
        bob_session = (await ac_bob.post("/api/v1/auth/session")).json()
        bob_user_id = bob_session["user"]["id"]

        accept_resp = await ac_bob.post(
            "/api/v1/workspaces/invites/accept", json={"token": invite_token}
        )
        assert accept_resp.status_code == 200
        assert accept_resp.json()["id"] == team_ws["id"]
        assert accept_resp.json()["role"] == "member"

        # Member cannot create invites (403 Forbidden)
        forbidden_inv = await ac_bob.post(
            f"/api/v1/workspaces/{team_ws['id']}/invites",
            json={"role": "member"},
        )
        assert forbidden_inv.status_code == 403

    # 3. Alice (Owner) promotes Bob to Admin
    async with _make_client_for_identity(db_session, alice) as ac_alice:
        promote_resp = await ac_alice.patch(
            f"/api/v1/workspaces/{team_ws['id']}/members/{bob_user_id}",
            json={"role": "admin"},
        )
        assert promote_resp.status_code == 200
        assert promote_resp.json()["role"] == "admin"
