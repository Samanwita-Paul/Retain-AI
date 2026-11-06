"""Delayed Recall assessment endpoints."""
from typing import List, Optional
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models import Concept, Subject, Question, Attempt, RecallTest, Prediction, User
from app.schemas.recall import RecallSchedule, RecallSubmit, RecallTestResponse
from app.schemas.quiz import QuestionPublic
from app.services.scoring import generate_and_store_prediction
from app.routers.deps import get_current_user

router = APIRouter(prefix="/recall", tags=["Delayed Recall"])


@router.post("/schedule", response_model=RecallTestResponse, status_code=status.HTTP_201_CREATED)
def schedule_delayed_recall(
    sched_in: RecallSchedule,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Schedule a future delayed recall test for a concept.
    Generates an auditable baseline prediction at scheduling time T to evaluate later at T + H.
    """
    concept = db.query(Concept).filter(Concept.id == sched_in.concept_id).first()
    if not concept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Concept not found.")

    # Generate prediction at scheduling time T
    now = datetime.now(timezone.utc)
    pred = generate_and_store_prediction(
        db=db,
        user_id=current_user.id,
        concept_id=concept.id,
        target_horizon_hours=sched_in.target_horizon_hours,
        as_of_time=now
    )

    q_count = db.query(Question).filter(Question.concept_id == concept.id, Question.is_active == True).count()

    recall_test = RecallTest(
        user_id=current_user.id,
        concept_id=concept.id,
        scheduled_for=sched_in.scheduled_for,
        completed_at=None,
        score=None,
        total_questions=q_count,
        recalled=None,
        delay_hours=None,
        linked_prediction_id=pred.id if pred else None,
    )
    db.add(recall_test)
    db.commit()
    db.refresh(recall_test)

    subject = db.query(Subject).filter(Subject.id == concept.subject_id).first()

    return {
        "id": recall_test.id,
        "user_id": recall_test.user_id,
        "concept_id": recall_test.concept_id,
        "concept_name": concept.name,
        "subject_name": subject.name if subject else "General",
        "scheduled_for": recall_test.scheduled_for,
        "completed_at": recall_test.completed_at,
        "score": recall_test.score,
        "total_questions": recall_test.total_questions,
        "recalled": recall_test.recalled,
        "delay_hours": recall_test.delay_hours,
        "linked_prediction_id": recall_test.linked_prediction_id,
        "predicted_risk_score": pred.risk_score if pred else None,
        "predicted_recall_prob": pred.recall_probability if pred else None,
    }


@router.get("/pending", response_model=List[RecallTestResponse])
def get_pending_recall_tests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve all pending or due delayed recall assessments for the student."""
    tests = (
        db.query(RecallTest)
        .filter(RecallTest.user_id == current_user.id, RecallTest.completed_at.is_(None))
        .order_by(RecallTest.scheduled_for.asc())
        .all()
    )

    results = []
    for t in tests:
        concept = db.query(Concept).filter(Concept.id == t.concept_id).first()
        subject = db.query(Subject).filter(Subject.id == concept.subject_id).first() if concept else None
        pred = db.query(Prediction).filter(Prediction.id == t.linked_prediction_id).first() if t.linked_prediction_id else None

        results.append({
            "id": t.id,
            "user_id": t.user_id,
            "concept_id": t.concept_id,
            "concept_name": concept.name if concept else "Concept",
            "subject_name": subject.name if subject else "General",
            "scheduled_for": t.scheduled_for,
            "completed_at": t.completed_at,
            "score": t.score,
            "total_questions": t.total_questions,
            "recalled": t.recalled,
            "delay_hours": t.delay_hours,
            "linked_prediction_id": t.linked_prediction_id,
            "predicted_risk_score": pred.risk_score if pred else None,
            "predicted_recall_prob": pred.recall_probability if pred else None,
        })
    return results


@router.get("/{recall_id}", response_model=dict)
def get_recall_test_details(
    recall_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve questions for a delayed recall test session."""
    t = db.query(RecallTest).filter(RecallTest.id == recall_id).first()
    if not t:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recall test not found.")
    if t.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    concept = db.query(Concept).filter(Concept.id == t.concept_id).first()
    questions = (
        db.query(Question)
        .filter(Question.concept_id == t.concept_id, Question.is_active == True)
        .all()
    )

    q_public = [
        {
            "id": q.id,
            "concept_id": q.concept_id,
            "prompt": q.prompt,
            "option_a": q.option_a,
            "option_b": q.option_b,
            "option_c": q.option_c,
            "option_d": q.option_d,
        }
        for q in questions
    ]

    return {
        "id": t.id,
        "concept_id": t.concept_id,
        "concept_name": concept.name if concept else "Concept",
        "scheduled_for": t.scheduled_for,
        "completed": t.completed_at is not None,
        "questions": q_public,
    }


@router.post("/{recall_id}/submit", response_model=RecallTestResponse)
def submit_delayed_recall(
    recall_id: int,
    sub_in: RecallSubmit,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Submit completed delayed recall test.
    Backend calculates score, verifies recalled boolean vs threshold,
    logs delay hours, and links ground truth outcome to earlier prediction.
    """
    t = db.query(RecallTest).filter(RecallTest.id == recall_id).first()
    if not t:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recall test not found.")
    if t.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    now = datetime.now(timezone.utc)
    total_answers = len(sub_in.answers)
    if total_answers == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No answers submitted.")

    correct_count = 0
    for ans in sub_in.answers:
        q = db.query(Question).filter(Question.id == ans.question_id).first()
        if q:
            is_correct = (ans.selected_option.upper() == q.correct_option.upper())
            if is_correct:
                correct_count += 1

            # Log attempt with type delayed_recall
            db.add(Attempt(
                user_id=current_user.id,
                question_id=q.id,
                selected_option=ans.selected_option.upper(),
                is_correct=is_correct,
                response_time_seconds=ans.response_time_seconds,
                confidence=ans.confidence,
                attempt_type="delayed_recall",
                attempted_at=now
            ))

    score = round(correct_count / total_answers, 4)
    recalled = (score >= settings.DELAYED_RECALL_THRESHOLD)

    # Compute actual elapsed delay hours from prediction or scheduled date
    pred = db.query(Prediction).filter(Prediction.id == t.linked_prediction_id).first() if t.linked_prediction_id else None
    base_time = pred.predicted_at if pred else t.scheduled_for
    if base_time.tzinfo is None:
        base_time = base_time.replace(tzinfo=timezone.utc)
    delay_hours = round(max(0.0, (now - base_time).total_seconds() / 3600.0), 2)

    t.completed_at = now
    t.score = score
    t.total_questions = total_answers
    t.recalled = recalled
    t.delay_hours = delay_hours

    db.commit()
    db.refresh(t)

    concept = db.query(Concept).filter(Concept.id == t.concept_id).first()
    subject = db.query(Subject).filter(Subject.id == concept.subject_id).first() if concept else None

    return {
        "id": t.id,
        "user_id": t.user_id,
        "concept_id": t.concept_id,
        "concept_name": concept.name if concept else "Concept",
        "subject_name": subject.name if subject else "General",
        "scheduled_for": t.scheduled_for,
        "completed_at": t.completed_at,
        "score": t.score,
        "total_questions": t.total_questions,
        "recalled": t.recalled,
        "delay_hours": t.delay_hours,
        "linked_prediction_id": t.linked_prediction_id,
        "predicted_risk_score": pred.risk_score if pred else None,
        "predicted_recall_prob": pred.recall_probability if pred else None,
    }
