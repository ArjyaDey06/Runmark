"""Notification destination and per-destination delivery deduplication ORM models."""

import uuid
from datetime import datetime
from sqlalchemy import Boolean, DateTime, ForeignKey, String, Text, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin, utc_now


class NotificationDestination(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Flexible per-workspace notification destination (email, discord, slack, etc.)."""

    __tablename__ = "notification_destinations"

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    channel_type: Mapped[str] = mapped_column(
        String(32), nullable=False
    )  # "email" | "discord_webhook" | "slack_webhook"
    target: Mapped[str] = mapped_column(String(1024), nullable=False)
    is_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    deliveries = relationship(
        "NotificationDelivery",
        back_populates="destination",
        cascade="all, delete-orphan",
    )


class NotificationDelivery(UUIDPrimaryKeyMixin, Base):
    """Tracks sent notifications per (incident, destination) to prevent duplicates."""

    __tablename__ = "notification_deliveries"
    __table_args__ = (
        UniqueConstraint(
            "incident_id",
            "destination_id",
            name="uq_notification_deliveries_incident_destination",
        ),
    )

    incident_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("incidents.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    destination_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("notification_destinations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="sent"
    )  # sent | failed
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    sent_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        server_default=func.now(),
        nullable=False,
    )

    destination = relationship("NotificationDestination", back_populates="deliveries")
