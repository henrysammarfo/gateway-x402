"""
Venice AI client — OpenAI-compatible.

Reads VENICE_API_KEY (+ optional VENICE_BASE_URL / VENICE_MODEL) from env.
Never hardcode secrets.
"""
from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv
from openai import OpenAI

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env")

VENICE_BASE_URL = os.getenv("VENICE_BASE_URL", "https://api.venice.ai/api/v1")
VENICE_MODEL = os.getenv("VENICE_MODEL", "zai-org-glm-5-2")


def get_venice_client() -> OpenAI:
    key = os.getenv("VENICE_API_KEY")
    if not key:
        raise RuntimeError("VENICE_API_KEY missing — set it in .env (gitignored)")
    return OpenAI(api_key=key, base_url=VENICE_BASE_URL)


def chat_completion(
    prompt: str,
    *,
    model: str | None = None,
    system: str = "You are a concise assistant for GATEWAY (Algorand x402 discovery).",
) -> str:
    client = get_venice_client()
    resp = client.chat.completions.create(
        model=model or VENICE_MODEL,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": prompt},
        ],
        max_tokens=256,
    )
    return (resp.choices[0].message.content or "").strip()
