"""Analytics and Evaluation validation schemas."""
from typing import Optional, List, Dict, Any
from pydantic import BaseModel


class AnalyticsSummary(BaseModel):
    total_attempts: int
    overall_accuracy: float
    total_revisions: int
    total_revision_minutes: float
    average_confidence: float
    concepts_tracked: int
    concepts_high_risk: int
    concepts_moderate_risk: int
    concepts_low_risk: int
    daily_retention_rate: Optional[float] = None


class RetentionCurvePoint(BaseModel):
    elapsed_hours: float
    predicted_recall_prob: float
    actual_recalled: Optional[bool] = None
    concept_name: str
    event_label: str


class CalibrationPoint(BaseModel):
    confidence_level: int
    mean_confidence_normalized: float
    observed_accuracy: float
    attempt_count: int


class PredictionVsOutcomeItem(BaseModel):
    recall_test_id: int
    concept_name: str
    predicted_risk: float
    predicted_recall_prob: float
    actual_score: float
    recalled: bool
    delay_hours: float
    outcome_match: bool  # True if predicted risk > 0.5 and recalled == False, or predicted risk <= 0.5 and recalled == True


class ModelEvaluationMetrics(BaseModel):
    total_evaluated_tests: int
    brier_score: Optional[float] = None
    accuracy: Optional[float] = None
    baseline_brier_score: Optional[float] = None
    sample_size_note: str

