import enum
from datetime import datetime

from sqlalchemy import DateTime, Enum, Float, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base
from app.models.common import new_id, utcnow


class EventType(str, enum.Enum):
    visitor = "visitor"
    signup = "signup"
    activation = "activation"
    paid_conversion = "paid_conversion"
    ad_spend = "ad_spend"


class Event(Base):
    __tablename__ = "events"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=new_id)
    type: Mapped[EventType] = mapped_column(Enum(EventType))
    source: Mapped[str | None] = mapped_column(String, nullable=True)
    campaign_id: Mapped[str | None] = mapped_column(
        ForeignKey("campaigns.id"), nullable=True
    )
    content_id: Mapped[str | None] = mapped_column(
        ForeignKey("content_pieces.id"), nullable=True
    )
    value: Mapped[float | None] = mapped_column(Float, nullable=True)

    occurred_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
