"""Pydantic schemas for Personalised AI Revision Coach."""
from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field, ConfigDict


class AICoachSessionCreate(BaseModel):
    concept_id: int = Field(..., description="Target academic concept ID")
    session_mode: Optional[str] = Field("interactive_coaching", description="Mode: 'concept_explanation', 'practice_questions', or 'interactive_coaching'")
    difficulty_preference: Optional[str] = Field("intermediate", description="'easy', 'intermediate', or 'advanced'")
    explanation_style: Optional[str] = Field("simple", description="'simple', 'step_by_step', 'example_based', 'formulas', 'common_mistakes', 'quick_revision'")
    learning_notes: Optional[str] = Field(None, description="Optional notes or questions the student brings into the session")


class AICoachMessageCreate(BaseModel):
    message: str = Field(..., description="Student input or prompt")
    interaction_type: Optional[str] = Field("user_message", description="Type: 'user_message', 'explain_concept', 'request_hint', 'simplify', 'request_example', 'explain_mistake', 'change_difficulty'")
    explanation_style: Optional[str] = Field(None, description="Optional style override for concept explanations")
    target_difficulty: Optional[str] = Field(None, description="Optional difficulty adjustment ('easy', 'intermediate', 'advanced')")


class AIPracticeGenerateRequest(BaseModel):
    difficulty: Optional[str] = Field(None, description="Target difficulty for generated practice question")


class AIPracticeAnswerSubmit(BaseModel):
    question_id: int = Field(..., description="ID of AI practice question being answered")
    answer: str = Field(..., description="Student selected option, e.g. 'A', 'B', 'C', 'D'")
    confidence: Optional[int] = Field(None, ge=1, le=5, description="Self-reported confidence: 1 (not at all) to 5 (completely)")


class AIPracticeQuestionResponse(BaseModel):
    id: int
    session_id: int
    question_order: int
    difficulty: str
    prompt: str
    option_a: Optional[str] = None
    option_b: Optional[str] = None
    option_c: Optional[str] = None
    option_d: Optional[str] = None
    hint: Optional[str] = None
    student_answer: Optional[str] = None
    student_confidence: Optional[int] = None
    is_correct: Optional[bool] = None
    feedback: Optional[str] = None
    answered_at: Optional[datetime] = None
    # Reveal explanation and misconception only after question is answered
    explanation: Optional[str] = None
    misconception_analysis: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class AICoachMessageResponse(BaseModel):
    id: int
    session_id: int
    sender: str
    interaction_type: str
    content: str
    metadata_json: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AICoachSessionComplete(BaseModel):
    notes: Optional[str] = Field(None, description="Final student reflection or notes")
    duration_seconds: Optional[float] = Field(0.0, ge=0.0, description="Active session duration in seconds")


class AICoachSessionResponse(BaseModel):
    id: int
    user_id: int
    concept_id: int
    concept_name: str
    subject_name: str
    session_mode: str
    difficulty_level: str
    explanation_style: str
    status: str
    model_name: str
    summary: Optional[str] = None
    notes: Optional[str] = None
    duration_seconds: float
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime] = None
    context_snapshot: Optional[Dict[str, Any]] = None
    messages: List[AICoachMessageResponse] = []
    practice_questions: List[AIPracticeQuestionResponse] = []

    model_config = ConfigDict(from_attributes=True)


class AICoachSessionListItem(BaseModel):
    id: int
    concept_id: int
    concept_name: str
    subject_name: str
    session_mode: str
    difficulty_level: str
    status: str
    created_at: datetime
    completed_at: Optional[datetime] = None
    duration_seconds: float
    total_practice_questions: int
    correct_practice_questions: int

    model_config = ConfigDict(from_attributes=True)
