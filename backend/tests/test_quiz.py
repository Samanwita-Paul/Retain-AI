"""
Tests for Quiz Administration, Server-Computed Correctness, and Attempt Logging.
"""
from app.models import Attempt, Prediction


def test_quiz_questions_hide_answers(client, auth_headers, test_curriculum):
    """Ensures quiz question endpoint does not leak correct answers or explanations."""
    concept_id = test_curriculum["concept"].id
    response = client.get(f"/api/quiz/{concept_id}", headers=auth_headers)
    assert response.status_code == 200
    questions = response.json()
    assert len(questions) == 2
    for q in questions:
        assert "prompt" in q
        assert "option_a" in q
        assert "correct_option" not in q
        assert "explanation" not in q


def test_submit_attempt_server_computes_correctness(client, auth_headers, test_curriculum, db_session, test_user):
    """Verifies that the server independently computes correctness regardless of client."""
    q = test_curriculum["questions"][0]  # Correct option is "B"

    # 1. Correct submission
    resp_correct = client.post(
        "/api/attempt",
        headers=auth_headers,
        json={
            "question_id": q.id,
            "selected_option": "B",
            "response_time_seconds": 14.2,
            "confidence": 4,
            "attempt_type": "practice"
        }
    )
    assert resp_correct.status_code == 201
    data = resp_correct.json()
    assert data["is_correct"] is True
    assert data["correct_option"] == "B"
    assert "explanation" in data
    assert data["response_time_seconds"] == 14.2
    assert data["confidence"] == 4
    assert data["updated_risk_score"] is not None

    # Verify attempt saved in DB
    db_attempt = db_session.query(Attempt).filter(Attempt.id == data["id"]).first()
    assert db_attempt is not None
    assert db_attempt.is_correct is True

    # 2. Incorrect submission
    resp_incorrect = client.post(
        "/api/attempt",
        headers=auth_headers,
        json={
            "question_id": q.id,
            "selected_option": "A",
            "response_time_seconds": 9.5,
            "confidence": 2,
            "attempt_type": "practice"
        }
    )
    assert resp_incorrect.status_code == 201
    data_inc = resp_incorrect.json()
    assert data_inc["is_correct"] is False


def test_submit_attempt_invalid_confidence_rejected(client, auth_headers, test_curriculum):
    """Pydantic schema validation rejects confidence outside 1-5."""
    q = test_curriculum["questions"][0]
    resp = client.post(
        "/api/attempt",
        headers=auth_headers,
        json={
            "question_id": q.id,
            "selected_option": "B",
            "response_time_seconds": 10.0,
            "confidence": 8,  # Invalid
        }
    )
    assert resp.status_code == 422


def test_submit_attempt_negative_timer_rejected(client, auth_headers, test_curriculum):
    """Pydantic schema validation rejects negative duration."""
    q = test_curriculum["questions"][0]
    resp = client.post(
        "/api/attempt",
        headers=auth_headers,
        json={
            "question_id": q.id,
            "selected_option": "B",
            "response_time_seconds": -1.0,  # Invalid
            "confidence": 3,
        }
    )
    assert resp.status_code == 422

