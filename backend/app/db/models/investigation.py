"""Shared Incident and IncidentCitation ORM models (for GitHub workflows and future deployments)."""

import uuid
from sqlalchemy import Boolean, Float, ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class Incident(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Evidence-bound AI investigation record for a failed workflow run or deployment."""

    __tablename__ = "incidents"
    __table_args__ = (
        UniqueConstraint("source_type", "source_id", name="uq_incidents_source"),
    )

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    # Generic source reference so GitHub workflows & future deployment providers share investigations
    source_type: Mapped[str] = mapped_column(
        String(64), nullable=False, default="github_workflow_run", index=True
    )
    source_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), nullable=False, index=True
    )

    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="pending", index=True
    )  # pending | investigating | completed | failed
    category: Mapped[str | None] = mapped_column(String(64), nullable=True)
    summary: Mapped[str | None] = mapped_column(String(512), nullable=True)
    root_cause: Mapped[str | None] = mapped_column(Text, nullable=True)
    next_action: Mapped[str | None] = mapped_column(Text, nullable=True)
    confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    provider: Mapped[str | None] = mapped_column(String(32), nullable=True)
    model_name: Mapped[str | None] = mapped_column(String(128), nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)

    citations = relationship(
        "IncidentCitation",
        back_populates="incident",
        cascade="all, delete-orphan",
        order_by="IncidentCitation.created_at.asc()",
    )


class IncidentCitation(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Verbatim log/diff evidence supporting an Incident diagnosis."""

    __tablename__ = "incident_citations"

    incident_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("incidents.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    source_type: Mapped[str] = mapped_column(String(32), nullable=False, default="log")
    reference: Mapped[str] = mapped_column(String(255), nullable=False)
    excerpt: Mapped[str] = mapped_column(Text, nullable=False)
    verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    incident = relationship("Incident", back_populates="citations")
