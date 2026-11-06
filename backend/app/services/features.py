"""
Historical feature engineering service for Retain-AI.
Strictly calculates features from events AT OR BEFORE prediction timestamp T.
Prevents data leakage by excluding all future attempts, revisions, and delayed recall results.
"""
from datetime import datetime, timezone
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models import Attempt, RevisionSession, Question, Concept


def extract_concept_features(
    db: Session,
    user_id: int,
    concept_id: int,
    as_of_time: Optional[datetime] = None
) -> Dict[str, Any]:
    """
    Extract feature dictionary for a given (user, concept) strictly before as_of_time T.
    Returns None values for unobserved histories rather than arbitrary defaults.
    """
    if as_of_time is None:
        as_of_time = datetime.now(timezone.utc)
    elif as_of_time.tzinfo is None:
        as_of_time = as_of_time.replace(tzinfo=timezone.utc)

    # 1. Concept metadata
    concept = db.query(Concept).filter(Concept.id == concept_id).first()
    concept_difficulty = float(concept.difficulty_level) if concept else 1.0

    # 2. Historical attempts for this concept before as_of_time
    attempts = (
        db.query(Attempt)
        .join(Question, Attempt.question_id == Question.id)
        .filter(
            Attempt.user_id == user_id,
            Question.concept_id == concept_id,
            Attempt.attempted_at <= as_of_time
        )
        .order_by(Attempt.attempted_at.asc())
        .all()
    )

    attempt_count = len(attempts)

    # 3. Completed revisions before as_of_time
    revisions = (
        db.query(RevisionSession)
        .filter(
            RevisionSession.user_id == user_id,
            RevisionSession.concept_id == concept_id,
            RevisionSession.completed_at.isnot(None),
            RevisionSession.completed_at <= as_of_time
        )
        .order_by(RevisionSession.completed_at.asc())
        .all()
    )
    revision_count = len(revisions)

    # If learner has zero history on this concept
    if attempt_count == 0 and revision_count == 0:
        return {
            "has_history": False,
            "attempt_count": 0,
            "revision_count": 0,
            "time_since_last_attempt_hours": None,
            "time_since_revision_hours": None,
            "accuracy": None,
            "recent_accuracy": None,
            "recent_error_rate": None,
            "response_time_mean": None,
            "confidence_mean": None,
            "confidence_accuracy_gap": None,
            "correct_streak": 0,
            "concept_difficulty": concept_difficulty,
            "effective_elapsed_hours": None,
        }

    # Time since last attempt
    time_since_last_attempt_hours: Optional[float] = None
    if attempts:
        last_attempt_time = attempts[-1].attempted_at
        if last_attempt_time.tzinfo is None:
            last_attempt_time = last_attempt_time.replace(tzinfo=timezone.utc)
        delta_seconds = (as_of_time - last_attempt_time).total_seconds()
        time_since_last_attempt_hours = max(0.0, delta_seconds / 3600.0)

    # Time since last completed revision
    time_since_revision_hours: Optional[float] = None
    if revisions:
        last_revision_time = revisions[-1].completed_at
        if last_revision_time.tzinfo is None:
            last_revision_time = last_revision_time.replace(tzinfo=timezone.utc)
        delta_rev_seconds = (as_of_time - last_revision_time).total_seconds()
        time_since_revision_hours = max(0.0, delta_rev_seconds / 3600.0)

    # Accuracy calculations
    accuracy: Optional[float] = None
    recent_accuracy: Optional[float] = None
    recent_error_rate: Optional[float] = None
    response_time_mean: Optional[float] = None
    confidence_mean: Optional[float] = None
    confidence_accuracy_gap: Optional[float] = None
    correct_streak = 0

    if attempt_count > 0:
        correct_count = sum(1 for a in attempts if a.is_correct)
        accuracy = round(correct_count / attempt_count, 4)

        # Recent attempts (last 5 or all if < 5)
        recent_window = attempts[-5:]
        recent_correct = sum(1 for a in recent_window if a.is_correct)
        recent_accuracy = round(recent_correct / len(recent_window), 4)
        recent_error_rate = round(1.0 - recent_accuracy, 4)

        # Means
        response_time_mean = round(sum(a.response_time_seconds for a in attempts) / attempt_count, 2)
        confidence_mean = round(sum(a.confidence for a in attempts) / attempt_count, 2)

        # Gap between normalized confidence (1-5 scaled to 0-1) and observed accuracy
        normalized_conf = (confidence_mean - 1.0) / 4.0 if confidence_mean else 0.5
        confidence_accuracy_gap = round(normalized_conf - accuracy, 4)

        # Calculate streak from the latest attempts backwards
        for a in reversed(attempts):
            if a.is_correct:
                correct_streak += 1
            else:
                break

    # Determine effective elapsed hours for the forgetting curve:
    # Most recent learning or revision interaction timestamp
    candidate_deltas = [d for d in [time_since_revision_hours, time_since_last_attempt_hours] if d is not None]
    effective_elapsed_hours = min(candidate_deltas) if candidate_deltas else None

    return {
        "has_history": True,
        "attempt_count": attempt_count,
        "revision_count": revision_count,
        "time_since_last_attempt_hours": time_since_last_attempt_hours,
        "time_since_revision_hours": time_since_revision_hours,
        "accuracy": accuracy,
        "recent_accuracy": recent_accuracy,
        "recent_error_rate": recent_error_rate,
        "response_time_mean": response_time_mean,
        "confidence_mean": confidence_mean,
        "confidence_accuracy_gap": confidence_accuracy_gap,
        "correct_streak": correct_streak,
        "concept_difficulty": concept_difficulty,
        "effective_elapsed_hours": effective_elapsed_hours,
    }

