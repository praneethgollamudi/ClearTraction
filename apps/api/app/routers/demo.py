import random
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    Campaign,
    CampaignStatus,
    ChannelType,
    ContentPiece,
    ContentStatus,
    ContentType,
    Draft,
    DraftStatus,
    Event,
    EventType,
    Experiment,
    ExperimentStatus,
    ExperimentType,
    Lead,
    LeadStatus,
    LearningSnapshot,
    ReferralCode,
    ReferralEvent,
    ReferralEventType,
    RewardRule,
    Variant,
)

router = APIRouter(prefix="/demo", tags=["demo"])

SOURCES = ["organic", "linkedin", "email", "referral", "paid_ads"]
SOURCE_SIGNUP_RATE = {
    "organic": 0.06,
    "linkedin": 0.11,
    "email": 0.08,
    "referral": 0.18,
    "paid_ads": 0.04,
}
CONTENT_SIGNUP_RATE = {
    ContentType.linkedin_post: 0.10,
    ContentType.x_post: 0.05,
    ContentType.reddit_answer: 0.07,
    ContentType.blog_article: 0.09,
    ContentType.seo_page: 0.12,
    ContentType.newsletter: 0.08,
}

DEMO_LEADS = [
    {"name": "Priya Nair", "email": "priya@finlearn.io", "company": "FinLearn", "title": "Founder"},
    {"name": "Marcus Webb", "email": "marcus.webb@growthly.com", "company": "Growthly", "title": "VP Growth"},
    {"name": "Sara Kim", "email": "sara@studyfsa.com", "company": "StudyFSA", "title": "Head of Marketing"},
]


def _rng() -> random.Random:
    return random.Random(42)


def _get_or_create_demo_leads(db: Session) -> list[Lead]:
    leads = []
    for data in DEMO_LEADS:
        existing = db.scalars(select(Lead).where(Lead.email == data["email"])).first()
        if existing:
            leads.append(existing)
            continue
        lead = Lead(**data, source="demo_seed", status=LeadStatus.qualified, score=78)
        db.add(lead)
        leads.append(lead)
    db.flush()
    return leads


def _seed_campaigns_and_drafts(db: Session, leads: list[Lead]) -> list[Campaign]:
    campaigns = []
    for name, channel in [("FinCFA Founders Outreach", ChannelType.email), ("LinkedIn Warm Intro", ChannelType.linkedin)]:
        existing = db.scalars(select(Campaign).where(Campaign.name == name)).first()
        if existing:
            campaigns.append(existing)
            continue
        campaign = Campaign(name=name, channel=channel, status=CampaignStatus.active)
        db.add(campaign)
        db.flush()
        for lead in leads[:2]:
            db.add(
                Draft(
                    campaign_id=campaign.id,
                    lead_id=lead.id,
                    channel=channel,
                    subject=f"Quick question for {lead.name.split(' ')[0]}" if channel == ChannelType.email else None,
                    body=f"Hi {lead.name.split(' ')[0]}, following up about ClearTraction.",
                    status=DraftStatus.sent,
                    approved_at=datetime.now(timezone.utc),
                    sent_at=datetime.now(timezone.utc),
                )
            )
        campaigns.append(campaign)
    db.flush()
    return campaigns


def _seed_content(db: Session) -> list[ContentPiece]:
    pieces = []
    topics = [
        (ContentType.linkedin_post, "how early-stage startups find their first 100 customers"),
        (ContentType.blog_article, "why weekly qualified signups beats vanity metrics"),
        (ContentType.seo_page, "AI lead qualification for B2B startups"),
        (ContentType.x_post, "the one growth metric that matters early on"),
        (ContentType.reddit_answer, "how to get traction with no marketing budget"),
    ]
    for content_type, topic in topics:
        existing = db.scalars(
            select(ContentPiece).where(ContentPiece.topic == topic)
        ).first()
        if existing:
            pieces.append(existing)
            continue
        piece = ContentPiece(
            type=content_type,
            topic=topic,
            title=topic.capitalize(),
            body=f"Demo draft about {topic}.",
            status=ContentStatus.published,
            published_at=datetime.now(timezone.utc),
        )
        db.add(piece)
        pieces.append(piece)
    db.flush()
    return pieces


def _seed_events(db: Session, campaigns: list[Campaign], pieces: list[ContentPiece], days: int, rng: random.Random) -> None:
    now = datetime.now(timezone.utc)
    for day_offset in range(days, -1, -1):
        day = now - timedelta(days=day_offset)
        for source in SOURCES:
            visitors = rng.randint(5, 40)
            signup_rate = SOURCE_SIGNUP_RATE[source]
            signups = sum(1 for _ in range(visitors) if rng.random() < signup_rate)
            activation = sum(1 for _ in range(signups) if rng.random() < 0.6)
            paid = sum(1 for _ in range(activation) if rng.random() < 0.25)

            campaign_id = rng.choice(campaigns).id if campaigns and source in ("linkedin", "email") else None
            content_id = rng.choice(pieces).id if pieces and source in ("organic", "linkedin") else None

            for _ in range(visitors):
                db.add(Event(type=EventType.visitor, source=source, campaign_id=campaign_id, content_id=content_id, occurred_at=day))
            for _ in range(signups):
                db.add(Event(type=EventType.signup, source=source, campaign_id=campaign_id, content_id=content_id, occurred_at=day))
            for _ in range(activation):
                db.add(Event(type=EventType.activation, source=source, occurred_at=day))
            for _ in range(paid):
                db.add(Event(type=EventType.paid_conversion, source=source, occurred_at=day, value=99.0))

            if source == "paid_ads":
                db.add(Event(type=EventType.ad_spend, source=source, occurred_at=day, value=round(visitors * 2.5, 2)))


def _seed_referrals(db: Session, leads: list[Lead]) -> None:
    if not db.scalars(select(RewardRule)).first():
        db.add(RewardRule(name="First reward", milestone_referrals=3, reward_description="$50 credit"))
        db.add(RewardRule(name="Power referrer", milestone_referrals=10, reward_description="1 free month"))

    for lead, signups, clicks in zip(leads, [12, 4, 1], [30, 10, 3]):
        existing = db.scalars(select(ReferralCode).where(ReferralCode.lead_id == lead.id)).first()
        if existing:
            continue
        code = ReferralCode(lead_id=lead.id, code=f"{lead.name.split(' ')[0].upper()}2026", clicks=clicks, signups=signups)
        db.add(code)
        db.flush()
        for _ in range(signups):
            db.add(ReferralEvent(referral_code_id=code.id, type=ReferralEventType.signup))


def _seed_experiment(db: Session, rng: random.Random) -> None:
    if db.scalars(select(Experiment)).first():
        return
    experiment = Experiment(
        name="Landing page headline test",
        type=ExperimentType.headline,
        status=ExperimentStatus.running,
        started_at=datetime.now(timezone.utc) - timedelta(days=10),
    )
    db.add(experiment)
    db.flush()
    db.add(Variant(experiment_id=experiment.id, name="Control: \"Grow faster with AI\"", is_control=True, visitors=420, conversions=34))
    db.add(Variant(experiment_id=experiment.id, name="Variant: \"Get your first 100k users\"", is_control=False, visitors=410, conversions=57))


def _seed_learning_snapshots(db: Session, rng: random.Random) -> None:
    if db.scalars(select(LearningSnapshot)).first():
        return
    now = datetime.now(timezone.utc)
    for week in range(4, 0, -1):
        period_end = now - timedelta(days=7 * (week - 1))
        period_start = period_end - timedelta(days=7)
        for source, base_rate in SOURCE_SIGNUP_RATE.items():
            drift = (4 - week) * 0.01
            db.add(
                LearningSnapshot(
                    category="channel",
                    key=source,
                    metric_name="signup_rate",
                    metric_value=round(base_rate + drift, 4),
                    sample_size=rng.randint(50, 200),
                    period_start=period_start,
                    period_end=period_end,
                )
            )
        for content_type, base_rate in CONTENT_SIGNUP_RATE.items():
            drift = (4 - week) * 0.008
            db.add(
                LearningSnapshot(
                    category="content_type",
                    key=content_type.value,
                    metric_name="signup_rate",
                    metric_value=round(base_rate + drift, 4),
                    sample_size=rng.randint(30, 150),
                    period_start=period_start,
                    period_end=period_end,
                )
            )


@router.post("/seed")
def seed_demo_data(db: Session = Depends(get_db)):
    rng = _rng()
    leads = _get_or_create_demo_leads(db)
    campaigns = _seed_campaigns_and_drafts(db, leads)
    pieces = _seed_content(db)
    _seed_events(db, campaigns, pieces, days=30, rng=rng)
    _seed_referrals(db, leads)
    _seed_experiment(db, rng)
    _seed_learning_snapshots(db, rng)
    db.commit()
    return {"status": "seeded"}
