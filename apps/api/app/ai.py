import json
import os

from app.models import Lead

GENERIC_EMAIL_DOMAINS = {
    "gmail.com",
    "yahoo.com",
    "hotmail.com",
    "outlook.com",
    "icloud.com",
    "aol.com",
}

SENIOR_TITLE_KEYWORDS = [
    "founder",
    "ceo",
    "cto",
    "coo",
    "cfo",
    "vp",
    "vice president",
    "head of",
    "director",
    "owner",
    "president",
]

MID_TITLE_KEYWORDS = ["manager", "lead", "senior"]


def _heuristic_qualify(lead: Lead) -> tuple[int, str]:
    """Deterministic fallback scorer used when no OPENAI_API_KEY is configured."""
    score = 40
    reasons: list[str] = []

    title = (lead.title or "").lower()
    if any(keyword in title for keyword in SENIOR_TITLE_KEYWORDS):
        score += 30
        reasons.append("Senior/decision-maker title")
    elif any(keyword in title for keyword in MID_TITLE_KEYWORDS):
        score += 15
        reasons.append("Mid-level title")

    if lead.company:
        score += 10
        reasons.append("Company provided")

    domain = lead.email.split("@")[-1].lower() if "@" in lead.email else ""
    if domain and domain not in GENERIC_EMAIL_DOMAINS:
        score += 15
        reasons.append("Business email domain")
    else:
        reasons.append("Generic email domain")

    if lead.name:
        score += 5

    score = max(0, min(100, score))
    notes = f"Heuristic score: {', '.join(reasons)}."
    return score, notes


def _openai_qualify(lead: Lead) -> tuple[int, str] | None:
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        return None

    try:
        from openai import OpenAI

        client = OpenAI(api_key=api_key)
        prompt = (
            "You are a B2B sales qualification assistant for an early-stage startup. "
            "Score this lead from 0-100 on likelihood to become a qualified customer, "
            "and give a one-sentence justification. Respond as JSON with keys "
            "'score' (integer 0-100) and 'notes' (string).\n\n"
            f"Name: {lead.name or 'unknown'}\n"
            f"Email: {lead.email}\n"
            f"Company: {lead.company or 'unknown'}\n"
            f"Title: {lead.title or 'unknown'}\n"
        )

        response = client.responses.create(
            model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
            input=prompt,
        )
        raw_text = response.output_text
        data = json.loads(raw_text)
        score = int(data["score"])
        notes = str(data["notes"])
        return max(0, min(100, score)), notes
    except Exception as exc:  # noqa: BLE001 - fall back gracefully on any AI/network error
        return None


def qualify_lead(lead: Lead) -> tuple[int, str]:
    """Return (score, notes) for a lead, using OpenAI when configured, else a heuristic."""
    result = _openai_qualify(lead)
    if result is not None:
        return result
    return _heuristic_qualify(lead)
