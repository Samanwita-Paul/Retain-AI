"""
Personalised AI Revision Coach API Router.
Provides authenticated endpoints for Gemma 4-powered tutoring,
concept explanations, targeted practice generation, confidence-aware answer evaluation,
and learning retention integration.
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.routers.deps import get_current_user
from app.schemas.ai_coach import (
    AICoachSessionCreate,
    AICoachSessionResponse,
    AICoachSessionListItem,
    AICoachMessageCreate,
    AICoachMessageResponse,
    AIPracticeGenerateRequest,
    AIPracticeAnswerSubmit,
    AIPracticeQuestionResponse,
    AICoachSessionComplete,
)
from app.services.ai_coach_service import (
    create_ai_session,
    send_user_message,
    generate_next_practice_question,
    submit_practice_answer,
    get_practice_hint,
    complete_ai_session,
    format_session_response,
    list_user_sessions,
)

router = APIRouter(prefix="/ai-coach", tags=["AI Revision Coach"])


@router.post("/sessions", response_model=AICoachSessionResponse, status_code=status.HTTP_201_CREATED)
async def start_session(
    body: AICoachSessionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Create a new AI revision session on a chosen concept.
    Gathers student's historical learning context and generates a personalized opening.
    """
    session = await create_ai_session(
        db=db,
        user_id=current_user.id,
        concept_id=body.concept_id,
        session_mode=body.session_mode or "interactive_coaching",
        difficulty_preference=body.difficulty_preference or "intermediate",
        explanation_style=body.explanation_style or "simple",
        learning_notes=body.learning_notes,
    )
    return format_session_response(session)


@router.get("/sessions", response_model=List[AICoachSessionListItem])
def get_user_sessions(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve history of student's AI revision sessions."""
    return list_user_sessions(db=db, user_id=current_user.id, limit=limit, offset=offset)


@router.get("/sessions/{session_id}", response_model=AICoachSessionResponse)
def get_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve details, conversation turns, and practice progress for a specific session."""
    from app.models import AIRevisionSession
    session = (
        db.query(AIRevisionSession)
        .filter(AIRevisionSession.id == session_id, AIRevisionSession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="AI revision session not found or access denied."
        )
    return format_session_response(session)


@router.post("/sessions/{session_id}/messages", response_model=AICoachMessageResponse)
async def send_message(
    session_id: int,
    body: AICoachMessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Send a message or directive to the AI Revision Coach within an active session.
    Returns the AI Coach's response turn.
    """
    _, ai_msg = await send_user_message(
        db=db,
        user_id=current_user.id,
        session_id=session_id,
        message=body.message,
        interaction_type=body.interaction_type or "user_message",
        explanation_style=body.explanation_style,
        target_difficulty=body.target_difficulty,
    )
    return ai_msg


@router.post("/sessions/{session_id}/practice/generate", response_model=AIPracticeQuestionResponse)
async def generate_practice(
    session_id: int,
    body: AIPracticeGenerateRequest = AIPracticeGenerateRequest(),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Generate the next targeted practice question for this revision session.
    Calibrated to student's history and selected difficulty.
    """
    practice_q = await generate_next_practice_question(
        db=db,
        user_id=current_user.id,
        session_id=session_id,
        difficulty=body.difficulty,
    )
    return practice_q


@router.post("/sessions/{session_id}/practice/submit")
async def submit_answer(
    session_id: int,
    body: AIPracticeAnswerSubmit,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Submit an answer to a practice question with self-reported confidence (1-5).
    Returns formative feedback, misconception analysis, and cognitive calibration.
    """
    result = await submit_practice_answer(
        db=db,
        user_id=current_user.id,
        session_id=session_id,
        question_id=body.question_id,
        answer=body.answer,
        confidence=body.confidence,
    )
    return result


@router.get("/sessions/{session_id}/practice/{question_id}/hint")
def request_hint(
    session_id: int,
    question_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Request a subtle hint for a practice question without revealing the answer."""
    hint = get_practice_hint(
        db=db,
        user_id=current_user.id,
        session_id=session_id,
        question_id=question_id,
    )
    return {"question_id": question_id, "hint": hint}


@router.post("/sessions/{session_id}/complete", response_model=AICoachSessionResponse)
async def complete_session(
    session_id: int,
    body: AICoachSessionComplete = AICoachSessionComplete(),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Conclude an AI revision session.
    Generates a session summary, updates linked revision records, and triggers forgetting risk recalculation.
    """
    session = await complete_ai_session(
        db=db,
        user_id=current_user.id,
        session_id=session_id,
        notes=body.notes,
        duration_seconds=body.duration_seconds or 0.0,
    )
    return format_session_response(session)
