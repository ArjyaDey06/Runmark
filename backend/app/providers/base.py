"""Base interfaces and normalized dataclasses for deployment provider adapters."""

from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True, slots=True)
class ProviderAccountInfo:
    external_account_id: str
    display_name: str


@dataclass(frozen=True, slots=True)
class ProviderServiceData:
    external_service_id: str
    name: str
    framework: str | None = None
    production_url: str | None = None
    repo_full_name: str | None = None


@dataclass(frozen=True, slots=True)
class ProviderDeploymentData:
    external_deployment_id: str
    status: str  # building | ready | failed | canceled
    environment: str = "production"
    branch: str | None = None
    commit_sha: str | None = None
    commit_message: str | None = None
    actor_login: str | None = None
    deploy_url: str | None = None
    inspector_url: str | None = None
    started_at: datetime | None = None
    completed_at: datetime | None = None


class ProviderAdapter(ABC):
    """Contract implemented by each hosting provider (Vercel, Railway, Render, etc.)."""

    provider_id: str
    display_name: str

    @abstractmethod
    async def verify_token(self, api_token: str) -> ProviderAccountInfo:
        """Validate the provider API token and return account metadata."""

    @abstractmethod
    async def list_services(
        self, api_token: str, external_account_id: str | None = None
    ) -> list[ProviderServiceData]:
        """Return projects/services accessible with this token."""

    @abstractmethod
    async def list_deployments(
        self,
        api_token: str,
        external_service_id: str,
        limit: int = 10,
    ) -> list[ProviderDeploymentData]:
        """Return recent deployments for a service."""

    @abstractmethod
    async def get_deployment_logs(
        self,
        api_token: str,
        external_deployment_id: str,
        max_lines: int = 120,
    ) -> str:
        """Fetch, ANSI-strip, and number build/runtime log lines for a deployment."""
