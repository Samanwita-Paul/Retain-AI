"""Revision Session tracking endpoints."""
from typing import List, Optional
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Concept, RevisionSession, User
from app.schemas.revision import RevisionStart, RevisionComplete, RevisionSessionResponse
from app.services.scoring import generate_and_store_prediction
from app.routers.deps import get_current_user

router = APIRouter(prefix="/revision", tags=["Revision Tracking"])


@router.post("/start", response_model=RevisionSessionResponse, status_code=status.HTTP_201_CREATED)
def start_revision(
    rev_in: RevisionStart,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Start a focused revision session for a concept.
    Requires explicit start action to avoid treating page views as study time.
    """
    concept = db.query(Concept).filter(Concept.id == rev_in.concept_id).first()
    if not concept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Concept not found.")

    session = RevisionSession(
        user_id=current_user.id,
        concept_id=rev_in.concept_id,
        started_at=datetime.now(timezone.utc),
        completed_at=None,
        duration_seconds=0.0,
        revision_type=rev_in.revision_type or "concept_review",
        notes=rev_in.notes,
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    return {
        "id": session.id,
        "user_id": session.user_id,
        "concept_id": session.concept_id,
        "concept_name": concept.name,
        "started_at": session.started_at,
        "completed_at": session.completed_at,
        "duration_seconds": session.duration_seconds,
        "revision_type": session.revision_type,
        "notes": session.notes,
    }


@router.post("/{session_id}/complete", response_model=RevisionSessionResponse)
def complete_revision(
    session_id: int,
    comp_in: RevisionComplete,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Complete an active revision session.
    Validates user ownership and non-negative duration, then recalculates forgetting risk.
    """
    session = db.query(RevisionSession).filter(RevisionSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Revision session not found.")

    # Ownership check
    if session.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this revision session.")

    now = datetime.now(timezone.utc)
    session.completed_at = now
    session.duration_seconds = max(0.0, comp_in.duration_seconds)
    if comp_in.notes:
        session.notes = (session.notes + "\n" + comp_in.notes) if session.notes else comp_in.notes

    db.commit()
    db.refresh(session)

    # Immediately regenerate prediction for concept as of completion time
    generate_and_store_prediction(
        db=db,
        user_id=current_user.id,
        concept_id=session.concept_id,
        as_of_time=now
    )

    concept = db.query(Concept).filter(Concept.id == session.concept_id).first()

    return {
        "id": session.id,
        "user_id": session.user_id,
        "concept_id": session.concept_id,
        "concept_name": concept.name if concept else "Concept",
        "started_at": session.started_at,
        "completed_at": session.completed_at,
        "duration_seconds": session.duration_seconds,
        "revision_type": session.revision_type,
        "notes": session.notes,
    }


@router.get("/history", response_model=List[RevisionSessionResponse])
def get_revision_history(
    concept_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List completed revision history for the student."""
    query = db.query(RevisionSession).filter(
        RevisionSession.user_id == current_user.id,
        RevisionSession.completed_at.isnot(None)
    )
    if concept_id:
        query = query.filter(RevisionSession.concept_id == concept_id)

    sessions = query.order_by(RevisionSession.completed_at.desc()).all()
    results = []
    for s in sessions:
        concept = db.query(Concept).filter(Concept.id == s.concept_id).first()
        results.append({
            "id": s.id,
            "user_id": s.user_id,
            "concept_id": s.concept_id,
            "concept_name": concept.name if concept else "Concept",
            "started_at": s.started_at,
            "completed_at": s.completed_at,
            "duration_seconds": s.duration_seconds,
            "revision_type": s.revision_type,
            "notes": s.notes,
        })
    return results

