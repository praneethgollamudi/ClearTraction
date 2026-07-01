import enum
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.common import new_id, utcnow

if TYPE_CHECKING:
    from app.models.lead import Lead


class ReferralEventType(str, enum.Enum):
    click = "click"
    signup = "signup"


class RewardRule(Base):
    __tablename__ = "reward_rules"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String)
    milestone_referrals: Mapped[int] = mapped_column(Integer)
    reward_description: Mapped[str] = mapped_column(String)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)


class ReferralCode(Base):
    __tablename__ = "referral_codes"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=new_id)
    lead_id: Mapped[str] = mapped_column(ForeignKey("leads.id"))
    code: Mapped[str] = mapped_column(String, unique=True, index=True)
    clicks: Mapped[int] = mapped_column(Integer, default=0)
    signups: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    lead: Mapped["Lead"] = relationship()
    events: Mapped[list["ReferralEvent"]] = relationship(
        back_populates="referral_code", cascade="all, delete-orphan"
    )


class ReferralEvent(Base):
    __tablename__ = "referral_events"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=new_id)
    referral_code_id: Mapped[str] = mapped_column(ForeignKey("referral_codes.id"))
    type: Mapped[ReferralEventType] = mapped_column(Enum(ReferralEventType))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    referral_code: Mapped["ReferralCode"] = relationship(back_populates="events")
