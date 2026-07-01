from pydantic import BaseModel


class Insight(BaseModel):
    title: str
    detail: str
    category: str  # "content" | "channel" | "referral" | "experiment" | "lead"
    severity: str  # "info" | "positive" | "warning"


class CopilotResponse(BaseModel):
    insights: list[Insight]
    generated_at: str
