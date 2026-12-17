"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import Annotated
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

ROOT_ENV_FILE = Path(__file__).resolve().parents[3] / ".env"


class Settings(BaseSettings):
    """Centralized backend settings."""

    model_config = SettingsConfigDict(
        env_file=(str(ROOT_ENV_FILE), ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Runmark API"
    app_env: str = "development"
    debug: bool = False
    api_v1_prefix: str = "/api/v1"
    cors_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["http://localhost:3000"]
    )

    # Database (Supabase PostgreSQL)
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/postgres"
    direct_database_url: str | None = None
    db_pool_size: int = 5
    db_max_overflow: int = 10

    # Redis (ARQ)
    redis_url: str = "redis://localhost:6379/0"

    # Firebase Auth
    firebase_project_id: str | None = None
    firebase_service_account_path: str | None = None

    # GitHub App
    github_app_id: str | None = None
    github_app_slug: str | None = None
    github_app_private_key: str | None = None
    github_app_private_key_path: str | None = None
    github_webhook_secret: str | None = None

    # AI Investigator (Groq default, Ollama optional)
    ai_provider: str = "groq"
    groq_api_key: str | None = None
    groq_model: str = "llama-3.1-8b-instant"
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.1:8b"

    # Notifications (Email via Resend, Discord/Slack Webhooks)
    resend_api_key: str | None = None
    email_from: str = "Runmark <notifications@yourdomain.com>"

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _parse_cors_origins(cls, value: str | list[str]) -> list[str]:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @field_validator("database_url", "direct_database_url", mode="before")
    @classmethod
    def _normalize_postgres_scheme(cls, value: str | None) -> str | None:
        if not value:
            return value
        if value.startswith("postgresql://"):
            return value.replace("postgresql://", "postgresql+asyncpg://", 1)
        if value.startswith("postgres://"):
            return value.replace("postgres://", "postgresql+asyncpg://", 1)
        return value

    @property
    def migration_database_url(self) -> str:
        """Prefer direct/session pooler URL for Alembic migrations when provided."""
        return self.direct_database_url or self.database_url

    @property
    def resolved_github_private_key(self) -> str | None:
        """Return PEM private key from inline env var or file path."""
        if self.github_app_private_key:
            val = self.github_app_private_key.strip()
            if val.endswith(".pem"):
                key_path = Path(val)
                if not key_path.is_absolute():
                    key_path = Path(__file__).resolve().parents[3] / key_path
                if key_path.exists():
                    return key_path.read_text(encoding="utf-8")
            return val.replace("\\n", "\n")
        if self.github_app_private_key_path:
            key_path = Path(self.github_app_private_key_path)
            if not key_path.is_absolute():
                key_path = Path(__file__).resolve().parents[3] / key_path
            if key_path.exists():
                return key_path.read_text(encoding="utf-8")
        return None


@lru_cache
def get_settings() -> Settings:
    """Return cached Settings instance."""
    return Settings()
