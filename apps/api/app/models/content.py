import enum
from datetime import datetime

from sqlalchemy import DateTime, Enum, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base
from app.models.common import new_id, utcnow


class ContentType(str, enum.Enum):
    linkedin_post = "linkedin_post"
    x_post = "x_post"
    reddit_answer = "reddit_answer"
    blog_article = "blog_article"
    seo_page = "seo_page"
    newsletter = "newsletter"


class ContentStatus(str, enum.Enum):
    draft = "draft"
    approved = "approved"
    published = "published"


class ContentPiece(Base):
    __tablename__ = "content_pieces"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=new_id)
    type: Mapped[ContentType] = mapped_column(Enum(ContentType))
    topic: Mapped[str] = mapped_column(String)
    title: Mapped[str | None] = mapped_column(String, nullable=True)
    body: Mapped[str] = mapped_column(Text)
    status: Mapped[ContentStatus] = mapped_column(
        Enum(ContentStatus), default=ContentStatus.draft
    )

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow
    )
    published_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
