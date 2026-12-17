"""Add notification_destinations and notification_deliveries tables.

Revision ID: 0005_notifications
Revises: 0004_incidents_and_citations
Create Date: 2026-12-18
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0005_notifications"
down_revision: Union[str, Sequence[str], None] = "0004_incidents_and_citations"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "notification_destinations",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column(
            "workspace_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("workspaces.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("channel_type", sa.String(length=32), nullable=False),
        sa.Column("target", sa.String(length=1024), nullable=False),
        sa.Column(
            "is_enabled", sa.Boolean(), nullable=False, server_default=sa.text("true")
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )
    op.create_index(
        "ix_notification_destinations_workspace_id",
        "notification_destinations",
        ["workspace_id"],
    )

    op.create_table(
        "notification_deliveries",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column(
            "incident_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("incidents.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "destination_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("notification_destinations.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("status", sa.String(length=32), nullable=False, server_default="sent"),
        sa.Column("error_message", sa.Text(), nullable=True),
        sa.Column(
            "sent_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.UniqueConstraint(
            "incident_id",
            "destination_id",
            name="uq_notification_deliveries_incident_destination",
        ),
    )
    op.create_index(
        "ix_notification_deliveries_incident_id",
        "notification_deliveries",
        ["incident_id"],
    )
    op.create_index(
        "ix_notification_deliveries_destination_id",
        "notification_deliveries",
        ["destination_id"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_notification_deliveries_destination_id", table_name="notification_deliveries"
    )
    op.drop_index(
        "ix_notification_deliveries_incident_id", table_name="notification_deliveries"
    )
    op.drop_table("notification_deliveries")

    op.drop_index(
        "ix_notification_destinations_workspace_id",
        table_name="notification_destinations",
    )
    op.drop_table("notification_destinations")
