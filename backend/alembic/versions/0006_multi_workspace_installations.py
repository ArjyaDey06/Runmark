"""Allow a GitHub App installation to be linked to multiple workspaces.

Revision ID: 0006_multi_workspace_installations
Revises: 0005_notifications
Create Date: 2026-12-18
"""

from typing import Sequence, Union
from alembic import op

revision: str = "0006_multi_ws_installations"
down_revision: Union[str, Sequence[str], None] = "0005_notifications"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_index(
        "ix_github_installations_installation_id", table_name="github_installations"
    )
    op.create_index(
        "ix_github_installations_installation_id",
        "github_installations",
        ["installation_id"],
        unique=False,
    )
    op.create_unique_constraint(
        "uq_github_installations_workspace_inst",
        "github_installations",
        ["workspace_id", "installation_id"],
    )

    op.drop_index("ix_workflow_runs_github_run_id", table_name="workflow_runs")
    op.create_index(
        "ix_workflow_runs_github_run_id",
        "workflow_runs",
        ["github_run_id"],
        unique=False,
    )
    op.create_unique_constraint(
        "uq_workflow_runs_workspace_run",
        "workflow_runs",
        ["workspace_id", "github_run_id"],
    )

    op.drop_index("ix_workflow_jobs_github_job_id", table_name="workflow_jobs")
    op.create_index(
        "ix_workflow_jobs_github_job_id",
        "workflow_jobs",
        ["github_job_id"],
        unique=False,
    )
    op.create_unique_constraint(
        "uq_workflow_jobs_run_job",
        "workflow_jobs",
        ["workflow_run_id", "github_job_id"],
    )


def downgrade() -> None:
    op.drop_constraint("uq_workflow_jobs_run_job", "workflow_jobs", type_="unique")
    op.drop_index("ix_workflow_jobs_github_job_id", table_name="workflow_jobs")
    op.create_index(
        "ix_workflow_jobs_github_job_id",
        "workflow_jobs",
        ["github_job_id"],
        unique=True,
    )

    op.drop_constraint("uq_workflow_runs_workspace_run", "workflow_runs", type_="unique")
    op.drop_index("ix_workflow_runs_github_run_id", table_name="workflow_runs")
    op.create_index(
        "ix_workflow_runs_github_run_id",
        "workflow_runs",
        ["github_run_id"],
        unique=True,
    )

    op.drop_constraint(
        "uq_github_installations_workspace_inst",
        "github_installations",
        type_="unique",
    )
    op.drop_index(
        "ix_github_installations_installation_id", table_name="github_installations"
    )
    op.create_index(
        "ix_github_installations_installation_id",
        "github_installations",
        ["installation_id"],
        unique=True,
    )
