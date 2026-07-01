from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models import LeadStatus


class LeadOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str | None
    email: str
    company: str | None
    title: str | None
    source: str
    status: LeadStatus
    score: int | None
    qualification_notes: str | None
    is_duplicate: bool
    duplicate_of_id: str | None
    created_at: datetime
    updated_at: datetime


class LeadUpdate(BaseModel):
    name: str | None = None
    company: str | None = None
    title: str | None = None
    status: LeadStatus | None = None


class ImportSummary(BaseModel):
    imported: int
    duplicates: int
    total_rows: int
    errors: list[str]


class QualifyResult(BaseModel):
    qualified: int
    skipped: int
