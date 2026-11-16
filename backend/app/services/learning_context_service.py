"""
Personalisation Engine: Student Learning History Context Service.
Extracts empirical learning performance, forgetting risk, revision history,
and delayed recall records for a student strictly before interaction time T.
Guarantees privacy by redacting student identifiers (name, email, credentials).
"""
import json
from datetime import datetime, timezone
from typing import Dict, Any, Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.models import (
    Concept,
    Subject,
    Attempt,
    Question,
    RevisionSession,
    Prediction,
    RecallTest,
)
from app.services.features import extract_concept_features
from app.services.scoring import calculate_baseline_risk


def build_student_learning_context(
    db: Session,
    user_id: int,
    concept_id: int,
    as_of_time: Optional[datetime] = None
) -> Dict[str, Any]:
    """
    Build a comprehensive, strictly historical learning context for the student and concept.
    Excludes all personally identifiable information (name, email, password, tokens).
    """
    if as_of_time is None:
        as_of_time = datetime.now(timezone.utc)
    elif as_of_time.tzinfo is None:
        as_of_time = as_of_time.replace(tzinfo=timezone.utc)

    # 1. Concept and Subject Information
    concept = db.query(Concept).filter(Concept.id == concept_id).first()
    if not concept:
        raise ValueError(f"Concept with ID {concept_id} not found.")

    subject = db.query(Subject).filter(Subject.id == concept.subject_id).first()
    subject_name = subject.name if subject else "General Academic"

    # 2. Performance Features using existing feature extraction service (strictly <= as_of_time)
    features = extract_concept_features(db, user_id, concept_id, as_of_time=as_of_time)

    # 3. Recent Mistakes / Incorrect attempts (up to 5 latest errors before as_of_time)
    recent_errors_query = (
        db.query(Attempt, Question)
        .join(Question, Attempt.question_id == Question.id)
        .filter(
            Attempt.user_id == user_id,
            Question.concept_id == concept_id,
            Attempt.is_correct == False,
            Attempt.attempted_at <= as_of_time,
        )
        .order_by(desc(Attempt.attempted_at))
        .limit(5)
        .all()
    )

    recent_mistakes: List[Dict[str, Any]] = []
    for att, q in recent_errors_query:
        recent_mistakes.append({
            "question_prompt": q.prompt[:160] + ("..." if len(q.prompt) > 160 else ""),
            "selected_option": att.selected_option,
            "correct_option": q.correct_option,
            "confidence_rating": att.confidence,
            "response_time_seconds": round(att.response_time_seconds, 1),
        })

    # 4. Revision Sessions history (strictly <= as_of_time)
    revisions = (
        db.query(RevisionSession)
        .filter(
            RevisionSession.user_id == user_id,
            RevisionSession.concept_id == concept_id,
            RevisionSession.completed_at.isnot(None),
            RevisionSession.completed_at <= as_of_time,
        )
        .order_by(desc(RevisionSession.completed_at))
        .all()
    )

    revision_count = len(revisions)
    last_revision_at = revisions[0].completed_at.isoformat() if revisions else None
    total_revision_seconds = sum(r.duration_seconds for r in revisions) if revisions else 0.0

    # 5. Forgetting Risk Information
    # Fetch most recent prediction record before as_of_time, or calculate on the fly
    latest_pred = (
        db.query(Prediction)
        .filter(
            Prediction.user_id == user_id,
            Prediction.concept_id == concept_id,
            Prediction.predicted_at <= as_of_time,
        )
        .order_by(desc(Prediction.predicted_at))
        .first()
    )

    if latest_pred:
        risk_score = latest_pred.risk_score
        recall_probability = latest_pred.recall_probability
        model_name = latest_pred.model_name
        model_version = latest_pred.model_version
        target_horizon_hours = latest_pred.target_horizon_hours
        predicted_at = latest_pred.predicted_at.isoformat()

        # Categorize risk band
        if risk_score >= 0.70:
            risk_band = "Higher risk"
            risk_explanation = "Elevated forgetting probability; immediate revision recommended."
        elif risk_score >= 0.40:
            risk_band = "Moderate risk"
            risk_explanation = "Decaying retention; revision suggested soon."
        else:
            risk_band = "Lower risk"
            risk_explanation = "Retention well maintained."
    else:
        calc_risk, calc_recall, band, expl = calculate_baseline_risk(features)
        risk_score = calc_risk
        recall_probability = calc_recall
        risk_band = band
        risk_explanation = expl
        model_name = "half_life_baseline"
        model_version = "v1.0.0-baseline"
        target_horizon_hours = 72.0
        predicted_at = as_of_time.isoformat()

    # 6. Delayed Recall History (strictly <= as_of_time)
    all_recalls = (
        db.query(RecallTest)
        .filter(
            RecallTest.user_id == user_id,
            RecallTest.concept_id == concept_id,
        )
        .all()
    )

    pending_recalls = [
        {
            "id": r.id,
            "scheduled_for": r.scheduled_for.isoformat(),
        }
        for r in all_recalls
        if r.completed_at is None
    ]

    completed_recalls = [
        {
            "id": r.id,
            "completed_at": r.completed_at.isoformat() if r.completed_at else None,
            "score": r.score,
            "recalled": r.recalled,
            "delay_hours": r.delay_hours,
        }
        for r in all_recalls
        if r.completed_at is not None and r.completed_at <= as_of_time
    ]

    has_history = features.get("has_history", False)

    context = {
        "student_identifier": f"learner_{user_id}",  # Internal pseudonymous label
        "subject": {
            "id": subject.id if subject else None,
            "name": subject_name,
        },
        "concept": {
            "id": concept.id,
            "name": concept.name,
            "description": concept.description or "Core academic concept.",
            "difficulty_level": concept.difficulty_level,
        },
        "has_learning_history": has_history,
        "performance": {
            "total_attempts": features.get("attempt_count", 0),
            "overall_accuracy": features.get("accuracy"),
            "recent_accuracy": features.get("recent_accuracy"),
            "recent_error_rate": features.get("recent_error_rate"),
            "mean_response_time_seconds": features.get("response_time_mean"),
            "mean_confidence_rating": features.get("confidence_mean"),
            "confidence_accuracy_gap": features.get("confidence_accuracy_gap"),
            "correct_streak": features.get("correct_streak", 0),
            "recent_mistakes": recent_mistakes,
        },
        "revision_history": {
            "total_revision_sessions": revision_count,
            "last_revision_at": last_revision_at,
            "time_since_revision_hours": features.get("time_since_revision_hours"),
            "total_revision_duration_seconds": total_revision_seconds,
        },
        "forgetting_risk": {
            "risk_score": risk_score,
            "recall_probability": recall_probability,
            "risk_band": risk_band,
            "risk_explanation": risk_explanation,
            "model_name": model_name,
            "model_version": model_version,
            "target_horizon_hours": target_horizon_hours,
            "as_of_time": predicted_at,
        },
        "delayed_recall": {
            "pending_count": len(pending_recalls),
            "pending_tests": pending_recalls,
            "completed_count": len(completed_recalls),
            "completed_tests": completed_recalls,
        },
    }

    return context


def format_context_for_llm_prompt(context: Dict[str, Any]) -> str:
    """
    Format student learning context into a clean, educational prompt section for Gemma 4.
    """
    concept_info = context["concept"]
    subject_info = context["subject"]
    perf = context["performance"]
    risk = context["forgetting_risk"]
    rev = context["revision_history"]
    recall = context["delayed_recall"]

    lines = [
        f"=== STUDENT LEARNING PROFILE & HISTORY (As of Current Session) ===",
        f"Subject: {subject_info['name']}",
        f"Concept: {concept_info['name']} (Curriculum Difficulty: Level {concept_info['difficulty_level']}/5)",
        f"Concept Overview: {concept_info['description']}",
    ]

    if not context.get("has_learning_history"):
        lines.append(
            "\n[Student Status]: This student is studying this concept for the first time or has no recorded practice history. "
            "Do NOT fabricate prior mistakes or performance. Begin with clear fundamentals and introduce foundational practice gently."
        )
        return "\n".join(lines)

    lines.append(f"\n[Cognitive Forgetting Risk Status]:")
    lines.append(f"- Risk Category: {risk['risk_band']}")
    if risk['risk_score'] is not None:
        lines.append(f"- Forgetting Risk Score: {risk['risk_score'] * 100:.1f}%")
        lines.append(f"- Estimated Recall Probability: {risk['recall_probability'] * 100:.1f}%")
    lines.append(f"- Cognitive Diagnosis: {risk['risk_explanation']}")

    lines.append(f"\n[Past Practice Performance]:")
    lines.append(f"- Total Past Attempts: {perf['total_attempts']}")
    if perf['overall_accuracy'] is not None:
        lines.append(f"- Overall Accuracy: {perf['overall_accuracy'] * 100:.1f}%")
    if perf['recent_accuracy'] is not None:
        lines.append(f"- Recent Accuracy (last 5): {perf['recent_accuracy'] * 100:.1f}%")
    if perf['mean_confidence_rating'] is not None:
        lines.append(f"- Average Self-Reported Confidence: {perf['mean_confidence_rating']:.1f} / 5.0")
    if perf['confidence_accuracy_gap'] is not None:
        gap = perf['confidence_accuracy_gap']
        if gap > 0.25:
            gap_note = "Overconfident relative to accuracy (potential misconceptions)"
        elif gap < -0.25:
            gap_note = "Underconfident relative to accuracy (demonstrates competence but lacks certainty)"
        else:
            gap_note = "Confidence is well-calibrated with actual performance"
        lines.append(f"- Confidence-Accuracy Calibration: {gap:+.2f} ({gap_note})")
    if perf['mean_response_time_seconds'] is not None:
        lines.append(f"- Mean Response Time: {perf['mean_response_time_seconds']:.1f} seconds")

    if perf.get("recent_mistakes"):
        lines.append(f"\n[Recent Specific Errors to Target]:")
        for idx, err in enumerate(perf["recent_mistakes"], 1):
            lines.append(
                f"  {idx}. Question: \"{err['question_prompt']}\" | "
                f"Student chose option {err['selected_option']} (Correct: {err['correct_option']}) | "
                f"Confidence was {err['confidence_rating']}/5"
            )

    lines.append(f"\n[Revision & Recall Tracking]:")
    lines.append(f"- Previous Revision Sessions Completed: {rev['total_revision_sessions']}")
    if rev['time_since_revision_hours'] is not None:
        lines.append(f"- Time Elapsed Since Last Revision: {rev['time_since_revision_hours']:.1f} hours")
    if recall['completed_count'] > 0:
        lines.append(f"- Delayed Recall Tests Taken: {recall['completed_count']}")
    if recall['pending_count'] > 0:
        lines.append(f"- Pending Delayed Recall Tests Scheduled: {recall['pending_count']}")

    lines.append(
        "\nUse these diagnostic observations to tailor explanations, challenge known misconceptions, and calibrate question difficulty."
    )

    return "\n".join(lines)
