"""Lightweight async GitHub REST API helpers and deterministic log-window extractor.

Preserved from the initial prototype for adaptation in Milestones 3 & 5
(GitHub App installation tokens will replace static GITHUB_TOKEN).
"""

import re
from typing import Any
import httpx

GITHUB_API = "https://api.github.com"

ERROR_KEYWORDS = re.compile(
    r"(error|fail|failed|exception|traceback|assert|panic|fatal|exit code [1-9]|npm ERR!|ENOENT|TypeError|SyntaxError)",
    re.IGNORECASE,
)

ANSI_ESCAPE_RE = re.compile(r"\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])")


def strip_ansi(text: str) -> str:
    """Remove ANSI color/control escape sequences from raw CI logs."""
    return ANSI_ESCAPE_RE.sub("", text)


def extract_error_windows(raw_log: str, max_lines: int = 120) -> str:
    """Trim large CI logs to numbered error windows + tail so LLM token usage stays bounded."""
    lines = strip_ansi(raw_log).splitlines()
    if not lines:
        return "(empty log)"

    # Number every line so the investigator can cite exact line numbers (e.g. L142)
    numbered = [f"L{idx + 1}: {line}" for idx, line in enumerate(lines)]
    if len(numbered) <= max_lines:
        return "\n".join(numbered)

    # Collect 4 lines before and 8 lines after any error keyword match
    selected_indices: set[int] = set()
    for i, line in enumerate(lines):
        if ERROR_KEYWORDS.search(line):
            for j in range(max(0, i - 4), min(len(lines), i + 9)):
                selected_indices.add(j)

    # Always include the last 30 lines of the job log
    for j in range(max(0, len(lines) - 30), len(lines)):
        selected_indices.add(j)

    sorted_idx = sorted(selected_indices)[:max_lines]
    out: list[str] = []
    prev = -1
    for idx in sorted_idx:
        if prev != -1 and idx > prev + 1:
            out.append(f"... ({idx - prev - 1} lines omitted) ...")
        out.append(numbered[idx])
        prev = idx
    return "\n".join(out)


def _headers(token: str | None = None) -> dict[str, str]:
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "Runmark-CI-Monitor",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


async def get_workflow_run(
    owner: str, repo: str, run_id: int, token: str | None = None
) -> dict[str, Any]:
    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.get(
            f"{GITHUB_API}/repos/{owner}/{repo}/actions/runs/{run_id}",
            headers=_headers(token),
        )
        resp.raise_for_status()
        return resp.json()


async def get_failed_jobs(
    owner: str, repo: str, run_id: int, token: str | None = None
) -> list[dict[str, Any]]:
    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.get(
            f"{GITHUB_API}/repos/{owner}/{repo}/actions/runs/{run_id}/jobs",
            headers=_headers(token),
        )
        resp.raise_for_status()
        jobs = resp.json().get("jobs", [])
        return [j for j in jobs if j.get("conclusion") in ("failure", "timed_out", "cancelled")]


async def get_job_logs(
    owner: str, repo: str, job_id: int, token: str | None = None, max_lines: int = 120
) -> str:
    async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
        resp = await client.get(
            f"{GITHUB_API}/repos/{owner}/{repo}/actions/jobs/{job_id}/logs",
            headers=_headers(token),
        )
        if resp.status_code == 403:
            return (
                "HTTP 403 fetching job logs. GitHub App installation token "
                "requires Actions:Read permission to download workflow logs."
            )
        if resp.status_code == 410:
            return (
                "HTTP 410 Gone: Job logs are no longer available "
                "(GitHub deletes workflow logs after the 90-day retention period)."
            )
        resp.raise_for_status()
        return extract_error_windows(resp.text, max_lines=max_lines)
