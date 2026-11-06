"""
Tests for Database Constraints, Foreign Keys, and Schema Integrity.
"""
import pytest
from sqlalchemy.exc import IntegrityError
from datetime import datetime, timezone
from app.models import User, Subject, Concept, Question, Attempt, RevisionSession


def test_unique_email_constraint(db_session, test_user):
    """Ensures that duplicate email registration raises IntegrityError."""
    duplicate = User(
        name="Duplicate Student",
        email=test_user.email,  # same email
        password_hash="anyhash",
        is_admin=False
    )
    db_session.add(duplicate)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_confidence_range_check_constraint(db_session, test_user, test_curriculum):
    """Ensures that confidence strictly between 1 and 5 is enforced by SQLite."""
    q = test_curriculum["questions"][0]

    # Confidence 6 should fail check constraint
    invalid_attempt = Attempt(
        user_id=test_user.id,
        question_id=q.id,
        selected_option="B",
        is_correct=True,
        response_time_seconds=10.0,
        confidence=6,  # Invalid (> 5)
        attempt_type="practice",
    )
    db_session.add(invalid_attempt)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    # Confidence 0 should fail check constraint
    invalid_attempt2 = Attempt(
        user_id=test_user.id,
        question_id=q.id,
        selected_option="B",
        is_correct=True,
        response_time_seconds=10.0,
        confidence=0,  # Invalid (< 1)
        attempt_type="practice",
    )
    db_session.add(invalid_attempt2)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_response_time_non_negative_constraint(db_session, test_user, test_curriculum):
    """Ensures response_time_seconds cannot be negative."""
    q = test_curriculum["questions"][0]
    negative_time_attempt = Attempt(
        user_id=test_user.id,
        question_id=q.id,
        selected_option="B",
        is_correct=True,
        response_time_seconds=-5.0,  # Invalid (< 0)
        confidence=3,
        attempt_type="practice",
    )
    db_session.add(negative_time_attempt)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_foreign_key_enforcement(db_session):
    """Verifies SQLite foreign-key enforcement prevents orphaned attempts."""
    orphan_attempt = Attempt(
        user_id=99999,  # Non-existent user
        question_id=99999,  # Non-existent question
        selected_option="A",
        is_correct=False,
        response_time_seconds=12.0,
        confidence=3,
        attempt_type="practice"
    )
    db_session.add(orphan_attempt)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_cascade_delete_relationships(db_session, test_curriculum):
    """Verifies that deleting a Subject cascades cleanly to Concepts and Questions."""
    subject = test_curriculum["subject"]
    concept_id = test_curriculum["concept"].id

    db_session.delete(subject)
    db_session.commit()

    assert db_session.query(Concept).filter(Concept.id == concept_id).first() is None
    assert db_session.query(Question).filter(Question.concept_id == concept_id).count() == 0

