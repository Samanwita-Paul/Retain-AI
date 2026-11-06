"""Prediction and Revision Queue schemas."""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class PredictionResponse(BaseModel):
    id: int
    user_id: int
    concept_id: int
    predicted_at: datetime
    risk_score: float
    recall_probability: float
    model_name: str
    model_version: str
    target_horizon_hours: float
    model_config = ConfigDict(from_attributes=True)


class RevisionQueueItem(BaseModel):
    concept_id: int
    concept_name: str
    subject_name: str
    difficulty_level: int
    risk_score: Optional[float] = None
    recall_probability: Optional[float] = None
    risk_band: str  # "Higher risk", "Moderate risk", "Lower risk", "Insufficient data"
    risk_explanation: str
    last_studied_at: Optional[datetime] = None
    last_revised_at: Optional[datetime] = None
    attempt_count: int
    accuracy: Optional[float] = None
    has_pending_recall: bool = False
    pending_recall_id: Optional[int] = None
