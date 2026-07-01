from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models import CampaignStatus, ChannelType, DraftStatus


class CampaignCreate(BaseModel):
    name: str
    channel: ChannelType


class CampaignOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    channel: ChannelType
    status: CampaignStatus
    created_at: datetime
    updated_at: datetime
    draft_count: int = 0
    approved_count: int = 0
    sent_count: int = 0


class CampaignUpdate(BaseModel):
    status: CampaignStatus | None = None


class GenerateDraftsRequest(BaseModel):
    lead_ids: list[str]


class DraftOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    campaign_id: str
    lead_id: str
    lead_name: str | None = None
    lead_email: str | None = None
    channel: ChannelType
    subject: str | None
    body: str
    status: DraftStatus
    created_at: datetime
    approved_at: datetime | None
    sent_at: datetime | None


class DraftUpdate(BaseModel):
    subject: str | None = None
    body: str | None = None
