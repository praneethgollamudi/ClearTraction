from datetime import datetime

from pydantic import BaseModel

from app.models import EventType


class EventCreate(BaseModel):
    type: EventType
    source: str | None = None
    campaign_id: str | None = None
    content_id: str | None = None
    value: float | None = None
    occurred_at: datetime | None = None


class DailyMetric(BaseModel):
    date: str
    visitors: int
    signups: int
    activation: int
    paid_conversion: int


class SourceMetric(BaseModel):
    source: str
    visitors: int
    signups: int
    paid_conversion: int
    spend: float
    cac: float | None


class CampaignPerformance(BaseModel):
    campaign_id: str
    campaign_name: str
    channel: str
    drafts_sent: int
    signups: int


class ContentPerformance(BaseModel):
    content_id: str
    title: str | None
    type: str
    visitors: int
    signups: int


class AnalyticsSummary(BaseModel):
    totals: dict[str, int]
    cac: float | None
    timeseries: list[DailyMetric]
    by_source: list[SourceMetric]
    by_campaign: list[CampaignPerformance]
    by_content: list[ContentPerformance]
