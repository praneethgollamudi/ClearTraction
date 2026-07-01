from app.ai.client import call_openai_json
from app.models import ContentType

CONTENT_TYPE_LABELS = {
    ContentType.linkedin_post: "a LinkedIn post",
    ContentType.x_post: "an X (Twitter) post",
    ContentType.reddit_answer: "a helpful, non-promotional Reddit answer",
    ContentType.blog_article: "a short blog article",
    ContentType.seo_page: "an SEO landing page",
    ContentType.newsletter: "an email newsletter issue",
}

CONTENT_TYPE_LENGTH_HINT = {
    ContentType.linkedin_post: "150-250 words",
    ContentType.x_post: "under 280 characters",
    ContentType.reddit_answer: "150-300 words",
    ContentType.blog_article: "400-600 words",
    ContentType.seo_page: "300-500 words, structured with a clear H1 and subheadings",
    ContentType.newsletter: "300-500 words with a short intro and 2-3 sections",
}


def _heuristic_content(content_type: ContentType, topic: str) -> tuple[str | None, str]:
    label = CONTENT_TYPE_LABELS[content_type]
    title = f"{topic.strip().capitalize()}"

    if content_type == ContentType.x_post:
        return None, f"{topic.strip()} — here's what founders keep getting wrong. 🧵"

    if content_type == ContentType.reddit_answer:
        body = (
            f"Speaking from experience with {topic.strip()}: the biggest lever is usually "
            "distribution, not the product itself. Start with one channel, measure weekly "
            "qualified signups, and don't add a second channel until the first one is "
            "predictable."
        )
        return None, body

    body = (
        f"# {title}\n\n"
        f"A draft {label} about {topic.strip()}.\n\n"
        "This is a placeholder generated without an OPENAI_API_KEY configured — set one "
        "in the API's .env to get real AI-written drafts here.\n\n"
        "## Key point\n\n"
        f"Why {topic.strip()} matters for early-stage growth, and one concrete next step "
        "the reader can take today."
    )
    return title, body


def _openai_content(content_type: ContentType, topic: str) -> tuple[str | None, str] | None:
    label = CONTENT_TYPE_LABELS[content_type]
    length_hint = CONTENT_TYPE_LENGTH_HINT[content_type]
    prompt = (
        f"You are a content marketer for an early-stage B2B startup called ClearTraction "
        f"(an AI growth operating system for startups). Write {label} about: {topic.strip()}. "
        f"Target length: {length_hint}. Respond as JSON with keys 'title' (string or null, "
        "use null for X posts) and 'body' (string, markdown allowed)."
    )

    data = call_openai_json(prompt)
    if data is None:
        return None

    try:
        body = str(data["body"])
        title = data.get("title")
        return (str(title) if title else None), body
    except (KeyError, TypeError):
        return None


def generate_content(content_type: ContentType, topic: str) -> tuple[str | None, str]:
    """Return (title, body) for a content draft, using OpenAI when configured."""
    result = _openai_content(content_type, topic)
    if result is not None:
        return result
    return _heuristic_content(content_type, topic)
