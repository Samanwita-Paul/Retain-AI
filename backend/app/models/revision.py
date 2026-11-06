"""SQLAlchemy RevisionSession model."""
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, CheckConstraint
from sqlalchemy.orm import relationship
from app.database import Base


class RevisionSession(Base):
    __tablename__ = "revision_sessions"
    __table_args__ = (
        CheckConstraint("duration_seconds >= 0", name="check_duration_non_negative"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    concept_id = Column(Integer, ForeignKey("concepts.id", ondelete="CASCADE"), nullable=False, index=True)
    started_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    duration_seconds = Column(Float, default=0.0, nullable=False)
    revision_type = Column(String(50), default="concept_review", nullable=False)  # "concept_review", "flashcards", "practice_problems"
    notes = Column(Text, nullable=True)

    # Relationships
    user = relationship("User", back_populates="revision_sessions")
    concept = relationship("Concept", back_populates="revision_sessions")

