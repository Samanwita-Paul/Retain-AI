"""SQLAlchemy models for Personalised AI Revision Coach."""
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, Boolean, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class AIRevisionSession(Base):
    """Persistent tracking of AI-guided revision and tutoring sessions."""
    __tablename__ = "ai_revision_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    concept_id = Column(Integer, ForeignKey("concepts.id", ondelete="CASCADE"), nullable=False, index=True)
    session_mode = Column(String(50), default="interactive_coaching", nullable=False)  # "concept_explanation", "practice_questions", "interactive_coaching"
    difficulty_level = Column(String(20), default="intermediate", nullable=False)  # "easy", "intermediate", "advanced"
    explanation_style = Column(String(50), default="simple", nullable=False)  # "simple", "step_by_step", "example_based", "formulas", "common_mistakes", "quick_revision"
    status = Column(String(20), default="active", nullable=False)  # "active", "completed"
    model_name = Column(String(100), default="gemma-4-26b-a4b-it", nullable=False)
    context_snapshot_json = Column(Text, nullable=True)  # Snapshot of student history at session start
    summary = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    duration_seconds = Column(Float, default=0.0, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    linked_revision_id = Column(Integer, ForeignKey("revision_sessions.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    user = relationship("User", back_populates="ai_revision_sessions")
    concept = relationship("Concept", back_populates="ai_revision_sessions")
    linked_revision = relationship("RevisionSession")
    messages = relationship("AIRevisionMessage", back_populates="session", cascade="all, delete-orphan", order_by="AIRevisionMessage.id.asc()")
    practice_questions = relationship("AIPracticeQuestion", back_populates="session", cascade="all, delete-orphan", order_by="AIPracticeQuestion.question_order.asc()")


class AIRevisionMessage(Base):
    """Message turns between student and AI Coach within a revision session."""
    __tablename__ = "ai_revision_messages"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("ai_revision_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    sender = Column(String(20), nullable=False)  # "user", "ai", "system"
    interaction_type = Column(String(50), nullable=False)  # "greeting", "explanation", "question", "answer_eval", "hint", "simplification", "user_message"
    content = Column(Text, nullable=False)
    metadata_json = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False, index=True)

    # Relationships
    session = relationship("AIRevisionSession", back_populates="messages")


class AIPracticeQuestion(Base):
    """AI-generated practice questions and student evaluations.
    Isolated from official delayed-recall question bank to preserve research integrity.
    """
    __tablename__ = "ai_practice_questions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("ai_revision_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    question_order = Column(Integer, nullable=False, default=1)
    difficulty = Column(String(20), default="intermediate", nullable=False)  # "easy", "intermediate", "advanced"
    prompt = Column(Text, nullable=False)
    option_a = Column(Text, nullable=True)
    option_b = Column(Text, nullable=True)
    option_c = Column(Text, nullable=True)
    option_d = Column(Text, nullable=True)
    correct_option = Column(String(20), nullable=False)  # "A", "B", "C", "D"
    explanation = Column(Text, nullable=True)
    hint = Column(Text, nullable=True)
    misconception_analysis = Column(Text, nullable=True)
    student_answer = Column(String(50), nullable=True)
    student_confidence = Column(Integer, nullable=True)  # 1 (not confident) to 5 (completely confident)
    is_correct = Column(Boolean, nullable=True)
    feedback = Column(Text, nullable=True)
    answered_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    session = relationship("AIRevisionSession", back_populates="practice_questions")
