from datetime import datetime

from pydantic import BaseModel, ConfigDict


class RewardRuleCreate(BaseModel):
    name: str
    milestone_referrals: int
    reward_description: str


class RewardRuleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    milestone_referrals: int
    reward_description: str
    created_at: datetime


class ReferralCodeCreate(BaseModel):
    lead_id: str


class ReferralCodeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    lead_id: str
    lead_name: str | None = None
    lead_email: str | None = None
    code: str
    clicks: int
    signups: int
    created_at: datetime
    unlocked_rewards: list[str] = []


class ReferralTrackRequest(BaseModel):
    code: str
    event: str  # "click" | "signup"
