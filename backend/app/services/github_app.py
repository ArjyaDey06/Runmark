"""GitHub App authentication (RS256 JWT + installation access tokens) and repo sync."""

from dataclasses import dataclass
import time
from typing import Any
import httpx
import jwt

from app.core.config import get_settings

GITHUB_API = "https://api.github.com"


@dataclass(frozen=True, slots=True)
class GitHubInstallationInfo:
    installation_id: int
    account_login: str
    account_type: str


@dataclass(frozen=True, slots=True)
class GitHubRepoInfo:
    github_repo_id: int
    owner: str
    name: str
    full_name: str
    default_branch: str
    is_private: bool


class GitHubAppConfigError(RuntimeError):
    """Raised when GitHub App credentials are missing from configuration."""


def build_app_jwt() -> str:
    """Create a short-lived RS256 JWT signed with the GitHub App private key."""
    settings = get_settings()
    private_key = settings.resolved_github_private_key
    if not settings.github_app_id or not private_key:
        raise GitHubAppConfigError(
            "GITHUB_APP_ID and GITHUB_APP_PRIVATE_KEY_PATH (or GITHUB_APP_PRIVATE_KEY) must be configured."
        )

    now = int(time.time())
    payload = {
        "iat": now - 60,
        "exp": now + 540,  # 9 minutes (GitHub allows up to 10)
        "iss": str(settings.github_app_id),
    }
    return jwt.encode(payload, private_key, algorithm="RS256")


def _app_headers(app_jwt: str) -> dict[str, str]:
    return {
        "Accept": "application/vnd.github+json",
        "Authorization": f"Bearer {app_jwt}",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "Runmark-CI-Monitor",
    }


def _installation_headers(token: str) -> dict[str, str]:
    return {
        "Accept": "application/vnd.github+json",
        "Authorization": f"Bearer {token}",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "Runmark-CI-Monitor",
    }


async def get_installation_info(installation_id: int) -> GitHubInstallationInfo:
    """Fetch metadata about a GitHub App installation using the App JWT."""
    app_jwt = build_app_jwt()
    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.get(
            f"{GITHUB_API}/app/installations/{installation_id}",
            headers=_app_headers(app_jwt),
        )
        resp.raise_for_status()
        data: dict[str, Any] = resp.json()

    account = data.get("account") or {}
    return GitHubInstallationInfo(
        installation_id=installation_id,
        account_login=account.get("login", f"installation-{installation_id}"),
        account_type=account.get("type", "User"),
    )


async def get_installation_token(installation_id: int) -> str:
    """Exchange a GitHub App JWT for an installation-scoped access token."""
    app_jwt = build_app_jwt()
    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.post(
            f"{GITHUB_API}/app/installations/{installation_id}/access_tokens",
            headers=_app_headers(app_jwt),
        )
        resp.raise_for_status()
        return str(resp.json()["token"])


async def list_installation_repositories(installation_id: int) -> list[GitHubRepoInfo]:
    """List all repositories accessible to a GitHub App installation (paginated)."""
    token = await get_installation_token(installation_id)
    repos: list[GitHubRepoInfo] = []
    page = 1

    async with httpx.AsyncClient(timeout=25.0) as client:
        while True:
            resp = await client.get(
                f"{GITHUB_API}/installation/repositories",
                params={"per_page": 100, "page": page},
                headers=_installation_headers(token),
            )
            resp.raise_for_status()
            payload = resp.json()
            batch = payload.get("repositories", [])
            for r in batch:
                owner_login = (r.get("owner") or {}).get("login") or r["full_name"].split("/")[0]
                repos.append(
                    GitHubRepoInfo(
                        github_repo_id=int(r["id"]),
                        owner=owner_login,
                        name=r["name"],
                        full_name=r["full_name"],
                        default_branch=r.get("default_branch") or "main",
                        is_private=bool(r.get("private", False)),
                    )
                )
            if len(batch) < 100:
                break
            page += 1

    return repos
