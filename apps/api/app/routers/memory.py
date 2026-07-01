from collections import defaultdict
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ContentPiece, Event, EventType, LearningSnapshot
from app.schemas import LearningSnapshotOut, LearningTrend

router = APIRouter(prefix="/memory", tags=["memory"])

PERIOD_DAYS = 7


@router.post("/snapshot", response_model=list[LearningSnapshotOut])
def compute_snapshot(db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    period_start = now - timedelta(days=PERIOD_DAYS)
    events = db.scalars(select(Event).where(Event.occurred_at >= period_start)).all()

    channel_stats: dict[str, dict[str, int]] = defaultdict(lambda: {"visitors": 0, "signups": 0})
    for event in events:
        if event.type not in (EventType.visitor, EventType.signup):
            continue
        source = event.source or "unknown"
        key = "visitors" if event.type == EventType.visitor else "signups"
        channel_stats[source][key] += 1

    content_pieces = {p.id: p for p in db.scalars(select(ContentPiece)).all()}
    content_stats: dict[str, dict[str, int]] = defaultdict(lambda: {"visitors": 0, "signups": 0})
    for event in events:
        if event.content_id is None or event.content_id not in content_pieces:
            continue
        content_type = content_pieces[event.content_id].type.value
        if event.type == EventType.visitor:
            content_stats[content_type]["visitors"] += 1
        elif event.type == EventType.signup:
            content_stats[content_type]["signups"] += 1

    created: list[LearningSnapshot] = []

    for source, stats in channel_stats.items():
        if stats["visitors"] < 5:
            continue
        rate = stats["signups"] / stats["visitors"]
        snapshot = LearningSnapshot(
            category="channel",
            key=source,
            metric_name="signup_rate",
            metric_value=round(rate, 4),
            sample_size=stats["visitors"],
            period_start=period_start,
            period_end=now,
        )
        db.add(snapshot)
        created.append(snapshot)

    for content_type, stats in content_stats.items():
        if stats["visitors"] < 5:
            continue
        rate = stats["signups"] / stats["visitors"]
        snapshot = LearningSnapshot(
            category="content_type",
            key=content_type,
            metric_name="signup_rate",
            metric_value=round(rate, 4),
            sample_size=stats["visitors"],
            period_start=period_start,
            period_end=now,
        )
        db.add(snapshot)
        created.append(snapshot)

    db.commit()
    for snapshot in created:
        db.refresh(snapshot)
    return created


@router.get("/snapshots", response_model=list[LearningSnapshotOut])
def list_snapshots(
    category: str | None = None, key: str | None = None, db: Session = Depends(get_db)
):
    query = select(LearningSnapshot)
    if category is not None:
        query = query.where(LearningSnapshot.category == category)
    if key is not None:
        query = query.where(LearningSnapshot.key == key)
    query = query.order_by(LearningSnapshot.period_start)
    return db.scalars(query).all()


@router.get("/trends", response_model=list[LearningTrend])
def list_trends(db: Session = Depends(get_db)):
    snapshots = db.scalars(
        select(LearningSnapshot).order_by(LearningSnapshot.period_start)
    ).all()

    grouped: dict[tuple[str, str, str], list[LearningSnapshot]] = defaultdict(list)
    for snapshot in snapshots:
        grouped[(snapshot.category, snapshot.key, snapshot.metric_name)].append(snapshot)

    trends = []
    for (category, key, metric_name), items in grouped.items():
        first, last = items[0], items[-1]
        change_pct = None
        direction = "flat"
        if first.metric_value > 0:
            change_pct = round((last.metric_value - first.metric_value) / first.metric_value * 100, 1)
            if change_pct > 1:
                direction = "up"
            elif change_pct < -1:
                direction = "down"
        trends.append(
            LearningTrend(
                category=category,
                key=key,
                metric_name=metric_name,
                snapshots=items,
                trend_direction=direction,
                change_pct=change_pct,
            )
        )

    return trends
