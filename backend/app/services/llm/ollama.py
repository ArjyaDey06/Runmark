"""Local Ollama JSON chat adapter via direct httpx."""

import json
import httpx
from app.schemas.investigation import Verdict


class OllamaProvider:
    provider_name = "ollama"

    def __init__(
        self, base_url: str = "http://localhost:11434", model_name: str = "llama3.1:8b"
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.model_name = model_name

    async def generate_verdict(self, system_prompt: str, user_prompt: str) -> Verdict:
        async with httpx.AsyncClient(timeout=90.0) as client:
            resp = await client.post(
                f"{self.base_url}/api/chat",
                json={
                    "model": self.model_name,
                    "stream": False,
                    "format": "json",
                    "options": {"temperature": 0.1},
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                },
            )
            resp.raise_for_status()
            content = resp.json()["message"]["content"]
            return Verdict.model_validate(json.loads(content))
