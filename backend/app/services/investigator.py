"""Evidence-bound AI investigator and deterministic citation verifier."""

import re
from app.schemas.investigation import Citation, Verdict
from app.services.llm.base import LLMProvider, get_llm_provider

SYSTEM_PROMPT = """You are Runmark, an evidence-bound CI/CD failure investigator.
Analyze the workflow run metadata and numbered job log excerpts below.

STRICT RULES:
1. Only claim a root cause if it is directly supported by verbatim lines in the provided logs.
2. Every citation's `excerpt` MUST be an exact, verbatim substring copied from the provided log text (do not paraphrase or invent line text).
3. If the logs are empty, truncated, or lack clear error evidence, set `category` to "inconclusive" and `confidence` <= 0.35.
4. Return ONLY valid JSON matching this schema:
{
  "category": "code_regression" | "flaky_test" | "infra_flake" | "config_or_env" | "inconclusive",
  "summary": "One-sentence plain-English headline.",
  "root_cause": "Concise technical explanation referencing the exact evidence.",
  "citations": [
    {"source_type": "log", "reference": "job:<name> L<num>", "excerpt": "verbatim log line(s)"}
  ],
  "confidence": 0.0 to 1.0,
  "next_action": "Concrete next step for the developer."
}"""


def _normalize_ws(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def verify_verdict_citations(
    verdict: Verdict, corpus_text: str
) -> tuple[Verdict, list[tuple[Citation, bool]]]:
    """Deterministically verify that every cited excerpt exists in the fetched log corpus."""
    stripped_lines = [
        re.sub(r"^L\d+:\s*", "", line) for line in corpus_text.splitlines()
    ]
    norm_corpus = _normalize_ws("\n".join(stripped_lines))

    verified_pairs: list[tuple[Citation, bool]] = []
    verified_count = 0

    for citation in verdict.citations:
        excerpt_lines = [
            _normalize_ws(re.sub(r"^L\d+:\s*", "", ln))
            for ln in citation.excerpt.splitlines()
        ]
        non_empty = [ln for ln in excerpt_lines if len(ln) >= 6]
        is_verified = bool(non_empty) and all(ln in norm_corpus for ln in non_empty)
        verified_pairs.append((citation, is_verified))
        if is_verified:
            verified_count += 1

    # If the LLM made a non-inconclusive claim without any verified log evidence, downgrade honestly
    if verdict.category != "inconclusive" and verified_count == 0:
        downgraded = Verdict(
            category="inconclusive",
            summary="Insufficient verified log evidence to confirm root cause.",
            root_cause=(
                f"{verdict.root_cause} (Downgraded to inconclusive because none of the "
                "cited excerpts could be verified verbatim in the fetched job logs.)"
            ),
            citations=verdict.citations,
            confidence=min(verdict.confidence, 0.35),
            next_action="Inspect the raw GitHub Actions job logs directly and re-run investigation.",
        )
        return downgraded, verified_pairs

    return verdict, verified_pairs


async def investigate_logs(
    *,
    repo_full_name: str,
    workflow_name: str,
    run_number: int,
    branch: str | None,
    commit_message: str | None,
    log_bundle: str,
    provider: LLMProvider | None = None,
) -> tuple[Verdict, list[tuple[Citation, bool]], str, str]:
    """Run evidence-bound investigation and verify citations deterministically."""
    llm = provider or get_llm_provider()

    if not log_bundle.strip() or log_bundle.strip() == "(empty log)":
        verdict = Verdict(
            category="inconclusive",
            summary="No job log output was available to diagnose this failure.",
            root_cause="GitHub returned empty or unavailable logs for the failed jobs.",
            citations=[],
            confidence=0.1,
            next_action="Check the GitHub Actions run page directly to see if the job failed before emitting logs.",
        )
        return verdict, [], llm.provider_name, llm.model_name

    user_prompt = (
        f"Repository: {repo_full_name}\n"
        f"Workflow: {workflow_name} #{run_number}\n"
        f"Branch: {branch or 'unknown'}\n"
        f"Commit: {commit_message or 'n/a'}\n\n"
        f"=== NUMBERED FAILED JOB LOGS ===\n{log_bundle}"
    )

    raw_verdict = await llm.generate_verdict(SYSTEM_PROMPT, user_prompt)
    final_verdict, verified_pairs = verify_verdict_citations(raw_verdict, log_bundle)
    return final_verdict, verified_pairs, llm.provider_name, llm.model_name
