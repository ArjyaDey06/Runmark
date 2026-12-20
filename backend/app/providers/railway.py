"""Railway GraphQL API adapter implementing ProviderAdapter."""

from datetime import datetime
import re
import httpx

from app.providers.base import (
    ProviderAccountInfo,
    ProviderAdapter,
    ProviderDeploymentData,
    ProviderServiceData,
)

RAILWAY_GRAPHQL_URL = "https://backboard.railway.app/graphql/v2"
_ANSI_RE = re.compile(r"\x1B\[[0-?]*[ -/]*[@-~]")


def _parse_iso(val: str | None) -> datetime | None:
    if not val:
        return None
    try:
        return datetime.fromisoformat(val.replace("Z", "+00:00"))
    except ValueError:
        return None


def _map_railway_status(status: str | None) -> str:
    upper = (status or "").upper()
    if upper == "SUCCESS":
        return "ready"
    if upper in {"FAILED", "CRASHED"}:
        return "failed"
    if upper in {"CANCELLED", "CANCELED", "REMOVED", "SKIPPED"}:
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


class RailwayAdapter(ProviderAdapter):
    provider_id = "railway"
    display_name = "Railway"

    async def _graphql(
        self,
        api_token: str,
        query: str,
        variables: dict | None = None,
    ) -> dict:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(
                RAILWAY_GRAPHQL_URL,
                headers={
                    "Authorization": f"Bearer {api_token.strip()}",
                    "Content-Type": "application/json",
                },
                json={"query": query, "variables": variables or {}},
            )
            if resp.is_error:
                raise RuntimeError(
                    f"Railway API {resp.status_code}: {resp.text[:200]}"
                )
            body = resp.json()
            if body.get("errors"):
                msg = body["errors"][0].get("message", "Unknown Railway GraphQL error")
                raise RuntimeError(f"Railway GraphQL error: {msg}")
            return body.get("data") or {}

    async def verify_token(self, api_token: str) -> ProviderAccountInfo:
        data = await self._graphql(
            api_token,
            "query { me { id name email } }",
        )
        me = data.get("me") or {}
        uid = str(me.get("id") or "railway-user")
        label = me.get("name") or me.get("email") or "Railway"
        return ProviderAccountInfo(
            external_account_id=uid,
            display_name=f"Railway · {label}",
        )

    async def list_services(
        self, api_token: str, external_account_id: str | None = None
    ) -> list[ProviderServiceData]:
        data = await self._graphql(
            api_token,
            """
            query {
              projects(first: 25) {
                edges {
                  node {
                    id
                    name
                    services {
                      edges {
                        node {
                          id
                          name
                        }
                      }
                    }
                  }
                }
              }
            }
            """,
        )
        services: list[ProviderServiceData] = []
        for proj_edge in (data.get("projects") or {}).get("edges") or []:
            proj = proj_edge.get("node") or {}
            proj_name = proj.get("name") or "project"
            for svc_edge in (proj.get("services") or {}).get("edges") or []:
                svc = svc_edge.get("node") or {}
                svc_id = svc.get("id")
                if not svc_id:
                    continue
                svc_name = svc.get("name") or svc_id
                services.append(
                    ProviderServiceData(
                        external_service_id=str(svc_id),
                        name=f"{proj_name} / {svc_name}",
                        framework=None,
                        production_url=None,
                        repo_full_name=None,
                    )
                )
        return services

    async def list_deployments(
        self,
        api_token: str,
        external_service_id: str,
        limit: int = 10,
    ) -> list[ProviderDeploymentData]:
        data = await self._graphql(
            api_token,
            """
            query($serviceId: String!, $first: Int!) {
              deployments(input: { serviceId: $serviceId }, first: $first) {
                edges {
                  node {
                    id
                    status
                    staticUrl
                    createdAt
                    meta
                  }
                }
              }
            }
            """,
            {"serviceId": external_service_id, "first": limit},
        )
        deployments: list[ProviderDeploymentData] = []
        for edge in (data.get("deployments") or {}).get("edges") or []:
            node = edge.get("node") or {}
            dep_id = node.get("id")
            if not dep_id:
                continue
            meta = node.get("meta") or {}
            raw_url = node.get("staticUrl")
            deploy_url = (
                f"https://{raw_url}"
                if raw_url and not str(raw_url).startswith("http")
                else raw_url
            )
            deployments.append(
                ProviderDeploymentData(
                    external_deployment_id=str(dep_id),
                    status=_map_railway_status(node.get("status")),
                    environment="production",
                    branch=meta.get("branch"),
                    commit_sha=meta.get("commitHash"),
                    commit_message=meta.get("commitMessage"),
                    actor_login=meta.get("commitAuthor"),
                    deploy_url=deploy_url,
                    inspector_url=None,
                    started_at=_parse_iso(node.get("createdAt")),
                    completed_at=None,
                )
            )
        return deployments

    async def get_deployment_logs(
        self,
        api_token: str,
        external_deployment_id: str,
        max_lines: int = 120,
    ) -> str:
        lines: list[str] = []
        half = max(20, max_lines // 2)

        for field_name in ("buildLogs", "deploymentLogs"):
            try:
                data = await self._graphql(
                    api_token,
                    f"""
                    query($id: String!, $limit: Int!) {{
                      {field_name}(deploymentId: $id, limit: $limit) {{
                        message
                        severity
                      }}
                    }}
                    """,
                    {"id": external_deployment_id, "limit": half},
                )
                entries = data.get(field_name) or []
                if entries:
                    lines.append(f"=== {field_name} ===")
                    for entry in entries:
                        msg = (entry.get("message") or "").strip()
                        if msg:
                            lines.append(msg)
            except Exception:
                continue

        return _format_numbered_tail(lines, max_lines)
