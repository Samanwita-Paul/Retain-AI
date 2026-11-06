"""Revision Session validation schemas."""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict


class RevisionStart(BaseModel):
    concept_id: int
    revision_type: str = Field(default="concept_review")
    notes: Optional[str] = None


class RevisionComplete(BaseModel):
    duration_seconds: float = Field(..., ge=0.0, description="Completed revision duration in seconds")
    notes: Optional[str] = None


class RevisionSessionResponse(BaseModel):
    id: int
    user_id: int
    concept_id: int
    concept_name: Optional[str] = None
    started_at: datetime
    completed_at: Optional[datetime] = None
    duration_seconds: float
    revision_type: str
    notes: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)
