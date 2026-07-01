import random
import re
import string

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Lead, ReferralCode, ReferralEvent, ReferralEventType, RewardRule
from app.schemas import (
    ReferralCodeCreate,
    ReferralCodeOut,
    ReferralTrackRequest,
    RewardRuleCreate,
    RewardRuleOut,
)

router = APIRouter(prefix="/referrals", tags=["referrals"])


def _make_code(lead: Lead) -> str:
    base = re.sub(r"[^a-zA-Z0-9]", "", (lead.name or lead.email.split("@")[0]))[:10].upper()
    suffix = "".join(random.choices(string.digits, k=4))
    return f"{base or 'FRIEND'}{suffix}"


def _unlocked_rewards(db: Session, signups: int) -> list[str]:
    rules = db.scalars(select(RewardRule).where(RewardRule.milestone_referrals <= signups)).all()
    return [rule.reward_description for rule in rules]


def _referral_out(db: Session, referral: ReferralCode) -> ReferralCodeOut:
    return ReferralCodeOut.model_validate(referral).model_copy(
        update={
            "lead_name": referral.lead.name if referral.lead else None,
            "lead_email": referral.lead.email if referral.lead else None,
            "unlocked_rewards": _unlocked_rewards(db, referral.signups),
        }
    )


@router.post("", response_model=ReferralCodeOut)
def create_referral(payload: ReferralCodeCreate, db: Session = Depends(get_db)):
    lead = db.get(Lead, payload.lead_id)
    if lead is None:
        raise HTTPException(404, "Lead not found")

    referral = ReferralCode(lead_id=lead.id, code=_make_code(lead))
    db.add(referral)
    db.commit()
    db.refresh(referral)
    return _referral_out(db, referral)


@router.get("", response_model=list[ReferralCodeOut])
def leaderboard(db: Session = Depends(get_db)):
    referrals = db.scalars(
        select(ReferralCode).order_by(ReferralCode.signups.desc(), ReferralCode.clicks.desc())
    ).all()
    return [_referral_out(db, r) for r in referrals]


@router.post("/track", response_model=ReferralCodeOut)
def track_event(payload: ReferralTrackRequest, db: Session = Depends(get_db)):
    referral = db.scalars(
        select(ReferralCode).where(ReferralCode.code == payload.code)
    ).first()
    if referral is None:
        raise HTTPException(404, "Unknown referral code")

    if payload.event == "click":
        referral.clicks += 1
        event_type = ReferralEventType.click
    elif payload.event == "signup":
        referral.signups += 1
        event_type = ReferralEventType.signup
    else:
        raise HTTPException(400, "event must be 'click' or 'signup'")

    db.add(ReferralEvent(referral_code_id=referral.id, type=event_type))
    db.commit()
    db.refresh(referral)
    return _referral_out(db, referral)


@router.post("/reward-rules", response_model=RewardRuleOut)
def create_reward_rule(payload: RewardRuleCreate, db: Session = Depends(get_db)):
    rule = RewardRule(**payload.model_dump())
    db.add(rule)
    db.commit()
    db.refresh(rule)
    return rule


@router.get("/reward-rules", response_model=list[RewardRuleOut])
def list_reward_rules(db: Session = Depends(get_db)):
    return db.scalars(select(RewardRule).order_by(RewardRule.milestone_referrals)).all()
