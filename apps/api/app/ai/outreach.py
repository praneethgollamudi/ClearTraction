from app.ai.client import call_openai_json
from app.models import ChannelType, Lead


def _first_name(lead: Lead) -> str:
    if not lead.name:
        return "there"
    return lead.name.split(" ")[0]


def _heuristic_draft(lead: Lead, channel: ChannelType) -> tuple[str | None, str]:
    first_name = _first_name(lead)
    role = f" as {lead.title}" if lead.title else ""
    company = f" at {lead.company}" if lead.company else ""

    if channel == ChannelType.email:
        subject = f"Quick question for {first_name}"
        body = (
            f"Hi {first_name},\n\n"
            f"I noticed your work{role}{company} and thought ClearTraction might be "
            "useful for the growth work you're doing right now.\n\n"
            "We help startups turn lead lists into qualified pipeline with AI — "
            "would you be open to a quick 15-minute call this week?\n\n"
            "Best,\nThe ClearTraction Team"
        )
        return subject, body

    body = (
        f"Hi {first_name} — I saw your role{role}{company} and wanted to reach out. "
        "We're building ClearTraction, an AI growth OS for startups, and I think "
        "it could help with what you're working on. Open to connecting?"
    )
    return None, body


def _openai_draft(lead: Lead, channel: ChannelType) -> tuple[str | None, str] | None:
    prompt = (
        "You are a sales development rep writing a first-touch outreach message for "
        "an early-stage B2B startup called ClearTraction. Write a short, personalized, "
        f"non-spammy {channel.value} message to this lead. "
        + ("Include a subject line. " if channel == ChannelType.email else "No subject line needed. ")
        + "Respond as JSON with keys 'subject' (string or null) and 'body' (string).\n\n"
        f"Name: {lead.name or 'unknown'}\n"
        f"Company: {lead.company or 'unknown'}\n"
        f"Title: {lead.title or 'unknown'}\n"
    )

    data = call_openai_json(prompt)
    if data is None:
        return None

    try:
        body = str(data["body"])
        subject = data.get("subject")
        return (str(subject) if subject else None), body
    except (KeyError, TypeError):
        return None


def generate_outreach_draft(lead: Lead, channel: ChannelType) -> tuple[str | None, str]:
    """Return (subject, body) for an outreach draft, using OpenAI when configured."""
    result = _openai_draft(lead, channel)
    if result is not None:
        return result
    return _heuristic_draft(lead, channel)
