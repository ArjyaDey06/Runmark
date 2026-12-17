"""Groq OpenAI-compatible JSON chat adapter via direct httpx."""

import json
import httpx
from app.schemas.investigation import Verdict


class GroqProvider:
    provider_name = "groq"

    def __init__(self, api_key: str, model_name: str = "llama-3.1-8b-instant") -> None:
        if not api_key:
            raise RuntimeError("GROQ_API_KEY is not configured.")
        self.api_key = api_key
        self.model_name = model_name

    async def _pick_available_model(self, client: httpx.AsyncClient) -> str | None:
        """Query Groq /models to find an active text chat model if the configured one is 404."""
        resp = await client.get(
            "https://api.groq.com/openai/v1/models",
            headers={"Authorization": f"Bearer {self.api_key}"},
        )
        if resp.is_error:
            return None
        ids = [
            m["id"]
            for m in resp.json().get("data", [])
            if "whisper" not in m["id"] and "guard" not in m["id"]
        ]
        for preferred in (
            "llama-3.1-8b-instant",
            "openai/gpt-oss-120b",
            "openai/gpt-oss-20b",
            "llama-3.3-70b-versatile",
        ):
            if preferred in ids:
                return preferred
        return ids[0] if ids else None

    async def generate_verdict(self, system_prompt: str, user_prompt: str) -> Verdict:
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        async with httpx.AsyncClient(timeout=45.0) as client:
            payload = {
                "model": self.model_name,
                "temperature": 0.1,
                "response_format": {"type": "json_object"},
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            }
            resp = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers=headers,
                json=payload,
            )
            if resp.status_code == 404:
                fallback = await self._pick_available_model(client)
                if fallback and fallback != self.model_name:
                    self.model_name = fallback
                    payload["model"] = fallback
                    resp = await client.post(
                        "https://api.groq.com/openai/v1/chat/completions",
                        headers=headers,
                        json=payload,
                    )
            if resp.is_error:
                raise RuntimeError(f"Groq API {resp.status_code}: {resp.text[:500]}")
            content = resp.json()["choices"][0]["message"]["content"]
            return Verdict.model_validate(json.loads(content))
