"""Swappable LLM provider protocol and factory (Groq default, Ollama optional)."""

from typing import Protocol
from app.core.config import get_settings
from app.schemas.investigation import Verdict


class LLMProvider(Protocol):
    """Minimal interface implemented by Groq and Ollama adapters (no LangChain)."""

    provider_name: str
    model_name: str

    async def generate_verdict(self, system_prompt: str, user_prompt: str) -> Verdict:
        ...


def get_llm_provider() -> LLMProvider:
    """Return the configured LLM provider adapter."""
    settings = get_settings()
    provider = settings.ai_provider.strip().lower()
    if provider == "ollama":
        from app.services.llm.ollama import OllamaProvider

        return OllamaProvider(
            base_url=settings.ollama_base_url,
            model_name=settings.ollama_model,
        )

    from app.services.llm.groq import GroqProvider

    return GroqProvider(
        api_key=settings.groq_api_key or "",
        model_name=settings.groq_model,
    )
