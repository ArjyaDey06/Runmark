"""GitHub App installation and monitored repository ORM models."""

import uuid
from sqlalchemy import BigInteger, Boolean, ForeignKey, String, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class GitHubInstallation(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Links a GitHub App installation to a Runmark workspace."""

    __tablename__ = "github_installations"
    __table_args__ = (
        UniqueConstraint(
            "workspace_id",
            "installation_id",
            name="uq_github_installations_workspace_inst",
        ),
    )

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    installation_id: Mapped[int] = mapped_column(
        BigInteger, index=True, nullable=False
    )
    account_login: Mapped[str] = mapped_column(String(255), nullable=False)
    account_type: Mapped[str] = mapped_column(String(64), nullable=False, default="User")
    installed_by_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    repositories = relationship(
        "Repository",
        back_populates="installation",
        cascade="all, delete-orphan",
    )


class Repository(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A GitHub repository accessible through a workspace's GitHub App installation."""

    __tablename__ = "repositories"
    __table_args__ = (
        UniqueConstraint("workspace_id", "github_repo_id", name="uq_repositories_workspace_repo"),
    )

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    installation_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("github_installations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    github_repo_id: Mapped[int] = mapped_column(BigInteger, nullable=False, index=True)
    owner: Mapped[str] = mapped_column(String(255), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(512), nullable=False, index=True)
    default_branch: Mapped[str] = mapped_column(String(255), nullable=False, default="main")
    is_private: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    monitoring_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    installation = relationship("GitHubInstallation", back_populates="repositories")
