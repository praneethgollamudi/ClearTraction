from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models import ExperimentStatus, ExperimentType


class VariantCreate(BaseModel):
    name: str
    is_control: bool = False


class ExperimentCreate(BaseModel):
    name: str
    type: ExperimentType
    variants: list[VariantCreate]


class VariantResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    is_control: bool
    visitors: int
    conversions: int
    conversion_rate: float
    is_winner: bool = False


class ExperimentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    type: ExperimentType
    status: ExperimentStatus
    created_at: datetime
    started_at: datetime | None
    ended_at: datetime | None
    variants: list[VariantResult]


class RecordEventRequest(BaseModel):
    variant_id: str
    event: str  # "visit" | "conversion"


class ExperimentStatusUpdate(BaseModel):
    status: ExperimentStatus
