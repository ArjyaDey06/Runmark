"""Milestone 1 tests: health endpoints, core models, and preserved helpers."""

import pytest
from httpx import AsyncClient
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import User, Workspace, WorkspaceMembership, WorkspaceRole
from app.schemas.investigation import Citation, Verdict
from app.services.github_rest import extract_error_windows


async def test_health_endpoint(client: AsyncClient) -> None:
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


async def test_health_db_endpoint(client: AsyncClient) -> None:
    resp = await client.get("/health/db")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok", "database": "connected"}


async def test_user_and_workspace_membership_creation(db_session: AsyncSession) -> None:
    user = User(email="dev@example.com", firebase_uid="fb-uid-123", full_name="Dev User")
    db_session.add(user)
    await db_session.flush()

    workspace = Workspace(
        name="Personal",
        slug="personal-dev",
        is_personal=True,
        owner_id=user.id,
    )
    db_session.add(workspace)
    await db_session.flush()

    membership = WorkspaceMembership(
        workspace_id=workspace.id,
        user_id=user.id,
        role=WorkspaceRole.OWNER,
    )
    db_session.add(membership)
    await db_session.commit()

    assert membership.role == WorkspaceRole.OWNER
    assert workspace.is_personal is True


async def test_duplicate_membership_raises_integrity_error(db_session: AsyncSession) -> None:
    user = User(email="dup@example.com")
    db_session.add(user)
    await db_session.flush()

    workspace = Workspace(name="Team", slug="team-dup", owner_id=user.id)
    db_session.add(workspace)
    await db_session.flush()

    db_session.add(
        WorkspaceMembership(workspace_id=workspace.id, user_id=user.id, role=WorkspaceRole.OWNER)
    )
    await db_session.commit()

    db_session.add(
        WorkspaceMembership(workspace_id=workspace.id, user_id=user.id, role=WorkspaceRole.MEMBER)
    )
    with pytest.raises(IntegrityError):
        await db_session.commit()


def test_preserved_investigation_schema_and_log_extractor() -> None:
    log = "\n".join(f"line {i}" for i in range(1, 200))
    log = log.replace("line 50", "ERROR: AssertionError in test_auth")
    sliced = extract_error_windows(log, max_lines=50)
    assert "L50: ERROR: AssertionError in test_auth" in sliced

    verdict = Verdict(
        category="code_regression",
        summary="Auth test failed with AssertionError.",
        root_cause="AssertionError at L50.",
        citations=[
            Citation(
                source_type="log",
                reference="job:test L50",
                excerpt="ERROR: AssertionError in test_auth",
            )
        ],
        confidence=0.9,
        next_action="Fix test_auth.",
    )
    assert verdict.category == "code_regression"
