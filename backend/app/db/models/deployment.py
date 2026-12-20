"""Phase 2 ORM models for hosting provider connections, monitored services, and deployments."""

from datetime import datetime
import uuid
from sqlalchemy import Boolean, DateTime, ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class ProviderConnection(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A workspace's connected deployment provider (e.g. Vercel, Railway, Render)."""

    __tablename__ = "provider_connections"

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    provider: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    display_name: Mapped[str] = mapped_column(String(120), nullable=False)
    api_token: Mapped[str] = mapped_column(Text, nullable=False)
    external_account_id: Mapped[str | None] = mapped_column(String(128), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    last_synced_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_by_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    services = relationship(
        "MonitoredService",
        back_populates="connection",
        cascade="all, delete-orphan",
    )


class MonitoredService(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A project or service synced from a connected deployment provider."""

    __tablename__ = "monitored_services"
    __table_args__ = (
        UniqueConstraint(
            "workspace_id",
            "provider",
            "external_service_id",
            name="uq_monitored_services_ws_prov_ext",
        ),
    )

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    connection_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("provider_connections.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    provider: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    external_service_id: Mapped[str] = mapped_column(
        String(128), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    framework: Mapped[str | None] = mapped_column(String(64), nullable=True)
    production_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    repo_full_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    monitoring_enabled: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True
    )

    connection = relationship("ProviderConnection", back_populates="services")
    deployments = relationship(
        "Deployment",
        back_populates="service",
        cascade="all, delete-orphan",
    )


class Deployment(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A deployment event recorded from a monitored hosting service."""

    __tablename__ = "deployments"
    __table_args__ = (
        UniqueConstraint(
            "service_id",
            "external_deployment_id",
            name="uq_deployments_service_ext",
        ),
    )

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    service_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("monitored_services.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    provider: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    external_deployment_id: Mapped[str] = mapped_column(
        String(128), nullable=False, index=True
    )
    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="building", index=True
    )  # building | ready | failed | canceled
    environment: Mapped[str] = mapped_column(
        String(64), nullable=False, default="production"
    )
    branch: Mapped[str | None] = mapped_column(String(255), nullable=True)
    commit_sha: Mapped[str | None] = mapped_column(String(64), nullable=True)
    commit_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    actor_login: Mapped[str | None] = mapped_column(String(255), nullable=True)
    deploy_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    inspector_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    started_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    service = relationship("MonitoredService", back_populates="deployments")
