"""Quiz administration and Attempt evaluation endpoints."""
from typing import List
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Concept, Question, Attempt, User
from app.schemas.quiz import QuestionPublic, AttemptCreate, AttemptResponse
from app.services.scoring import generate_and_store_prediction, extract_concept_features, calculate_baseline_risk
from app.routers.deps import get_current_user

router = APIRouter(tags=["Quiz & Practice"])


@router.get("/quiz/{concept_id}", response_model=List[QuestionPublic])
def get_quiz_questions(
    concept_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Fetch practice questions for a concept.
    Protects ground-truth correct options and explanations from being leaked to client.
    """
    concept = db.query(Concept).filter(Concept.id == concept_id, Concept.is_active == True).first()
    if not concept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Concept not found.")

    questions = (
        db.query(Question)
        .filter(Question.concept_id == concept_id, Question.is_active == True)
        .order_by(Question.id.asc())
        .all()
    )
    return questions


@router.post("/attempt", response_model=AttemptResponse, status_code=status.HTTP_201_CREATED)
def submit_attempt(
    attempt_in: AttemptCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Submit an answer to a question.
    Backend verifies correctness, logs duration, records confidence, and updates concept forgetting risk.
    """
    question = db.query(Question).filter(Question.id == attempt_in.question_id).first()
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")

    # Server computes correctness
    is_correct = (attempt_in.selected_option.upper() == question.correct_option.upper())
    now = datetime.now(timezone.utc)

    # Immutable attempt logging
    attempt = Attempt(
        user_id=current_user.id,
        question_id=question.id,
        selected_option=attempt_in.selected_option.upper(),
        is_correct=is_correct,
        response_time_seconds=attempt_in.response_time_seconds,
        confidence=attempt_in.confidence,
        attempt_type=attempt_in.attempt_type or "practice",
        attempted_at=now
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)

    # Immediately recalculate and store prediction for concept
    pred = generate_and_store_prediction(
        db=db,
        user_id=current_user.id,
        concept_id=question.concept_id,
        as_of_time=now
    )

    return {
        "id": attempt.id,
        "user_id": attempt.user_id,
        "question_id": attempt.question_id,
        "selected_option": attempt.selected_option,
        "is_correct": attempt.is_correct,
        "correct_option": question.correct_option,
        "explanation": question.explanation,
        "response_time_seconds": attempt.response_time_seconds,
        "confidence": attempt.confidence,
        "attempt_type": attempt.attempt_type,
        "attempted_at": attempt.attempted_at,
        "updated_risk_score": pred.risk_score if pred else None,
        "updated_recall_prob": pred.recall_probability if pred else None,
    }

