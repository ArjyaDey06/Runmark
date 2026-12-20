"""Unit tests for Phase 2 provider registry and adapter state/log mapping."""

import pytest

from app.providers import get_provider_adapter, list_supported_providers
from app.providers.railway import _map_railway_status
from app.providers.vercel import _format_numbered_tail, _map_vercel_state


def test_registry_supports_vercel_and_railway():
    supported = {p["id"] for p in list_supported_providers()}
    assert {"vercel", "railway"}.issubset(supported)
    assert get_provider_adapter("vercel").provider_id == "vercel"
    assert get_provider_adapter("railway").provider_id == "railway"


def test_registry_rejects_unknown_provider():
    with pytest.raises(ValueError, match="Unsupported provider"):
        get_provider_adapter("unknown-cloud")


def test_vercel_and_railway_state_mapping():
    assert _map_vercel_state("READY") == "ready"
    assert _map_vercel_state("ERROR") == "failed"
    assert _map_vercel_state("CANCELED") == "canceled"
    assert _map_vercel_state("BUILDING") == "building"

    assert _map_railway_status("SUCCESS") == "ready"
    assert _map_railway_status("CRASHED") == "failed"
    assert _map_railway_status("FAILED") == "failed"
    assert _map_railway_status("CANCELLED") == "canceled"
    assert _map_railway_status("DEPLOYING") == "building"


def test_log_tail_strips_ansi_and_numbers_lines():
    raw = [
        "\x1b[31mError: Duplicate function implementation\x1b[0m",
        "   ",
        "Command 'npm run build' exited with 1",
    ]
    out = _format_numbered_tail(raw, max_lines=50)
    assert "L1: Error: Duplicate function implementation" in out
    assert "L2: Command 'npm run build' exited with 1" in out
    assert "\x1b[" not in out
