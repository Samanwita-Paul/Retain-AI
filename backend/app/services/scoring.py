"""
Scoring and Forgetting Risk Calculation Service.
Implements the mathematical half-life baseline forgetting model:
    P(recall) = 2^(-Δ / H)
    Risk = 1 - P(recall)
Where Δ is elapsed time since the latest learning/revision event and H is memory half-life.
"""
import json
import math
from datetime import datetime, timezone
from typing import Dict, Any, Tuple, Optional
from sqlalchemy.orm import Session
from app.config import settings
from app.models import Prediction
from app.services.features import extract_concept_features


def calculate_baseline_risk(
    features: Dict[str, Any],
    base_half_life_hours: float = settings.DEFAULT_HALF_LIFE_HOURS
) -> Tuple[Optional[float], Optional[float], str, str]:
    """
    Calculate recall probability, forgetting risk score, risk band, and risk explanation.
    Returns:
        (risk_score, recall_probability, risk_band, explanation)
    """
    if not features.get("has_history") or features.get("effective_elapsed_hours") is None:
        return (
            None,
            None,
            "Insufficient data",
            "No historical practice attempts or revision sessions recorded for this concept yet."
        )

    delta_hours = features["effective_elapsed_hours"]
    accuracy = features.get("accuracy") if features.get("accuracy") is not None else 0.5
    streak = features.get("correct_streak", 0)
    conf_mean = features.get("confidence_mean") or 3.0

    # Adjust half-life based on demonstrated student performance
    # Stronger mastery and consistency prolongs half-life; low accuracy and high errors shorten it
    mastery_multiplier = 0.5 + accuracy  # [0.5, 1.5]
    streak_bonus = min(0.5, 0.05 * streak)
    conf_multiplier = 0.8 + (conf_mean / 5.0) * 0.4  # [0.88, 1.2]

    effective_h = max(12.0, min(336.0, base_half_life_hours * mastery_multiplier * (1.0 + streak_bonus) * conf_multiplier))

    # Transparent exponential half-life decay formula:
    # P(recall) = 2^(-Δ / H) = exp(-ln(2) * Δ / H)
    exponent = -(delta_hours / effective_h)
    recall_probability = math.pow(2.0, exponent)
    recall_probability = max(0.0, min(1.0, recall_probability))
    risk_score = round(1.0 - recall_probability, 4)
    recall_probability = round(recall_probability, 4)

    # Risk bands as specified in Section 9
    if risk_score >= 0.70:
        band = "Higher risk"
        explanation = (
            f"{delta_hours:.1f} hours elapsed since last interaction. "
            f"Estimated recall probability is {recall_probability * 100:.1f}%. Immediate revision recommended."
        )
    elif risk_score >= 0.40:
        band = "Moderate risk"
        explanation = (
            f"{delta_hours:.1f} hours elapsed. "
            f"Estimated recall probability is {recall_probability * 100:.1f}%. Schedule revision soon."
        )
    else:
        band = "Lower risk"
        explanation = (
            f"Recent interaction ({delta_hours:.1f}h ago) with {accuracy * 100:.0f}% accuracy. "
            f"High recall probability ({recall_probability * 100:.1f}%)."
        )

    return risk_score, recall_probability, band, explanation


def generate_and_store_prediction(
    db: Session,
    user_id: int,
    concept_id: int,
    target_horizon_hours: float = 72.0,
    model_name: str = "half_life_baseline",
    model_version: str = "v1.0.0-baseline",
    as_of_time: Optional[datetime] = None
) -> Optional[Prediction]:
    """
    Extract features, evaluate forgetting risk, and persist an auditable Prediction row.
    """
    if as_of_time is None:
        as_of_time = datetime.now(timezone.utc)

    features = extract_concept_features(db, user_id, concept_id, as_of_time=as_of_time)
    risk_score, recall_prob, _, _ = calculate_baseline_risk(features)

    if risk_score is None:
        # Cannot make prediction without history
        return None

    # Sanitize features snapshot for JSON storage (datetimes already converted to hours/floats)
    feature_snapshot = {k: v for k, v in features.items() if not isinstance(v, datetime)}

    pred = Prediction(
        user_id=user_id,
        concept_id=concept_id,
        predicted_at=as_of_time,
        risk_score=risk_score,
        recall_probability=recall_prob,
        model_name=model_name,
        model_version=model_version,
        feature_snapshot_json=json.dumps(feature_snapshot),
        target_horizon_hours=target_horizon_hours
    )
    db.add(pred)
    db.commit()
    db.refresh(pred)
    return pred

