"""Subjects and Concepts validation schemas."""
from typing import Optional, List
from pydantic import BaseModel, ConfigDict


class ConceptResponse(BaseModel):
    id: int
    subject_id: int
    name: str
    description: Optional[str] = None
    difficulty_level: int
    question_count: int = 0
    risk_score: Optional[float] = None
    recall_probability: Optional[float] = None
    risk_band: Optional[str] = None
    last_activity_at: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class SubjectResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    concepts: List[ConceptResponse] = []
    model_config = ConfigDict(from_attributes=True)
