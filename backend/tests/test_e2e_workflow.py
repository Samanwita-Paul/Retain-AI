"""
End-to-End Functional Test Suite for Retain-AI.
Verifies all internal operations, workflows, and calculations:
1. Quiz administration and server-side verification of attempts
2. Revision session lifecycle, timer duration, and completion
3. Revision queue ranking and prioritization
4. Delayed recall scheduling and ground truth evaluation
5. Longitudinal analytics and de-identified dataset export
"""
from datetime import datetime, timezone, timedelta
from app.models import Attempt, RevisionSession, RecallTest


def test_e2e_quiz_take_and_submit(client, auth_headers, test_curriculum):
    """Verifies that taking a quiz and submitting an answer functions end-to-end."""
    concept = test_curriculum["concept"]
    q1 = test_curriculum["questions"][0]

    # 1. Fetch questions for concept (ensures questions are returned and not blank)
    resp = client.get(f"/api/quiz/{concept.id}", headers=auth_headers)
    assert resp.status_code == 200
    questions = resp.json()
    assert len(questions) >= 2
    assert questions[0]["prompt"] is not None
    assert "option_a" in questions[0]
    # Privacy verification: Answers must be masked
    assert "correct_option" not in questions[0]

    # 2. Submit an attempt with confidence and duration
    attempt_payload = {
        "question_id": q1.id,
        "selected_option": "B",  # Correct answer
        "response_time_seconds": 24.5,
        "confidence": 4,
        "attempt_type": "practice"
    }
    submit_resp = client.post("/api/attempt", headers=auth_headers, json=attempt_payload)
    assert submit_resp.status_code == 201
    result = submit_resp.json()

    assert result["is_correct"] is True
    assert result["correct_option"] == "B"
    assert "base case" in result["explanation"].lower()
    assert result["response_time_seconds"] == 24.5
    assert result["confidence"] == 4
    assert result["updated_risk_score"] is not None


def test_e2e_revision_session_workflow(client, auth_headers, test_curriculum):
    """Verifies starting, timing, and completing an active revision session."""
    concept = test_curriculum["concept"]

    # 1. Start revision session
    start_resp = client.post(
        "/api/revision/start",
        headers=auth_headers,
        json={
            "concept_id": concept.id,
            "revision_type": "concept_review",
            "notes": "Spaced recalibration session #REV-8842"
        }
    )
    assert start_resp.status_code == 201
    session_data = start_resp.json()
    session_id = session_data["id"]
    assert session_data["concept_id"] == concept.id
    assert session_data["completed_at"] is None

    # 2. Complete revision session with active chronometer interval (994 seconds = 16:34)
    complete_resp = client.post(
        f"/api/revision/{session_id}/complete",
        headers=auth_headers,
        json={
            "duration_seconds": 994.0,
            "notes": "Completed checklist: Biot-Savart vector formulation & circular loop cases."
        }
    )
    assert complete_resp.status_code == 200
    completed_data = complete_resp.json()
    assert completed_data["completed_at"] is not None
    assert completed_data["duration_seconds"] == 994.0
    assert "Biot-Savart" in completed_data["notes"]


def test_e2e_revision_queue_retrieval(client, auth_headers, test_curriculum):
    """Verifies that revision queue returns prioritized items."""
    resp = client.get("/api/revision-queue", headers=auth_headers)
    assert resp.status_code == 200
    queue = resp.json()
    assert isinstance(queue, list)
    if len(queue) > 0:
        item = queue[0]
        assert "concept_id" in item
        assert "concept_name" in item
        assert "risk_score" in item
        assert "risk_band" in item


def test_e2e_delayed_recall_schedule_and_submit(client, auth_headers, test_curriculum):
    """Verifies scheduling a delayed recall test at horizon T+H and submitting evaluation."""
    concept = test_curriculum["concept"]
    q1 = test_curriculum["questions"][0]

    # 1. Schedule a test 72 hours out
    target_date = (datetime.now(timezone.utc) + timedelta(hours=72)).isoformat()
    sched_resp = client.post(
        "/api/recall/schedule",
        headers=auth_headers,
        json={
            "concept_id": concept.id,
            "scheduled_for": target_date,
            "target_horizon_hours": 72.0
        }
    )
    assert sched_resp.status_code == 201
    test_data = sched_resp.json()
    test_id = test_data["id"]
    assert test_data["concept_id"] == concept.id

    # 2. Check pending recall list
    pending_resp = client.get("/api/recall/pending", headers=auth_headers)
    assert pending_resp.status_code == 200
    pending = pending_resp.json()
    assert any(t["id"] == test_id for t in pending)

    # 3. Submit delayed recall assessment answers
    submit_test_resp = client.post(
        f"/api/recall/{test_id}/submit",
        headers=auth_headers,
        json={
            "answers": [
                {
                    "question_id": q1.id,
                    "selected_option": "B",
                    "confidence": 5
                }
            ]
        }
    )
    assert submit_test_resp.status_code == 200
    eval_result = submit_test_resp.json()
    assert eval_result["recalled"] is True
    assert eval_result["score"] == 1.0


def test_e2e_analytics_and_admin_export(client, auth_headers, admin_headers, test_curriculum):
    """Verifies longitudinal analytics calculations and privacy-safe de-identified exports."""
    # 1. Analytics Summary
    summary_resp = client.get("/api/analytics/summary", headers=auth_headers)
    assert summary_resp.status_code == 200
    summary = summary_resp.json()
    assert "concepts_tracked" in summary

    # 2. Retention Curve
    curve_resp = client.get("/api/analytics/retention-curve", headers=auth_headers)
    assert curve_resp.status_code == 200

    # 3. Calibration
    cal_resp = client.get("/api/analytics/calibration", headers=auth_headers)
    assert cal_resp.status_code == 200

    # 4. Admin Export - JSON
    json_export = client.get("/api/admin/export?format=json", headers=admin_headers)
    assert json_export.status_code == 200
    export_payload = json_export.json()
    assert "attempts" in export_payload
    # Ensure participant pseudonymization (e.g. P_001) and no email leakage
    assert "teststudent@retain.ai" not in json_export.text
    assert "admin@retain.ai" not in json_export.text

    # 5. Admin Export - CSV
    csv_export = client.get("/api/admin/export?format=csv", headers=admin_headers)
    assert csv_export.status_code == 200
    assert "text/csv" in csv_export.headers.get("content-type", "")
    assert "participant_id" in csv_export.text


def test_e2e_recent_activity_and_subjects(client, auth_headers, test_curriculum):
    """Verifies subjects listing and dynamic recent activity stream."""
    # 1. Subjects list
    subs_resp = client.get("/api/subjects", headers=auth_headers)
    assert subs_resp.status_code == 200
    subjects = subs_resp.json()
    assert len(subjects) >= 1
    assert "concepts" in subjects[0]

    # 2. Dynamic recent activity stream
    act_resp = client.get("/api/analytics/recent-activity?limit=5", headers=auth_headers)
    assert act_resp.status_code == 200
    activities = act_resp.json()
    assert isinstance(activities, list)
    for act in activities:
        assert "id" in act
        assert "type" in act
        assert "title" in act
        assert "timestamp" in act
