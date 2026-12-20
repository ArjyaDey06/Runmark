"""Vercel REST API adapter implementing ProviderAdapter."""

from datetime import datetime, timezone
import json
import re
import httpx

from app.providers.base import (
    ProviderAccountInfo,
    ProviderAdapter,
    ProviderDeploymentData,
    ProviderServiceData,
)

VERCEL_API_BASE = "https://api.vercel.com"
_ANSI_RE = re.compile(r"\x1B\[[0-?]*[ -/]*[@-~]")


def _ts_ms_to_dt(ms: int | float | None) -> datetime | None:
    if not ms:
        return None
    return datetime.fromtimestamp(float(ms) / 1000.0, tz=timezone.utc)


def _map_vercel_state(state: str | None) -> str:
    upper = (state or "").upper()
    if upper == "READY":
        return "ready"
    if upper in {"ERROR", "FAILED"}:
        return "failed"
    if upper == "CANCELED":
        return "canceled"
    return "building"


def _format_numbered_tail(lines: list[str], max_lines: int) -> str:
    cleaned = [_ANSI_RE.sub("", line).rstrip() for line in lines if line.strip()]
    if not cleaned:
        return ""
    start_idx = max(0, len(cleaned) - max_lines)
    window = cleaned[start_idx:]
    return "\n".join(
        f"L{start_idx + i + 1}: {text}" for i, text in enumerate(window)
    )


class VercelAdapter(ProviderAdapter):
    provider_id = "vercel"
    display_name = "Vercel"

    def _headers(self, api_token: str) -> dict[str, str]:
        return {"Authorization": f"Bearer {api_token.strip()}"}

    async def verify_token(self, api_token: str) -> ProviderAccountInfo:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{VERCEL_API_BASE}/v2/user",
                headers=self._headers(api_token),
            )
            if resp.is_error:
                raise RuntimeError(
                    f"Vercel token verification failed ({resp.status_code}): {resp.text[:200]}"
                )
            user = resp.json().get("user", {})
            uid = str(user.get("id") or user.get("uid") or "vercel-user")
            name = user.get("username") or user.get("name") or user.get("email") or "Vercel"
            return ProviderAccountInfo(
                external_account_id=uid,
                display_name=f"Vercel · {name}",
            )

    async def list_services(
        self, api_token: str, external_account_id: str | None = None
    ) -> list[ProviderServiceData]:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.get(
                f"{VERCEL_API_BASE}/v9/projects",
                params={"limit": 50},
                headers=self._headers(api_token),
            )
            if resp.is_error:
                raise RuntimeError(
                    f"Vercel projects sync failed ({resp.status_code}): {resp.text[:200]}"
                )
            projects = resp.json().get("projects", [])

        services: list[ProviderServiceData] = []
        for proj in projects:
            link = proj.get("link") or {}
            repo_full = None
            if link.get("org") and link.get("repo"):
                repo_full = f"{link['org']}/{link['repo']}"
            elif link.get("repo"):
                repo_full = str(link["repo"])

            prod_url = None
            targets = proj.get("targets") or {}
            prod_target = targets.get("production") or {}
            if prod_target.get("url"):
                prod_url = f"https://{prod_target['url']}"

            services.append(
                ProviderServiceData(
                    external_service_id=str(proj["id"]),
                    name=str(proj.get("name") or proj["id"]),
                    framework=proj.get("framework"),
                    production_url=prod_url,
                    repo_full_name=repo_full,
                )
            )
        return services

    async def list_deployments(
        self,
        api_token: str,
        external_service_id: str,
        limit: int = 10,
    ) -> list[ProviderDeploymentData]:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.get(
                f"{VERCEL_API_BASE}/v6/deployments",
                params={"projectId": external_service_id, "limit": limit},
                headers=self._headers(api_token),
            )
            if resp.is_error:
                raise RuntimeError(
                    f"Vercel deployments fetch failed ({resp.status_code}): {resp.text[:200]}"
                )
            items = resp.json().get("deployments", [])

        deployments: list[ProviderDeploymentData] = []
        for item in items:
            meta = item.get("meta") or {}
            raw_url = item.get("url")
            deploy_url = f"https://{raw_url}" if raw_url else None
            deployments.append(
                ProviderDeploymentData(
                    external_deployment_id=str(item["uid"]),
                    status=_map_vercel_state(item.get("state") or item.get("readyState")),
                    environment=str(item.get("target") or "preview"),
                    branch=meta.get("githubCommitRef") or meta.get("gitlabCommitRef"),
                    commit_sha=meta.get("githubCommitSha") or meta.get("gitlabCommitSha"),
                    commit_message=meta.get("githubCommitMessage"),
                    actor_login=meta.get("githubCommitAuthorLogin"),
                    deploy_url=deploy_url,
                    inspector_url=item.get("inspectorUrl"),
                    started_at=_ts_ms_to_dt(item.get("buildingAt") or item.get("createdAt")),
                    completed_at=_ts_ms_to_dt(item.get("ready")),
                )
            )
        return deployments

    async def get_deployment_logs(
        self,
        api_token: str,
        external_deployment_id: str,
        max_lines: int = 120,
    ) -> str:
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.get(
                f"{VERCEL_API_BASE}/v3/deployments/{external_deployment_id}/events",
                params={"direction": "backward", "limit": max_lines},
                headers=self._headers(api_token),
            )
            if resp.is_error:
                raise RuntimeError(
                    f"Vercel log fetch failed ({resp.status_code}): {resp.text[:200]}"
                )

            lines: list[str] = []
            try:
                events = resp.json()
                if isinstance(events, list):
                    for ev in events:
                        text = (
                            ev.get("text")
                            or (ev.get("payload") or {}).get("text")
                            or ""
                        )
                        if text:
                            lines.extend(str(text).splitlines())
            except ValueError:
                for raw_line in resp.text.splitlines():
                    try:
                        ev = json.loads(raw_line)
                        text = ev.get("text") or (ev.get("payload") or {}).get("text") or ""
                        if text:
                            lines.extend(str(text).splitlines())
                    except ValueError:
                        if raw_line.strip():
                            lines.append(raw_line)

        return _format_numbered_tail(lines, max_lines)
