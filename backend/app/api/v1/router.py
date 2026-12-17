"""API v1 router aggregating all endpoint modules."""

from fastapi import APIRouter

from app.api.v1 import auth, workspaces

api_v1_router = APIRouter()
api_v1_router.include_router(auth.router)
api_v1_router.include_router(workspaces.router)
