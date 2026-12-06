import json
import re
from typing import Any
from openai import BadRequestError, OpenAI

from app.core.config import settings


def is_llm_configured() -> bool:
    key = (settings.LLM_API_KEY or "").strip()
    return bool(key) and key not in ("sk-placeholder", "sk-your-key-here")


def _extract_json(raw_text: str) -> dict[str, Any]:
    cleaned = re.sub(r"<think>.*?</think>", "", raw_text, flags=re.DOTALL).strip()

    fenced = re.search(r"```(?:json)?\s*(\{.*\})\s*```", cleaned, re.DOTALL)
    if fenced:
        cleaned = fenced.group(1)
    else:
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start != -1 and end != -1 and end > start:
            cleaned = cleaned[start : end + 1]

    return json.loads(cleaned)


def call_llm_json(
    system_prompt: str,
    user_prompt: str,
    temperature: float = 0.2,
) -> dict[str, Any] | None:
    if not is_llm_configured():
        return None

    client = OpenAI(
        api_key=settings.LLM_API_KEY,
        base_url=settings.LLM_BASE_URL,
        timeout=60.0,
        max_retries=0,
        default_headers={
            "HTTP-Referer": "http://localhost:8000",
            "X-Title": "Sreda LMS Hackathon",
        },
    )

    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]

    try:
        try:
            response = client.chat.completions.create(
                model=settings.LLM_MODEL,
                temperature=temperature,
                response_format={"type": "json_object"},
                messages=messages,
            )
        except BadRequestError:
            response = client.chat.completions.create(
                model=settings.LLM_MODEL,
                temperature=temperature,
                messages=messages,
            )

        content = response.choices[0].message.content or ""
        result = _extract_json(content)
        return result if isinstance(result, dict) else None
    except Exception as exc:
        print(f"[AI Warning] LLM call failed: {type(exc).__name__}")
        return None