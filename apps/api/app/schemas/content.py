from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models import ContentStatus, ContentType


class ContentGenerateRequest(BaseModel):
    type: ContentType
    topic: str


class ContentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    type: ContentType
    topic: str
    title: str | None
    body: str
    status: ContentStatus
    created_at: datetime
    updated_at: datetime
    published_at: datetime | None


class ContentUpdate(BaseModel):
    title: str | None = None
    body: str | None = None
    status: ContentStatus | None = None
