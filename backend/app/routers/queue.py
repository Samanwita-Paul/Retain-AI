"""Revision Queue prioritization endpoint."""
from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User
from app.schemas.prediction import RevisionQueueItem
from app.services.ranking import get_user_revision_queue
from app.routers.deps import get_current_user

router = APIRouter(tags=["Revision Queue"])


@router.get("/revision-queue", response_model=List[RevisionQueueItem])
def get_revision_queue(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve personalized revision queue sorted by descending concept forgetting risk.
    Concepts with insufficient interaction data are segregated cleanly at the bottom.
    """
    return get_user_revision_queue(db, current_user.id)

