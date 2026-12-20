"""Modular deployment provider adapters and registry."""

from app.providers.registry import get_provider_adapter, list_supported_providers

__all__ = ["get_provider_adapter", "list_supported_providers"]
