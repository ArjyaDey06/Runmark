"""ARQ Redis pool helper for enqueueing background investigations."""

import logging
from arq import create_pool
from arq.connections import RedisSettings

from app.core.config import get_settings

logger = logging.getLogger(__name__)


async def enqueue_deployment_investigation(incident_id: str) -> bool:
    """Enqueue `investigate_deployment` in Redis/ARQ without blocking the caller."""
    settings = get_settings()
    try:
        pool = await create_pool(RedisSettings.from_dsn(settings.redis_url))
        try:
            await pool.enqueue_job(
                "investigate_deployment",
                incident_id,
                _job_id=f"investigate-deploy:{incident_id}:{int(__import__('time').time())}",
            )
        finally:
            await pool.aclose()
        return True
    except Exception as exc:
        logger.warning(
            "Could not enqueue deployment investigation %s to Redis (%s): %s",
            incident_id,
            settings.redis_url,
            exc,
        )
        return False


async def enqueue_workflow_investigation(incident_id: str) -> bool:
    """Enqueue `investigate_workflow_run` in Redis/ARQ without blocking the caller."""
    settings = get_settings()
    try:
        pool = await create_pool(RedisSettings.from_dsn(settings.redis_url))
        try:
            await pool.enqueue_job(
                "investigate_workflow_run",
                incident_id,
                _job_id=f"investigate:{incident_id}:{int(__import__('time').time())}",
            )
        finally:
            await pool.aclose()
        return True
    except Exception as exc:
        logger.warning(
            "Could not enqueue investigation %s to Redis (%s): %s",
            incident_id,
            settings.redis_url,
            exc,
        )
        return False
