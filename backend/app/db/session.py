"""Async SQLAlchemy engine and session management (Supabase Postgres compatible)."""

from collections.abc import AsyncGenerator
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from app.core.config import get_settings


def _build_engine_kwargs(database_url: str) -> dict:
    settings = get_settings()
    kwargs: dict = {
        "echo": settings.debug,
        "pool_pre_ping": True,
    }
    if database_url.startswith("postgresql+asyncpg://"):
        kwargs["pool_size"] = settings.db_pool_size
        kwargs["max_overflow"] = settings.db_max_overflow
        # Disable asyncpg prepared statement cache when using Supabase Transaction Pooler (port 6543)
        if ":6543/" in database_url:
            kwargs["connect_args"] = {"statement_cache_size": 0}
    return kwargs


settings = get_settings()
engine: AsyncEngine = create_async_engine(
    settings.database_url,
    **_build_engine_kwargs(settings.database_url),
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)


async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency yielding an async database session."""
    async with AsyncSessionLocal() as session:
        yield session
