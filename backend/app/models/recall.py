"""SQLAlchemy RecallTest model."""
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, Float, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from app.database import Base


class RecallTest(Base):
    __tablename__ = "recall_tests"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    concept_id = Column(Integer, ForeignKey("concepts.id", ondelete="CASCADE"), nullable=False, index=True)
    scheduled_for = Column(DateTime(timezone=True), nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    score = Column(Float, nullable=True)  # Fraction 0.0 to 1.0
    total_questions = Column(Integer, default=0, nullable=False)
    recalled = Column(Boolean, nullable=True)  # True if score >= threshold, False if forgotten
    delay_hours = Column(Float, nullable=True)  # Actual elapsed hours from baseline/revision event to test
    linked_prediction_id = Column(Integer, ForeignKey("predictions.id", ondelete="SET NULL"), nullable=True, index=True)

    # Relationships
    user = relationship("User", back_populates="recall_tests")
    concept = relationship("Concept", back_populates="recall_tests")
    prediction = relationship("Prediction", back_populates="recall_tests")

