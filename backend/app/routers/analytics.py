"""Analytics and Empirical Evaluation endpoints."""
import math
from typing import List, Dict, Any
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import Attempt, RevisionSession, RecallTest, Prediction, Concept, Question, Subject, User
from app.services.features import extract_concept_features
from app.services.scoring import calculate_baseline_risk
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
    recall_probs = []

    for c in concepts:
        latest_pred = (
            db.query(Prediction)
            .filter(Prediction.user_id == current_user.id, Prediction.concept_id == c.id)
            .order_by(Prediction.predicted_at.desc())
            .first()
        )
        if latest_pred and latest_pred.recall_probability is not None:
            recall_probs.append(latest_pred.recall_probability)
            if latest_pred.risk_score >= 0.70:
                high_risk += 1
            elif latest_pred.risk_score >= 0.40:
                mod_risk += 1
            else:
                low_risk += 1
        else:
            try:
                features = extract_concept_features(db, current_user.id, c.id)
                risk_score, recall_prob, _, _ = calculate_baseline_risk(features)
                if recall_prob is not None:
                    recall_probs.append(recall_prob)
                if risk_score is not None:
                    if risk_score >= 0.70:
                        high_risk += 1
                    elif risk_score >= 0.40:
                        mod_risk += 1
                    else:
                        low_risk += 1
            except Exception:
                pass

    valid_probs = [p for p in recall_probs if p is not None]
    daily_retention = (
        round(sum(valid_probs) / len(valid_probs), 4)
        if valid_probs
        else (overall_accuracy if overall_accuracy > 0 else 0.85)
    )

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
        "daily_retention_rate": daily_retention,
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


@router.get("/recent-activity")
def get_recent_activity(
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve real timeline of recent student activities (quiz attempts, revision sessions, recall tests).
    """
    activities = []

    # 1. Recent attempts
    attempts = (
        db.query(Attempt)
        .filter(Attempt.user_id == current_user.id)
        .order_by(Attempt.attempted_at.desc())
        .limit(limit)
        .all()
    )
    for a in attempts:
        q = db.query(Question).filter(Question.id == a.question_id).first()
        c = db.query(Concept).filter(Concept.id == q.concept_id).first() if q else None
        s = db.query(Subject).filter(Subject.id == c.subject_id).first() if c else None
        activities.append({
            "id": f"att-{a.id}",
            "type": "quiz",
            "title": f"Quiz attempt: {c.name if c else 'Practice Question'}",
            "concept_name": c.name if c else "Concept",
            "subject_name": s.name if s else "General",
            "timestamp": a.attempted_at.isoformat() if a.attempted_at else None,
            "detail": f"{'Correct' if a.is_correct else 'Incorrect'} · {a.response_time_seconds:.0f}s (Conf: {a.confidence}/5)",
            "status": "correct" if a.is_correct else "incorrect",
            "score_pct": 100 if a.is_correct else 0,
        })

    # 2. Recent completed revision sessions
    revisions = (
        db.query(RevisionSession)
        .filter(RevisionSession.user_id == current_user.id, RevisionSession.completed_at.isnot(None))
        .order_by(RevisionSession.completed_at.desc())
        .limit(limit)
        .all()
    )
    for r in revisions:
        c = db.query(Concept).filter(Concept.id == r.concept_id).first()
        s = db.query(Subject).filter(Subject.id == c.subject_id).first() if c else None
        dur_mins = max(1, round(r.duration_seconds / 60.0))
        activities.append({
            "id": f"rev-{r.id}",
            "type": "revision",
            "title": f"Revision completed: {c.name if c else 'Concept'}",
            "concept_name": c.name if c else "Concept",
            "subject_name": s.name if s else "General",
            "timestamp": r.completed_at.isoformat() if r.completed_at else None,
            "detail": f"{dur_mins} mins · Spaced recalibration",
            "status": "completed",
            "score_pct": None,
        })

    # 3. Recent completed recall tests
    recalls = (
        db.query(RecallTest)
        .filter(RecallTest.user_id == current_user.id, RecallTest.completed_at.isnot(None))
        .order_by(RecallTest.completed_at.desc())
        .limit(limit)
        .all()
    )
    for rc in recalls:
        c = db.query(Concept).filter(Concept.id == rc.concept_id).first()
        s = db.query(Subject).filter(Subject.id == c.subject_id).first() if c else None
        pct = round((rc.score or 0.0) * 100)
        activities.append({
            "id": f"rec-{rc.id}",
            "type": "recall",
            "title": f"Delayed recall test: {c.name if c else 'Concept'}",
            "concept_name": c.name if c else "Concept",
            "subject_name": s.name if s else "General",
            "timestamp": rc.completed_at.isoformat() if rc.completed_at else None,
            "detail": f"Score: {pct}% · {'Retained' if rc.recalled else 'Decayed'}",
            "status": "retained" if rc.recalled else "decayed",
            "score_pct": pct,
        })

    # Sort all by timestamp descending
    activities.sort(key=lambda x: x["timestamp"] or "", reverse=True)
    return activities[:limit]

