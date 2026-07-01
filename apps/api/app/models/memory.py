from datetime import datetime

from sqlalchemy import DateTime, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base
from app.models.common import new_id, utcnow


class LearningSnapshot(Base):
    __tablename__ = "learning_snapshots"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=new_id)
    category: Mapped[str] = mapped_column(String)  # "channel" | "content_type" | "segment"
    key: Mapped[str] = mapped_column(String)  # e.g. "linkedin", "blog_article"
    metric_name: Mapped[str] = mapped_column(String)  # e.g. "qualify_rate"
    metric_value: Mapped[float] = mapped_column(Float)
    sample_size: Mapped[int] = mapped_column(Integer)

    period_start: Mapped[datetime] = mapped_column(DateTime)
    period_end: Mapped[datetime] = mapped_column(DateTime)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
