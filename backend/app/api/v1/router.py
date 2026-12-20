"""API v1 router aggregating all endpoint modules."""

from fastapi import APIRouter

from app.api.v1 import (
    auth,
    deployments,
    github,
    incidents,
    notifications,
    webhooks,
    workflows,
    workspaces,
)

api_v1_router = APIRouter()
api_v1_router.include_router(auth.router)
api_v1_router.include_router(workspaces.router)
api_v1_router.include_router(github.router)
api_v1_router.include_router(webhooks.router)
api_v1_router.include_router(workflows.router)
api_v1_router.include_router(incidents.router)
api_v1_router.include_router(notifications.router)
api_v1_router.include_router(deployments.router)
