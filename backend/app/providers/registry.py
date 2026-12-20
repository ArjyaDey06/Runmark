"""Registry mapping provider IDs to their adapter implementations."""

from app.providers.base import ProviderAdapter
from app.providers.railway import RailwayAdapter
from app.providers.vercel import VercelAdapter

_ADAPTERS: dict[str, ProviderAdapter] = {
    "vercel": VercelAdapter(),
    "railway": RailwayAdapter(),
}


def get_provider_adapter(provider_id: str) -> ProviderAdapter:
    """Return the adapter for a supported provider ID."""
    adapter = _ADAPTERS.get(provider_id.lower().strip())
    if not adapter:
        supported = ", ".join(sorted(_ADAPTERS))
        raise ValueError(
            f"Unsupported provider '{provider_id}'. Supported: {supported}"
        )
    return adapter


def list_supported_providers() -> list[dict[str, str]]:
    """Return metadata for all registered deployment providers."""
    return [
        {"id": adapter.provider_id, "name": adapter.display_name}
        for adapter in _ADAPTERS.values()
    ]
