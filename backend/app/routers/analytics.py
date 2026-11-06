"""Analytics and Empirical Evaluation endpoints."""
import math
from typing import List, Dict, Any
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import Attempt, RevisionSession, RecallTest, Prediction, Concept, User
from app.schemas.analytics import (
    AnalyticsSummary, RetentionCurvePoint, CalibrationPoint,
    PredictionVsOutcomeItem, ModelEvaluationMetrics
)
from app.routers.deps import get_current_user

router = APIRouter(prefix="/analytics", tags=["Analytics & Evaluation"])


@router.get("/summary", response_model=AnalyticsSummary)
def get_analytics_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Aggregate learning metrics, accuracy, revision time, and risk distribution."""
    # Attempts & Accuracy
    attempts = db.query(Attempt).filter(Attempt.user_id == current_user.id).all()
    total_attempts = len(attempts)
    correct_count = sum(1 for a in attempts if a.is_correct)
    overall_accuracy = round(correct_count / total_attempts, 4) if total_attempts > 0 else 0.0

    # Confidence
    avg_conf = (
        round(sum(a.confidence for a in attempts) / total_attempts, 2)
        if total_attempts > 0 else 0.0
    )

    # Revisions
    revisions = (
        db.query(RevisionSession)
        .filter(RevisionSession.user_id == current_user.id, RevisionSession.completed_at.isnot(None))
        .all()
    )
    total_revisions = len(revisions)
    total_duration_minutes = round(sum(r.duration_seconds for r in revisions) / 60.0, 1)

    # Active concept risk scores
    concepts = db.query(Concept).filter(Concept.is_active == True).all()
    concepts_tracked = len(concepts)

    # Check latest prediction per concept for this user
    high_risk = 0
    mod_risk = 0
    low_risk = 0

    for c in concepts:
        latest_pred = (
            db.query(Prediction)
            .filter(Prediction.user_id == current_user.id, Prediction.concept_id == c.id)
            .order_by(Prediction.predicted_at.desc())
            .first()
        )
        if latest_pred:
            if latest_pred.risk_score >= 0.70:
                high_risk += 1
            elif latest_pred.risk_score >= 0.40:
                mod_risk += 1
            else:
                low_risk += 1

    return {
        "total_attempts": total_attempts,
        "overall_accuracy": overall_accuracy,
        "total_revisions": total_revisions,
        "total_revision_minutes": total_duration_minutes,
        "average_confidence": avg_conf,
        "concepts_tracked": concepts_tracked,
        "concepts_high_risk": high_risk,
        "concepts_moderate_risk": mod_risk,
        "concepts_low_risk": low_risk,
    }


@router.get("/retention-curve", response_model=List[RetentionCurvePoint])
def get_retention_curve(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Generate retention curve comparison:
    Theoretical half-life decay curve vs empirical delayed-recall outcomes.
    """
    points: List[RetentionCurvePoint] = []

    # 1. Theoretical half-life curve points (H = 72h)
    h = 72.0
    for elapsed in [0.0, 12.0, 24.0, 36.0, 48.0, 72.0, 96.0, 120.0, 144.0, 168.0]:
        predicted_p = round(math.pow(2.0, -(elapsed / h)), 4)
        points.append(
            RetentionCurvePoint(
                elapsed_hours=elapsed,
                predicted_recall_prob=predicted_p,
                actual_recalled=None,
                concept_name="Theoretical Half-Life Baseline",
                event_label="Baseline Curve"
            )
        )

    # 2. Empirical delayed recall outcomes
    completed_tests = (
        db.query(RecallTest)
        .filter(RecallTest.user_id == current_user.id, RecallTest.completed_at.isnot(None))
        .all()
    )

    for t in completed_tests:
        concept = db.query(Concept).filter(Concept.id == t.concept_id).first()
        c_name = concept.name if concept else "Concept"
        pred = db.query(Prediction).filter(Prediction.id == t.linked_prediction_id).first() if t.linked_prediction_id else None

        points.append(
            RetentionCurvePoint(
                elapsed_hours=t.delay_hours or 0.0,
                predicted_recall_prob=pred.recall_probability if pred else 0.5,
                actual_recalled=t.recalled,
                concept_name=c_name,
                event_label=f"Actual Recall Test ({c_name})"
            )
        )

    return points


@router.get("/calibration", response_model=List[CalibrationPoint])
def get_confidence_calibration(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Compute calibration curve:
    Compares learner self-reported confidence (1 to 5) with observed practice accuracy.
    """
    results: List[CalibrationPoint] = []

    for conf in range(1, 6):
        attempts = (
            db.query(Attempt)
            .filter(Attempt.user_id == current_user.id, Attempt.confidence == conf)
            .all()
        )
        count = len(attempts)
        if count > 0:
            correct_count = sum(1 for a in attempts if a.is_correct)
            obs_acc = round(correct_count / count, 4)
        else:
            obs_acc = 0.0

        results.append(
            CalibrationPoint(
                confidence_level=conf,
                mean_confidence_normalized=round((conf - 1) / 4.0, 2),
                observed_accuracy=obs_acc,
                attempt_count=count
            )
        )

    return results


@router.get("/prediction-vs-outcome", response_model=List[PredictionVsOutcomeItem])
def get_prediction_vs_outcome(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Compare prior forgetting risk predictions with subsequent delayed recall test results.
    """
    tests = (
        db.query(RecallTest)
        .filter(
            RecallTest.user_id == current_user.id,
            RecallTest.completed_at.isnot(None),
            RecallTest.linked_prediction_id.isnot(None)
        )
        .all()
    )

    items = []
    for t in tests:
        pred = db.query(Prediction).filter(Prediction.id == t.linked_prediction_id).first()
        concept = db.query(Concept).filter(Concept.id == t.concept_id).first()
        if pred and concept:
            # Check match: predicted high risk (>0.5) corresponds to forgotten (recalled == False)
            predicted_risk = pred.risk_score
            actual_recalled = bool(t.recalled)
            match = (predicted_risk >= 0.5 and not actual_recalled) or (predicted_risk < 0.5 and actual_recalled)

            items.append({
                "recall_test_id": t.id,
                "concept_name": concept.name,
                "predicted_risk": predicted_risk,
                "predicted_recall_prob": pred.recall_probability,
                "actual_score": t.score or 0.0,
                "recalled": actual_recalled,
                "delay_hours": t.delay_hours or 0.0,
                "outcome_match": match,
            })

    return items

