"""Subjects and Concepts endpoints."""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Subject, Concept, Question, User
from app.schemas.content import SubjectResponse, ConceptResponse
from app.services.features import extract_concept_features
from app.services.scoring import calculate_baseline_risk
from app.routers.deps import get_current_user

router = APIRouter(tags=["Curriculum"])


@router.get("/subjects", response_model=List[SubjectResponse])
def get_subjects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all subjects, concepts, question counts, and current student risk scores."""
    subjects = db.query(Subject).all()
    results = []

    for s in subjects:
        concepts = db.query(Concept).filter(Concept.subject_id == s.id, Concept.is_active == True).all()
        concept_list = []
        for c in concepts:
            q_count = db.query(Question).filter(Question.concept_id == c.id, Question.is_active == True).count()
            features = extract_concept_features(db, current_user.id, c.id)
            risk_score, recall_prob, risk_band, _ = calculate_baseline_risk(features)

            concept_list.append({
                "id": c.id,
                "subject_id": c.subject_id,
                "name": c.name,
                "description": c.description,
                "difficulty_level": c.difficulty_level,
                "question_count": q_count,
                "risk_score": risk_score,
                "recall_probability": recall_prob,
                "risk_band": risk_band,
            })

        results.append({
            "id": s.id,
            "name": s.name,
            "description": s.description,
            "concepts": concept_list
        })

    return results


@router.get("/concepts/{concept_id}", response_model=ConceptResponse)
def get_concept(
    concept_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve details, question count, and forgetting metrics for a specific concept."""
    c = db.query(Concept).filter(Concept.id == concept_id, Concept.is_active == True).first()
    if not c:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Concept not found.")

    q_count = db.query(Question).filter(Question.concept_id == c.id, Question.is_active == True).count()
    features = extract_concept_features(db, current_user.id, c.id)
    risk_score, recall_prob, risk_band, _ = calculate_baseline_risk(features)

    return {
        "id": c.id,
        "subject_id": c.subject_id,
        "name": c.name,
        "description": c.description,
        "difficulty_level": c.difficulty_level,
        "question_count": q_count,
        "risk_score": risk_score,
        "recall_probability": recall_prob,
        "risk_band": risk_band,
    }

