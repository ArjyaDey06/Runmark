"""Milestone 5 tests: evidence-bound investigator, citation verifier, and incidents API."""

from collections.abc import AsyncGenerator
import uuid
import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_firebase_identity
from app.core.firebase import FirebaseIdentity
from app.db.models import GitHubInstallation, Repository, WorkflowRun
from app.db.session import get_db_session
from app.main import create_app
from app.schemas.investigation import Citation, Verdict
from app.services import github_app, github_rest
from app.services.investigator import investigate_logs, verify_verdict_citations


class _FakeLLM:
    provider_name = "groq"
    model_name = "llama-3.3-70b-versatile"

    def __init__(self, verdict: Verdict) -> None:
        self._verdict = verdict

    async def generate_verdict(self, system_prompt: str, user_prompt: str) -> Verdict:
        return self._verdict


def test_citation_verifier_rejects_hallucinated_excerpts() -> None:
    log = "L1: Running pytest\nL2: E   AssertionError: expected 200 got 500\nL3: exit code 1"
    hallucinated = Verdict(
        category="code_regression",
        summary="Database timeout",
        root_cause="Postgres connection refused.",
        citations=[
            Citation(
                source_type="log",
                reference="job:test L99",
                excerpt="FATAL: password authentication failed for user postgres",
            )
        ],
        confidence=0.92,
        next_action="Check DB password.",
    )
    final, pairs = verify_verdict_citations(hallucinated, log)
    assert final.category == "inconclusive"
    assert final.confidence <= 0.35
    assert pairs[0][1] is False


async def test_investigator_verifies_real_log_excerpt() -> None:
    log = "L1: Running pytest\nL2: E   AssertionError: expected 200 got 500\nL3: exit code 1"
    real = Verdict(
        category="code_regression",
        summary="Checkout test failed with HTTP 500.",
        root_cause="test_checkout asserted 200 but received 500.",
        citations=[
            Citation(
                source_type="log",
                reference="job:test L2",
                excerpt="E   AssertionError: expected 200 got 500",
            )
        ],
        confidence=0.95,
        next_action="Fix checkout handler returning 500.",
    )
    verdict, pairs, provider, model = await investigate_logs(
        repo_full_name="ArjyaDey06/ci-fail-demo",
        workflow_name="CI",
        run_number=1,
        branch="main",
        commit_message="Break checkout",
        log_bundle=log,
        provider=_FakeLLM(real),
    )
    assert verdict.category == "code_regression"
    assert pairs[0][1] is True
    assert provider == "groq"
    assert model == "llama-3.3-70b-versatile"


async def test_manual_investigate_and_incidents_endpoints(
    db_session: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    app = create_app()

    async def _override_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    identity = FirebaseIdentity(
        uid="fb-inc-user", email="inc@example.com", email_verified=True, name="Inc User"
    )
    app.dependency_overrides[get_db_session] = _override_db
    app.dependency_overrides[get_firebase_identity] = lambda: identity

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        ws_id = (await ac.post("/api/v1/auth/session")).json()["workspaces"][0]["id"]

        inst = GitHubInstallation(
            workspace_id=uuid.UUID(ws_id),
            installation_id=666001,
            account_login="ArjyaDey06",
            account_type="User",
        )
        db_session.add(inst)
        await db_session.flush()

        repo = Repository(
            workspace_id=uuid.UUID(ws_id),
            installation_id=inst.id,
            github_repo_id=666101,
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
            github_run_id=666201,
            workflow_name="CI",
            run_number=7,
            status="completed",
            conclusion="failure",
            head_branch="main",
            html_url="https://github.com/ArjyaDey06/ci-fail-demo/actions/runs/666201",
        )
        db_session.add(run)
        await db_session.commit()

        # Force inline fallback (Redis not needed) + mock GitHub logs & LLM
        async def _no_redis(_inc_id: str) -> bool:
            return False

        async def _fake_token(_inst_id: int) -> str:
            return "ghs_fake"

        async def _fake_jobs(_o: str, _r: str, _rid: int, token: str | None = None):
            return [{"id": 11, "name": "test", "conclusion": "failure"}]

        async def _fake_logs(
            _o: str, _r: str, _jid: int, token: str | None = None, max_lines: int = 120
        ) -> str:
            return "L1: AssertionError: Checkout API failed with HTTP 500"

        monkeypatch.setattr("app.api.v1.incidents.enqueue_workflow_investigation", _no_redis)
        monkeypatch.setattr(github_app, "get_installation_token", _fake_token)
        monkeypatch.setattr(github_rest, "get_failed_jobs", _fake_jobs)
        monkeypatch.setattr(github_rest, "get_job_logs", _fake_logs)
        monkeypatch.setattr(
            "app.services.investigator.get_llm_provider",
            lambda: _FakeLLM(
                Verdict(
                    category="code_regression",
                    summary="Checkout API returned HTTP 500.",
                    root_cause="AssertionError on checkout status code at L1.",
                    citations=[
                        Citation(
                            source_type="log",
                            reference="job:test L1",
                            excerpt="AssertionError: Checkout API failed with HTTP 500",
                        )
                    ],
                    confidence=0.93,
                    next_action="Inspect checkout endpoint for unhandled exception.",
                )
            ),
        )

        inv_resp = await ac.post(f"/api/v1/workspaces/{ws_id}/runs/{run.id}/investigate")
        assert inv_resp.status_code == 200
        inc = inv_resp.json()
        assert inc["status"] == "completed"
        assert inc["category"] == "code_regression"
        assert inc["citations"][0]["verified"] is True

        list_resp = await ac.get(f"/api/v1/workspaces/{ws_id}/incidents")
        assert list_resp.status_code == 200
        assert len(list_resp.json()) == 1
        assert list_resp.json()[0]["repository_full_name"] == "ArjyaDey06/ci-fail-demo"
