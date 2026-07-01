from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    Campaign,
    ContentPiece,
    Event,
    EventType,
    Experiment,
    Lead,
    LeadStatus,
    ReferralCode,
)
from app.schemas import CopilotResponse, Insight

router = APIRouter(prefix="/copilot", tags=["copilot"])


def _content_insights(db: Session) -> list[Insight]:
    insights: list[Insight] = []
    pieces = db.scalars(select(ContentPiece)).all()
    if len(pieces) < 2:
        return insights

    events = db.scalars(select(Event).where(Event.content_id.is_not(None))).all()
    by_type: dict[str, dict[str, int]] = {}
    for piece in pieces:
        by_type.setdefault(piece.type.value, {"visitors": 0, "signups": 0})
    for event in events:
        piece = next((p for p in pieces if p.id == event.content_id), None)
        if piece is None:
            continue
        bucket = by_type[piece.type.value]
        if event.type == EventType.visitor:
            bucket["visitors"] += 1
        elif event.type == EventType.signup:
            bucket["signups"] += 1

    rates = {
        t: (v["signups"] / v["visitors"]) for t, v in by_type.items() if v["visitors"] >= 5
    }
    if len(rates) >= 2:
        ranked = sorted(rates.items(), key=lambda kv: -kv[1])
        best_type, best_rate = ranked[0]
        worst_type, worst_rate = ranked[-1]
        if best_rate > 0 and worst_rate >= 0 and best_type != worst_type:
            lift = ((best_rate - worst_rate) / worst_rate * 100) if worst_rate > 0 else 100
            insights.append(
                Insight(
                    title="Content type performance gap",
                    detail=(
                        f"Your {best_type.replace('_', ' ')} content converted "
                        f"{lift:.0f}% better than {worst_type.replace('_', ' ')} this period."
                    ),
                    category="content",
                    severity="positive",
                )
            )
    return insights


def _channel_insights(db: Session) -> list[Insight]:
    insights: list[Insight] = []
    events = db.scalars(select(Event)).all()
    by_source: dict[str, dict[str, int]] = {}
    for event in events:
        if event.type not in (EventType.visitor, EventType.signup):
            continue
        source = event.source or "unknown"
        bucket = by_source.setdefault(source, {"visitors": 0, "signups": 0})
        if event.type == EventType.visitor:
            bucket["visitors"] += 1
        else:
            bucket["signups"] += 1

    rates = {
        s: (v["signups"] / v["visitors"]) for s, v in by_source.items() if v["visitors"] >= 5
    }
    if len(rates) >= 2:
        ranked = sorted(rates.items(), key=lambda kv: -kv[1])
        best_source, best_rate = ranked[0]
        second_source, second_rate = ranked[1]
        if best_rate > second_rate >= 0:
            lift = ((best_rate - second_rate) / second_rate * 100) if second_rate > 0 else 100
            insights.append(
                Insight(
                    title="Channel is outperforming",
                    detail=(
                        f"Leads are responding {lift:.0f}% better on {best_source} than "
                        f"{second_source}. Consider shifting effort there."
                    ),
                    category="channel",
                    severity="positive",
                )
            )
    return insights


def _referral_insights(db: Session) -> list[Insight]:
    insights: list[Insight] = []
    total_signups = db.scalars(
        select(Event).where(Event.type == EventType.signup)
    ).all()
    referrals = db.scalars(select(ReferralCode)).all()
    referral_signups = sum(r.signups for r in referrals)

    if len(total_signups) >= 5 and referral_signups > 0:
        share = referral_signups / (len(total_signups) + referral_signups) * 100
        insights.append(
            Insight(
                title="Referrals are contributing signups",
                detail=f"Your referral program generated {share:.0f}% of new users this period.",
                category="referral",
                severity="positive",
            )
        )
    return insights


def _experiment_insights(db: Session) -> list[Insight]:
    insights: list[Insight] = []
    experiments = db.scalars(select(Experiment)).all()
    for experiment in experiments:
        variants = experiment.variants
        if len(variants) < 2:
            continue
        rated = [
            (v, v.conversions / v.visitors if v.visitors > 0 else 0.0) for v in variants
        ]
        rated = [r for r in rated if r[0].visitors >= 10]
        if len(rated) < 2:
            continue
        ranked = sorted(rated, key=lambda r: -r[1])
        best, best_rate = ranked[0]
        control = next((r for r in rated if r[0].is_control), ranked[-1])
        if best.id != control[0].id and best_rate > control[1] > 0:
            lift = (best_rate - control[1]) / control[1] * 100
            insights.append(
                Insight(
                    title=f"Experiment result: {experiment.name}",
                    detail=(
                        f"Variant '{best.name}' is beating '{control[0].name}' by "
                        f"{lift:.0f}% conversion rate."
                    ),
                    category="experiment",
                    severity="positive",
                )
            )
    return insights


def _lead_insights(db: Session) -> list[Insight]:
    insights: list[Insight] = []
    qualified = db.scalars(
        select(Lead).where(Lead.status == LeadStatus.qualified, Lead.is_duplicate.is_(False))
    ).all()
    active_campaigns = db.scalars(select(Campaign)).all()
    if len(qualified) >= 5 and len(active_campaigns) == 0:
        insights.append(
            Insight(
                title="Qualified leads with no outreach yet",
                detail=(
                    f"You have {len(qualified)} qualified leads and no campaigns. "
                    "Launch an outreach campaign to start converting them."
                ),
                category="lead",
                severity="warning",
            )
        )
    return insights


@router.get("/insights", response_model=CopilotResponse)
def get_insights(db: Session = Depends(get_db)):
    insights = (
        _lead_insights(db)
        + _content_insights(db)
        + _channel_insights(db)
        + _referral_insights(db)
        + _experiment_insights(db)
    )

    if not insights:
        insights.append(
            Insight(
                title="Not enough data yet",
                detail=(
                    "Import leads, run a campaign, publish some content, or seed demo data "
                    "in Settings to unlock recommendations here."
                ),
                category="lead",
                severity="info",
            )
        )

    return CopilotResponse(
        insights=insights, generated_at=datetime.now(timezone.utc).isoformat()
    )
