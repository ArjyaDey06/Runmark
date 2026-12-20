"""ARQ worker configuration."""

from arq.connections import RedisSettings

from app.core.config import get_settings
from app.workers.tasks import investigate_deployment, investigate_workflow_run


class WorkerSettings:
    functions = [investigate_workflow_run, investigate_deployment]
    redis_settings = RedisSettings.from_dsn(get_settings().redis_url)
    max_jobs = 10
    job_timeout = 120
