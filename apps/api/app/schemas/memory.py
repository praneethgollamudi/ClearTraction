from datetime import datetime

from pydantic import BaseModel, ConfigDict


class LearningSnapshotOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    category: str
    key: str
    metric_name: str
    metric_value: float
    sample_size: int
    period_start: datetime
    period_end: datetime
    created_at: datetime


class LearningTrend(BaseModel):
    category: str
    key: str
    metric_name: str
    snapshots: list[LearningSnapshotOut]
    trend_direction: str  # "up" | "down" | "flat"
    change_pct: float | None
