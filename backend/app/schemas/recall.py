"""Delayed Recall Test validation schemas."""
from datetime import datetime
from typing import Optional, List, Literal
from pydantic import BaseModel, Field, ConfigDict


class RecallSchedule(BaseModel):
    concept_id: int
    scheduled_for: datetime
    target_horizon_hours: float = 72.0


class RecallAnswerItem(BaseModel):
    question_id: int
    selected_option: Literal["A", "B", "C", "D"]
    confidence: int = Field(default=3, ge=1, le=5)
    response_time_seconds: float = Field(default=15.0, ge=0.0)


class RecallSubmit(BaseModel):
    answers: List[RecallAnswerItem]


class RecallTestResponse(BaseModel):
    id: int
    user_id: int
    concept_id: int
    concept_name: Optional[str] = None
    subject_name: Optional[str] = None
    scheduled_for: datetime
    completed_at: Optional[datetime] = None
    score: Optional[float] = None
    total_questions: int
    recalled: Optional[bool] = None
    delay_hours: Optional[float] = None
    linked_prediction_id: Optional[int] = None
    predicted_risk_score: Optional[float] = None
    predicted_recall_prob: Optional[float] = None
    model_config = ConfigDict(from_attributes=True)
