"""SQLAlchemy Prediction model."""
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, CheckConstraint
from sqlalchemy.orm import relationship
from app.database import Base


class Prediction(Base):
    __tablename__ = "predictions"
    __table_args__ = (
        CheckConstraint("risk_score >= 0.0 AND risk_score <= 1.0", name="check_risk_score_range"),
        CheckConstraint("recall_probability >= 0.0 AND recall_probability <= 1.0", name="check_recall_prob_range"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    concept_id = Column(Integer, ForeignKey("concepts.id", ondelete="CASCADE"), nullable=False, index=True)
    predicted_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False, index=True)
    risk_score = Column(Float, nullable=False)  # 0.0 (low risk) to 1.0 (high risk)
    recall_probability = Column(Float, nullable=False)  # 1.0 - risk_score
    model_name = Column(String(100), nullable=False)  # "half_life_baseline", "logistic_regression", "random_forest"
    model_version = Column(String(50), nullable=False)  # e.g. "v1.0.0-baseline"
    feature_snapshot_json = Column(Text, nullable=False)  # JSON representation of features available at prediction time
    target_horizon_hours = Column(Float, default=72.0, nullable=False)

    # Relationships
    user = relationship("User", back_populates="predictions")
    concept = relationship("Concept", back_populates="predictions")
    recall_tests = relationship("RecallTest", back_populates="prediction")

