"""
Revision Queue Ranking Service.
Ranks all concepts for a student by descending forgetting risk.
Handles insufficient history explicitly.
"""
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from app.models import Concept, Subject, Attempt, RevisionSession, RecallTest
from app.services.features import extract_concept_features
from app.services.scoring import calculate_baseline_risk


def get_user_revision_queue(db: Session, user_id: int) -> List[Dict[str, Any]]:
    """
    Generate ranked revision queue items for a user.
    Concepts with highest forgetting risk appear at the top.
    Concepts with insufficient history appear at the bottom with a clear prompt to take initial quiz.
    """
    now = datetime.now(timezone.utc)
    concepts = db.query(Concept).filter(Concept.is_active == True).all()

    queue_items = []

    for c in concepts:
        subject = db.query(Subject).filter(Subject.id == c.subject_id).first()
        features = extract_concept_features(db, user_id, c.id, as_of_time=now)
        risk_score, recall_prob, risk_band, risk_explanation = calculate_baseline_risk(features)

        # Check latest attempt date
        last_attempt = (
            db.query(Attempt)
            .join(Concept, Attempt.question_id == Concept.id, isouter=True)  # or join question
            .filter(Attempt.user_id == user_id)
            .order_by(Attempt.attempted_at.desc())
            .first()
        )

        # Check if there is an uncompleted pending recall test
        pending_recall = (
            db.query(RecallTest)
            .filter(
                RecallTest.user_id == user_id,
                RecallTest.concept_id == c.id,
                RecallTest.completed_at.is_(None)
            )
            .first()
        )

        item = {
            "concept_id": c.id,
            "concept_name": c.name,
            "subject_name": subject.name if subject else "General",
            "difficulty_level": c.difficulty_level,
            "risk_score": risk_score,
            "recall_probability": recall_prob,
            "risk_band": risk_band,
            "risk_explanation": risk_explanation,
            "last_studied_at": None,
            "last_revised_at": None,
            "attempt_count": features["attempt_count"],
            "accuracy": features["accuracy"],
            "has_pending_recall": pending_recall is not None,
            "pending_recall_id": pending_recall.id if pending_recall else None,
        }
        queue_items.append(item)

    # Sort logic:
    # 1. Has risk_score: sort descending by risk_score (highest risk first)
    # 2. No risk_score ("Insufficient data"): placed at the bottom
    queue_items.sort(
        key=lambda x: (
            0 if x["risk_score"] is not None else 1,
            -(x["risk_score"] or 0.0)
        )
    )

    return queue_items
