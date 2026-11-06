"""SQLAlchemy Attempt model."""
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, Float, DateTime, ForeignKey, CheckConstraint
from sqlalchemy.orm import relationship
from app.database import Base


class Attempt(Base):
    __tablename__ = "attempts"
    __table_args__ = (
        CheckConstraint("confidence >= 1 AND confidence <= 5", name="check_confidence_range"),
        CheckConstraint("response_time_seconds >= 0", name="check_response_time_non_negative"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    question_id = Column(Integer, ForeignKey("questions.id", ondelete="CASCADE"), nullable=False, index=True)
    selected_option = Column(String(1), nullable=False)  # "A", "B", "C", "D"
    is_correct = Column(Boolean, nullable=False)  # Computed by backend
    response_time_seconds = Column(Float, nullable=False)
    confidence = Column(Integer, nullable=False)  # 1 (very unsure) to 5 (very sure)
    attempt_type = Column(String(50), default="practice", nullable=False)  # "practice", "revision_check", "delayed_recall"
    attempted_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False, index=True)

    # Relationships
    user = relationship("User", back_populates="attempts")
    question = relationship("Question", back_populates="attempts")

