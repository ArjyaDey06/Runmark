"""GitHub App installation, repository sync, and monitoring toggle endpoints."""

import uuid
from fastapi import APIRouter, Depends, HTTPException, status
import httpx
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.deps import get_current_user, require_workspace_role
from app.db.models import (
    GitHubInstallation,
    Repository,
    User,
    WorkspaceMembership,
    WorkspaceRole,
)
from app.db.session import get_db_session
from app.schemas.github import (
    BulkMonitoringUpdate,
    GitHubInstallationCallbackRequest,
    GitHubInstallationOut,
    GitHubInstallUrlOut,
    RepositoryMonitoringUpdate,
    RepositoryOut,
    SyncReposResponse,
)
from app.services import github_app

router = APIRouter(tags=["github"])


@router.get("/github/my-installations", response_model=list[GitHubInstallationOut])
async def list_my_accessible_installations(
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> list[GitHubInstallationOut]:
    """List GitHub App installations already connected in any workspace the user owns/admins."""
    rows = await session.execute(
        select(GitHubInstallation)
        .join(
            WorkspaceMembership,
            WorkspaceMembership.workspace_id == GitHubInstallation.workspace_id,
        )
        .where(
            WorkspaceMembership.user_id == current_user.id,
            WorkspaceMembership.role.in_([WorkspaceRole.OWNER, WorkspaceRole.ADMIN]),
        )
        .order_by(GitHubInstallation.created_at.desc())
    )
    seen: set[int] = set()
    unique: list[GitHubInstallationOut] = []
    for inst in rows.scalars().all():
        if inst.installation_id not in seen:
            seen.add(inst.installation_id)
            unique.append(GitHubInstallationOut.model_validate(inst))
    return unique


async def _sync_installation_repos(
    session: AsyncSession,
    installation: GitHubInstallation,
) -> list[Repository]:
    """Fetch accessible repos from GitHub and sync them into the workspace."""
    remote_repos = await github_app.list_installation_repositories(
        installation.installation_id
    )
    existing_result = await session.execute(
        select(Repository).where(
            Repository.workspace_id == installation.workspace_id,
            Repository.installation_id == installation.id,
        )
    )
    existing_by_gh_id = {r.github_repo_id: r for r in existing_result.scalars().all()}
    seen_gh_ids: set[int] = set()

    for remote in remote_repos:
        seen_gh_ids.add(remote.github_repo_id)
        repo = existing_by_gh_id.get(remote.github_repo_id)
        if repo is None:
            repo = Repository(
                workspace_id=installation.workspace_id,
                installation_id=installation.id,
                github_repo_id=remote.github_repo_id,
                owner=remote.owner,
                name=remote.name,
                full_name=remote.full_name,
                default_branch=remote.default_branch,
                is_private=remote.is_private,
                monitoring_enabled=False,
            )
            session.add(repo)
        else:
            repo.owner = remote.owner
            repo.name = remote.name
            repo.full_name = remote.full_name
            repo.default_branch = remote.default_branch
            repo.is_private = remote.is_private

    # Remove repos that were revoked from the GitHub App installation
    for gh_id, stale_repo in existing_by_gh_id.items():
        if gh_id not in seen_gh_ids:
            await session.delete(stale_repo)

    await session.commit()

    refreshed = await session.execute(
        select(Repository)
        .where(Repository.workspace_id == installation.workspace_id)
        .order_by(Repository.monitoring_enabled.desc(), Repository.full_name.asc())
    )
    return list(refreshed.scalars().all())


@router.get(
    "/workspaces/{workspace_id}/github/install-url",
    response_model=GitHubInstallUrlOut,
)
async def get_github_install_url(
    workspace_id: uuid.UUID,
    _: WorkspaceMembership = Depends(
        require_workspace_role(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
    ),
) -> GitHubInstallUrlOut:
    settings = get_settings()
    if not settings.github_app_slug:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="GITHUB_APP_SLUG is not configured on the backend.",
        )
    url = (
        f"https://github.com/apps/{settings.github_app_slug}/installations/new"
        f"?state={workspace_id}"
    )
    return GitHubInstallUrlOut(install_url=url)


@router.get(
    "/workspaces/{workspace_id}/github/installations",
    response_model=list[GitHubInstallationOut],
)
async def list_installations(
    workspace_id: uuid.UUID,
    _: WorkspaceMembership = Depends(require_workspace_role()),
    session: AsyncSession = Depends(get_db_session),
) -> list[GitHubInstallationOut]:
    result = await session.execute(
        select(GitHubInstallation)
        .where(GitHubInstallation.workspace_id == workspace_id)
        .order_by(GitHubInstallation.created_at.desc())
    )
    return [GitHubInstallationOut.model_validate(i) for i in result.scalars().all()]


@router.post(
    "/workspaces/{workspace_id}/github/installations/callback",
    response_model=SyncReposResponse,
)
async def connect_github_installation(
    workspace_id: uuid.UUID,
    payload: GitHubInstallationCallbackRequest,
    actor: WorkspaceMembership = Depends(
        require_workspace_role(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
    ),
    session: AsyncSession = Depends(get_db_session),
) -> SyncReposResponse:
    existing_result = await session.execute(
        select(GitHubInstallation).where(
            GitHubInstallation.workspace_id == workspace_id,
            GitHubInstallation.installation_id == payload.installation_id,
        )
    )
    installation = existing_result.scalar_one_or_none()

    try:
        info = await github_app.get_installation_info(payload.installation_id)
    except github_app.GitHubAppConfigError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)
        ) from exc
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"GitHub API returned {exc.response.status_code} verifying installation.",
        ) from exc

    if installation is None:
        installation = GitHubInstallation(
            workspace_id=workspace_id,
            installation_id=info.installation_id,
            account_login=info.account_login,
            account_type=info.account_type,
            installed_by_id=actor.user_id,
        )
        session.add(installation)
        await session.flush()
    else:
        installation.account_login = info.account_login
        installation.account_type = info.account_type

    try:
        repos = await _sync_installation_repos(session, installation)
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"GitHub API returned {exc.response.status_code} listing repositories.",
        ) from exc

    await session.refresh(installation)
    return SyncReposResponse(
        installation=GitHubInstallationOut.model_validate(installation),
        synced_count=len(repos),
        repositories=[RepositoryOut.model_validate(r) for r in repos],
    )


@router.post(
    "/workspaces/{workspace_id}/github/installations/{installation_db_id}/sync",
    response_model=SyncReposResponse,
)
async def sync_installation(
    workspace_id: uuid.UUID,
    installation_db_id: uuid.UUID,
    _: WorkspaceMembership = Depends(
        require_workspace_role(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
    ),
    session: AsyncSession = Depends(get_db_session),
) -> SyncReposResponse:
    result = await session.execute(
        select(GitHubInstallation).where(
            GitHubInstallation.id == installation_db_id,
            GitHubInstallation.workspace_id == workspace_id,
        )
    )
    installation = result.scalar_one_or_none()
    if installation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="GitHub installation not found in this workspace.",
        )

    try:
        repos = await _sync_installation_repos(session, installation)
    except github_app.GitHubAppConfigError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)
        ) from exc
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"GitHub API returned {exc.response.status_code} syncing repositories.",
        ) from exc

    return SyncReposResponse(
        installation=GitHubInstallationOut.model_validate(installation),
        synced_count=len(repos),
        repositories=[RepositoryOut.model_validate(r) for r in repos],
    )


@router.get("/workspaces/{workspace_id}/repos", response_model=list[RepositoryOut])
async def list_repositories(
    workspace_id: uuid.UUID,
    _: WorkspaceMembership = Depends(require_workspace_role()),
    session: AsyncSession = Depends(get_db_session),
) -> list[RepositoryOut]:
    result = await session.execute(
        select(Repository)
        .where(Repository.workspace_id == workspace_id)
        .order_by(Repository.monitoring_enabled.desc(), Repository.full_name.asc())
    )
    return [RepositoryOut.model_validate(r) for r in result.scalars().all()]


@router.patch("/workspaces/{workspace_id}/repos/{repo_id}", response_model=RepositoryOut)
async def toggle_repository_monitoring(
    workspace_id: uuid.UUID,
    repo_id: uuid.UUID,
    payload: RepositoryMonitoringUpdate,
    _: WorkspaceMembership = Depends(
        require_workspace_role(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
    ),
    session: AsyncSession = Depends(get_db_session),
) -> RepositoryOut:
    result = await session.execute(
        select(Repository).where(
            Repository.id == repo_id,
            Repository.workspace_id == workspace_id,
        )
    )
    repo = result.scalar_one_or_none()
    if repo is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Repository not found."
        )

    repo.monitoring_enabled = payload.monitoring_enabled
    await session.commit()
    await session.refresh(repo)
    return RepositoryOut.model_validate(repo)


@router.delete(
    "/workspaces/{workspace_id}/repos/{repo_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_repository_from_workspace(
    workspace_id: uuid.UUID,
    repo_id: uuid.UUID,
    _: WorkspaceMembership = Depends(
        require_workspace_role(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
    ),
    session: AsyncSession = Depends(get_db_session),
) -> None:
    result = await session.execute(
        select(Repository).where(
            Repository.id == repo_id,
            Repository.workspace_id == workspace_id,
        )
    )
    repo = result.scalar_one_or_none()
    if repo is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Repository not found."
        )
    await session.delete(repo)
    await session.commit()


@router.post(
    "/workspaces/{workspace_id}/repos/bulk-monitoring",
    response_model=list[RepositoryOut],
)
async def bulk_toggle_monitoring(
    workspace_id: uuid.UUID,
    payload: BulkMonitoringUpdate,
    _: WorkspaceMembership = Depends(
        require_workspace_role(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
    ),
    session: AsyncSession = Depends(get_db_session),
) -> list[RepositoryOut]:
    await session.execute(
        update(Repository)
        .where(Repository.workspace_id == workspace_id)
        .values(monitoring_enabled=payload.monitoring_enabled)
    )
    await session.commit()

    result = await session.execute(
        select(Repository)
        .where(Repository.workspace_id == workspace_id)
        .order_by(Repository.monitoring_enabled.desc(), Repository.full_name.asc())
    )
    return [RepositoryOut.model_validate(r) for r in result.scalars().all()]
