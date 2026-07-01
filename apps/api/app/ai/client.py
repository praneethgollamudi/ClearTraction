import json
import os


def call_openai_json(prompt: str) -> dict | None:
    """Call the OpenAI Responses API and parse a JSON object reply.

    Returns None if no API key is configured or the call/parse fails for any
    reason, so callers can fall back to deterministic heuristics/templates.
    """
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        return None

    try:
        from openai import OpenAI

        client = OpenAI(api_key=api_key)
        response = client.responses.create(
            model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
            input=prompt,
        )
        return json.loads(response.output_text)
    except Exception:  # noqa: BLE001 - fall back gracefully on any AI/network error
        return None
