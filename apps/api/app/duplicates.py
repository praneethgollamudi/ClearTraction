from difflib import SequenceMatcher

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Lead

FUZZY_MATCH_THRESHOLD = 0.92


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _fuzzy_key(name: str | None, company: str | None) -> str:
    return f"{(name or '').strip().lower()} {(company or '').strip().lower()}".strip()


def find_duplicate(
    db: Session, email: str, name: str | None, company: str | None
) -> Lead | None:
    """Find an existing non-duplicate lead that matches by email or fuzzy name+company."""
    normalized_email = _normalize_email(email)

    existing = db.scalars(
        select(Lead).where(Lead.is_duplicate.is_(False))
    ).all()

    for lead in existing:
        if _normalize_email(lead.email) == normalized_email:
            return lead

    key = _fuzzy_key(name, company)
    if not key.strip():
        return None

    best_match: Lead | None = None
    best_ratio = 0.0
    for lead in existing:
        candidate_key = _fuzzy_key(lead.name, lead.company)
        if not candidate_key.strip():
            continue
        ratio = SequenceMatcher(None, key, candidate_key).ratio()
        if ratio > best_ratio:
            best_ratio = ratio
            best_match = lead

    if best_match is not None and best_ratio >= FUZZY_MATCH_THRESHOLD:
        return best_match

    return None
