"""Quiz and Question validation schemas."""
from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, Field, ConfigDict


class QuestionPublic(BaseModel):
    id: int
    concept_id: int
    prompt: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    model_config = ConfigDict(from_attributes=True)


class AttemptCreate(BaseModel):
    question_id: int
    selected_option: Literal["A", "B", "C", "D"]
    response_time_seconds: float = Field(..., ge=0.0, description="Duration in seconds spent answering")
    confidence: int = Field(..., ge=1, le=5, description="Learner self-reported confidence from 1 (very unsure) to 5 (very sure)")
    attempt_type: str = Field(default="practice")


class AttemptResponse(BaseModel):
    id: int
    user_id: int
    question_id: int
    selected_option: str
    is_correct: bool
    correct_option: str
    explanation: Optional[str] = None
    response_time_seconds: float
    confidence: int
    attempt_type: str
    attempted_at: datetime
    updated_risk_score: Optional[float] = None
    updated_recall_prob: Optional[float] = None
    model_config = ConfigDict(from_attributes=True)
