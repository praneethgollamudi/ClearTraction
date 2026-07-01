from collections import defaultdict
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Campaign, ContentPiece, Event, EventType
from app.schemas import (
    AnalyticsSummary,
    CampaignPerformance,
    ContentPerformance,
    DailyMetric,
    EventCreate,
    SourceMetric,
)

router = APIRouter(prefix="/analytics", tags=["analytics"])

COUNTED_TYPES = [
    EventType.visitor,
    EventType.signup,
    EventType.activation,
    EventType.paid_conversion,
]


@router.post("/events", status_code=204)
def ingest_event(payload: EventCreate, db: Session = Depends(get_db)):
    event = Event(
        type=payload.type,
        source=payload.source,
        campaign_id=payload.campaign_id,
        content_id=payload.content_id,
        value=payload.value,
        occurred_at=payload.occurred_at or datetime.now(timezone.utc),
    )
    db.add(event)
    db.commit()


@router.get("/summary", response_model=AnalyticsSummary)
def summary(days: int = 30, db: Session = Depends(get_db)):
    since = datetime.now(timezone.utc) - timedelta(days=days)
    events = db.scalars(select(Event).where(Event.occurred_at >= since)).all()

    totals = {t.value: 0 for t in COUNTED_TYPES}
    daily: dict[str, dict[str, int]] = defaultdict(lambda: {t.value: 0 for t in COUNTED_TYPES})
    by_source: dict[str, dict[str, float]] = defaultdict(
        lambda: {"visitors": 0, "signups": 0, "paid_conversion": 0, "spend": 0.0}
    )
    total_spend = 0.0
    total_paid_conversions = 0

    for event in events:
        source = event.source or "unknown"
        date_key = event.occurred_at.date().isoformat()

        if event.type == EventType.ad_spend:
            total_spend += event.value or 0.0
            by_source[source]["spend"] += event.value or 0.0
            continue

        if event.type in COUNTED_TYPES:
            totals[event.type.value] += 1
            daily[date_key][event.type.value] += 1

        if event.type == EventType.visitor:
            by_source[source]["visitors"] += 1
        elif event.type == EventType.signup:
            by_source[source]["signups"] += 1
        elif event.type == EventType.paid_conversion:
            by_source[source]["paid_conversion"] += 1
            total_paid_conversions += 1

    timeseries = []
    for offset in range(days, -1, -1):
        date_key = (datetime.now(timezone.utc) - timedelta(days=offset)).date().isoformat()
        counts = daily.get(date_key, {t.value: 0 for t in COUNTED_TYPES})
        timeseries.append(
            DailyMetric(
                date=date_key,
                visitors=counts[EventType.visitor.value],
                signups=counts[EventType.signup.value],
                activation=counts[EventType.activation.value],
                paid_conversion=counts[EventType.paid_conversion.value],
            )
        )

    source_metrics = [
        SourceMetric(
            source=source,
            visitors=int(data["visitors"]),
            signups=int(data["signups"]),
            paid_conversion=int(data["paid_conversion"]),
            spend=round(data["spend"], 2),
            cac=(round(data["spend"] / data["paid_conversion"], 2) if data["paid_conversion"] else None),
        )
        for source, data in sorted(by_source.items(), key=lambda kv: -kv[1]["visitors"])
    ]

    campaigns = db.scalars(select(Campaign)).all()
    campaign_performance = []
    for campaign in campaigns:
        drafts_sent = sum(1 for d in campaign.drafts if d.status.value == "sent")
        signups = sum(
            1
            for e in events
            if e.campaign_id == campaign.id and e.type == EventType.signup
        )
        campaign_performance.append(
            CampaignPerformance(
                campaign_id=campaign.id,
                campaign_name=campaign.name,
                channel=campaign.channel.value,
                drafts_sent=drafts_sent,
                signups=signups,
            )
        )

    content_pieces = db.scalars(select(ContentPiece)).all()
    content_performance = []
    for piece in content_pieces:
        visitors = sum(
            1 for e in events if e.content_id == piece.id and e.type == EventType.visitor
        )
        signups = sum(
            1 for e in events if e.content_id == piece.id and e.type == EventType.signup
        )
        content_performance.append(
            ContentPerformance(
                content_id=piece.id,
                title=piece.title,
                type=piece.type.value,
                visitors=visitors,
                signups=signups,
            )
        )

    return AnalyticsSummary(
        totals=totals,
        cac=(round(total_spend / total_paid_conversions, 2) if total_paid_conversions else None),
        timeseries=timeseries,
        by_source=source_metrics,
        by_campaign=sorted(campaign_performance, key=lambda c: -c.signups),
        by_content=sorted(content_performance, key=lambda c: -c.signups),
    )
