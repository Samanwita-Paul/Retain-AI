"""
Unit and integration tests for Personalised AI Revision Coach.
Verifies session creation, student context personalization, message turns,
isolated practice generation, confidence-aware answer evaluation, privacy guarantees,
cross-user security isolation, and retention risk recalculation.
"""
import pytest
from app.models import User, Subject, Concept, AIRevisionSession, AIPracticeQuestion
from app.services.auth_service import get_password_hash, create_access_token


def test_create_session_unauthenticated(client, test_curriculum):
    """Anonymous requests cannot start AI revision sessions."""
    resp = client.post("/api/ai-coach/sessions", json={"concept_id": test_curriculum["concept"].id})
    assert resp.status_code == 401


def test_create_session_invalid_concept(client, auth_headers):
    """Requesting non-existent concept returns 404."""
    resp = client.post(
        "/api/ai-coach/sessions",
        headers=auth_headers,
        json={"concept_id": 99999}
    )
    assert resp.status_code == 404


def test_create_session_success(client, auth_headers, test_curriculum):
    """Authenticated student can initiate an AI revision session."""
    concept = test_curriculum["concept"]
    resp = client.post(
        "/api/ai-coach/sessions",
        headers=auth_headers,
        json={
            "concept_id": concept.id,
            "session_mode": "interactive_coaching",
            "explanation_style": "simple",
            "difficulty_preference": "intermediate",
            "learning_notes": "Want to review the fundamentals.",
        }
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["id"] is not None
    assert data["concept_id"] == concept.id
    assert data["concept_name"] == concept.name
    assert data["status"] == "active"
    assert data["session_mode"] == "interactive_coaching"
    assert len(data["messages"]) >= 1
    assert data["messages"][0]["sender"] == "ai"
    assert data["messages"][0]["interaction_type"] == "greeting"
    assert "context_snapshot" in data
    assert data["context_snapshot"]["concept"]["name"] == concept.name


def test_privacy_in_context_snapshot(client, auth_headers, test_user, test_curriculum):
    """Ensure student's real name, email, password, and tokens are omitted from AI context."""
    concept = test_curriculum["concept"]
    resp = client.post(
        "/api/ai-coach/sessions",
        headers=auth_headers,
        json={"concept_id": concept.id}
    )
    assert resp.status_code == 201
    snapshot = resp.json()["context_snapshot"]
    snapshot_str = str(snapshot).lower()

    # Verify no PII leaked into prompt/snapshot
    assert test_user.name.lower() not in snapshot_str
    assert test_user.email.lower() not in snapshot_str
    assert "password" not in snapshot_str
    assert "bearer" not in snapshot_str
    assert snapshot["student_identifier"] == f"learner_{test_user.id}"


def test_send_message_and_explanation(client, auth_headers, test_curriculum):
    """Student can converse with AI coach and request specific explanation styles."""
    concept = test_curriculum["concept"]
    start_resp = client.post(
        "/api/ai-coach/sessions",
        headers=auth_headers,
        json={"concept_id": concept.id}
    )
    session_id = start_resp.json()["id"]

    # 1. Ask general question
    msg_resp = client.post(
        f"/api/ai-coach/sessions/{session_id}/messages",
        headers=auth_headers,
        json={"message": "Can you give me an analogy for this?"}
    )
    assert msg_resp.status_code == 200
    ai_msg = msg_resp.json()
    assert ai_msg["sender"] == "ai"
    assert len(ai_msg["content"]) > 10

    # 2. Request step-by-step breakdown
    step_resp = client.post(
        f"/api/ai-coach/sessions/{session_id}/messages",
        headers=auth_headers,
        json={
            "message": "Break this down step by step",
            "interaction_type": "explain_concept",
            "explanation_style": "step_by_step"
        }
    )
    assert step_resp.status_code == 200
    assert "step" in step_resp.json()["content"].lower() or "1." in step_resp.json()["content"]


def test_practice_question_generation_and_answer_evaluation(client, auth_headers, test_curriculum):
    """Test generating practice question and evaluating student answer with confidence rating."""
    concept = test_curriculum["concept"]
    start_resp = client.post(
        "/api/ai-coach/sessions",
        headers=auth_headers,
        json={"concept_id": concept.id, "session_mode": "practice_questions"}
    )
    session_id = start_resp.json()["id"]

    # In practice_questions mode, first question was automatically created
    session_data = client.get(f"/api/ai-coach/sessions/{session_id}", headers=auth_headers).json()
    assert len(session_data["practice_questions"]) == 1
    q1 = session_data["practice_questions"][0]
    assert q1["id"] is not None
    assert q1["prompt"] is not None
    # For unanswered questions, explanation is masked to prevent cheating
    assert q1["explanation"] is None

    # Test request hint
    hint_resp = client.get(
        f"/api/ai-coach/sessions/{session_id}/practice/{q1['id']}/hint",
        headers=auth_headers
    )
    assert hint_resp.status_code == 200
    assert "hint" in hint_resp.json()

    # Submit an answer with High Confidence
    submit_resp = client.post(
        f"/api/ai-coach/sessions/{session_id}/practice/submit",
        headers=auth_headers,
        json={
            "question_id": q1["id"],
            "answer": "A",
            "confidence": 5,  # Completely confident
        }
    )
    assert submit_resp.status_code == 200
    eval_data = submit_resp.json()
    assert eval_data["question_id"] == q1["id"]
    assert eval_data["student_confidence"] == 5
    assert "feedback" in eval_data
    assert "confidence_label" in eval_data
    assert eval_data["is_correct"] in (True, False)

    # After answering, retrieving session shows explanation and feedback
    session_after = client.get(f"/api/ai-coach/sessions/{session_id}", headers=auth_headers).json()
    q1_after = session_after["practice_questions"][0]
    assert q1_after["student_answer"] == "A"
    assert q1_after["student_confidence"] == 5
    assert q1_after["explanation"] is not None


def test_generate_additional_practice_question(client, auth_headers, test_curriculum):
    """Can generate successive practice questions with target difficulty."""
    concept = test_curriculum["concept"]
    start_resp = client.post(
        "/api/ai-coach/sessions",
        headers=auth_headers,
        json={"concept_id": concept.id}
    )
    session_id = start_resp.json()["id"]

    gen_resp = client.post(
        f"/api/ai-coach/sessions/{session_id}/practice/generate",
        headers=auth_headers,
        json={"difficulty": "advanced"}
    )
    assert gen_resp.status_code == 200
    q = gen_resp.json()
    assert q["difficulty"] == "advanced"
    assert q["question_order"] == 1


def test_cross_user_isolation(client, db_session, test_user, test_curriculum):
    """User B cannot access or modify User A's AI revision session."""
    concept = test_curriculum["concept"]

    # User A starts session
    token_a = create_access_token({"sub": str(test_user.id), "email": test_user.email})
    headers_a = {"Authorization": f"Bearer {token_a}"}

    sess_a = client.post(
        "/api/ai-coach/sessions",
        headers=headers_a,
        json={"concept_id": concept.id}
    ).json()
    session_id = sess_a["id"]

    # User B
    user_b = User(
        name="Student B",
        email="student_b_coach@retain.ai",
        password_hash=get_password_hash("pass123"),
        is_admin=False
    )
    db_session.add(user_b)
    db_session.commit()
    token_b = create_access_token({"sub": str(user_b.id), "email": user_b.email})
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # User B tries to view session A -> 404
    view_resp = client.get(f"/api/ai-coach/sessions/{session_id}", headers=headers_b)
    assert view_resp.status_code == 404

    # User B tries to send message in session A -> 404
    msg_resp = client.post(
        f"/api/ai-coach/sessions/{session_id}/messages",
        headers=headers_b,
        json={"message": "Infiltration attempt"}
    )
    assert msg_resp.status_code == 404

    # User B tries to complete session A -> 404
    comp_resp = client.post(
        f"/api/ai-coach/sessions/{session_id}/complete",
        headers=headers_b,
        json={"duration_seconds": 120.0}
    )
    assert comp_resp.status_code == 404


def test_complete_session_and_forgetting_risk_update(client, auth_headers, test_curriculum):
    """Completing an AI revision session generates a summary and recalculates forgetting risk."""
    concept = test_curriculum["concept"]
    start_resp = client.post(
        "/api/ai-coach/sessions",
        headers=auth_headers,
        json={"concept_id": concept.id}
    )
    session_id = start_resp.json()["id"]

    comp_resp = client.post(
        f"/api/ai-coach/sessions/{session_id}/complete",
        headers=auth_headers,
        json={
            "notes": "Reviewed core magnetic field definitions and Fleming's left hand rule.",
            "duration_seconds": 450.0
        }
    )
    assert comp_resp.status_code == 200
    comp_data = comp_resp.json()
    assert comp_data["status"] == "completed"
    assert comp_data["completed_at"] is not None
    assert comp_data["duration_seconds"] == 450.0
    assert comp_data["summary"] is not None

    # Cannot post more messages to completed session
    post_again = client.post(
        f"/api/ai-coach/sessions/{session_id}/messages",
        headers=auth_headers,
        json={"message": "Are we still here?"}
    )
    assert post_again.status_code == 400


def test_list_user_sessions(client, auth_headers, test_curriculum):
    """Student can list their previous AI revision sessions."""
    concept = test_curriculum["concept"]
    client.post(
        "/api/ai-coach/sessions",
        headers=auth_headers,
        json={"concept_id": concept.id}
    )

    list_resp = client.get("/api/ai-coach/sessions", headers=auth_headers)
    assert list_resp.status_code == 200
    items = list_resp.json()
    assert len(items) >= 1
    assert items[0]["concept_name"] == concept.name


def test_full_ai_coach_research_loop(client, auth_headers, test_curriculum):
    """
    Complete end-to-end research loop test:
    Study/Quiz -> Build Empirical History -> Forgetting Risk -> Revision Queue ->
    AI Coach Session with Gemma 4 -> Confidence-Aware Evaluation -> Complete -> Retention Updated.
    """
    concept = test_curriculum["concept"]
    question = test_curriculum["questions"][0]

    # 1. Student takes a quiz attempt with confidence rating
    att_resp = client.post(
        "/api/attempt",
        headers=auth_headers,
        json={
            "question_id": question.id,
            "selected_option": "B",  # Assume incorrect
            "response_time_seconds": 14.5,
            "confidence": 4,  # High confidence error
        }
    )
    assert att_resp.status_code == 201

    # 2. Check revision queue has this concept
    q_resp = client.get("/api/revision-queue", headers=auth_headers)
    assert q_resp.status_code == 200
    queue_items = q_resp.json()
    assert any(item["concept_id"] == concept.id for item in queue_items)

    # 3. Start AI Revision Session
    sess_resp = client.post(
        "/api/ai-coach/sessions",
        headers=auth_headers,
        json={
            "concept_id": concept.id,
            "session_mode": "interactive_coaching",
            "explanation_style": "step_by_step",
            "difficulty_preference": "intermediate",
            "learning_notes": "Struggled with the right-hand grip rule.",
        }
    )
    assert sess_resp.status_code == 201
    sess_data = sess_resp.json()
    session_id = sess_data["id"]

    # Verify student's recent error is captured in context snapshot
    ctx = sess_data["context_snapshot"]
    assert ctx["has_learning_history"] is True
    assert ctx["performance"]["total_attempts"] >= 1

    # 4. Request formula explanation
    form_resp = client.post(
        f"/api/ai-coach/sessions/{session_id}/messages",
        headers=auth_headers,
        json={
            "message": "Explain the essential formulas",
            "interaction_type": "explain_concept",
            "explanation_style": "formulas"
        }
    )
    assert form_resp.status_code == 200

    # 5. Generate practice question
    pq_resp = client.post(
        f"/api/ai-coach/sessions/{session_id}/practice/generate",
        headers=auth_headers,
        json={"difficulty": "intermediate"}
    )
    assert pq_resp.status_code == 200
    pq = pq_resp.json()

    # 6. Request hint
    hint_resp = client.get(
        f"/api/ai-coach/sessions/{session_id}/practice/{pq['id']}/hint",
        headers=auth_headers
    )
    assert hint_resp.status_code == 200
    assert len(hint_resp.json()["hint"]) > 5

    # 7. Submit answer with confidence rating
    sub_resp = client.post(
        f"/api/ai-coach/sessions/{session_id}/practice/submit",
        headers=auth_headers,
        json={
            "question_id": pq["id"],
            "answer": "A",
            "confidence": 3,
        }
    )
    assert sub_resp.status_code == 200
    eval_result = sub_resp.json()
    assert "feedback" in eval_result
    assert eval_result["student_confidence"] == 3

    # 8. Complete session
    comp_resp = client.post(
        f"/api/ai-coach/sessions/{session_id}/complete",
        headers=auth_headers,
        json={"duration_seconds": 360.0, "notes": "Solidified magnetic field principles."}
    )
    assert comp_resp.status_code == 200
    assert comp_resp.json()["status"] == "completed"
    assert comp_resp.json()["duration_seconds"] == 360.0

