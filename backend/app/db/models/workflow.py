"""GitHub webhook delivery deduplication and workflow run/job ORM models."""

import uuid
from datetime import datetime
from sqlalchemy import (
    BigInteger,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin, utc_now


class WebhookDelivery(UUIDPrimaryKeyMixin, Base):
    """Stores processed GitHub webhook delivery IDs for strict idempotency."""

    __tablename__ = "webhook_deliveries"

    delivery_id: Mapped[str] = mapped_column(
        String(128), unique=True, index=True, nullable=False
    )
    event_type: Mapped[str] = mapped_column(String(64), nullable=False)
    action: Mapped[str | None] = mapped_column(String(64), nullable=True)
    received_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        server_default=func.now(),
        nullable=False,
    )


class WorkflowRun(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A GitHub Actions workflow execution for a monitored repository."""

    __tablename__ = "workflow_runs"
    __table_args__ = (
        UniqueConstraint(
            "workspace_id", "github_run_id", name="uq_workflow_runs_workspace_run"
        ),
    )

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    repository_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("repositories.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    github_run_id: Mapped[int] = mapped_column(
        BigInteger, index=True, nullable=False
    )
    workflow_name: Mapped[str] = mapped_column(String(255), nullable=False)
    run_number: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    run_attempt: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    event: Mapped[str] = mapped_column(String(64), nullable=False, default="push")
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="queued")
    conclusion: Mapped[str | None] = mapped_column(String(32), nullable=True)
    head_branch: Mapped[str | None] = mapped_column(String(255), nullable=True)
    head_sha: Mapped[str | None] = mapped_column(String(64), nullable=True)
    commit_message: Mapped[str | None] = mapped_column(String(512), nullable=True)
    actor_login: Mapped[str | None] = mapped_column(String(255), nullable=True)
    html_url: Mapped[str] = mapped_column(String(1024), nullable=False)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    repository = relationship("Repository")
    jobs = relationship(
        "WorkflowJob",
        back_populates="workflow_run",
        cascade="all, delete-orphan",
        order_by="WorkflowJob.created_at.asc()",
    )


class WorkflowJob(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Individual job within a GitHub Actions workflow run."""

    __tablename__ = "workflow_jobs"
    __table_args__ = (
        UniqueConstraint(
            "workflow_run_id", "github_job_id", name="uq_workflow_jobs_run_job"
        ),
    )

    workflow_run_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workflow_runs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    github_job_id: Mapped[int] = mapped_column(
        BigInteger, index=True, nullable=False
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="queued")
    conclusion: Mapped[str | None] = mapped_column(String(32), nullable=True)
    failed_steps: Mapped[list[dict] | None] = mapped_column(JSON, nullable=True)
    html_url: Mapped[str] = mapped_column(String(1024), nullable=False)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    workflow_run = relationship("WorkflowRun", back_populates="jobs")
