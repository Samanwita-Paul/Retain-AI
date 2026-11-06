"""
Tests for Revision Session Lifecycle, Duration, and Ownership.
"""
from app.models import RevisionSession


def test_revision_start_and_complete_lifecycle(client, auth_headers, test_curriculum, db_session, test_user):
    """Verifies that starting and completing a revision logs timestamps and duration."""
    concept_id = test_curriculum["concept"].id

    # 1. Start revision
    start_resp = client.post(
        "/api/revision/start",
        headers=auth_headers,
        json={
            "concept_id": concept_id,
            "revision_type": "concept_review",
            "notes": "Starting revision on recursion."
        }
    )
    assert start_resp.status_code == 201
    start_data = start_resp.json()
    session_id = start_data["id"]
    assert start_data["completed_at"] is None
    assert start_data["duration_seconds"] == 0.0

    # 2. Complete revision
    comp_resp = client.post(
        f"/api/revision/{session_id}/complete",
        headers=auth_headers,
        json={
            "duration_seconds": 1200.0,
            "notes": "Completed practice on base cases."
        }
    )
    assert comp_resp.status_code == 200
    comp_data = comp_resp.json()
    assert comp_data["completed_at"] is not None
    assert comp_data["duration_seconds"] == 1200.0

    # Check DB
    db_session_obj = db_session.query(RevisionSession).filter(RevisionSession.id == session_id).first()
    assert db_session_obj.completed_at is not None
    assert db_session_obj.duration_seconds == 1200.0


def test_revision_negative_duration_rejected(client, auth_headers, test_curriculum):
    """Schema rejects negative duration."""
    concept_id = test_curriculum["concept"].id
    start_resp = client.post(
        "/api/revision/start",
        headers=auth_headers,
        json={"concept_id": concept_id}
    )
    session_id = start_resp.json()["id"]

    comp_resp = client.post(
        f"/api/revision/{session_id}/complete",
        headers=auth_headers,
        json={"duration_seconds": -15.0}
    )
    assert comp_resp.status_code == 422


def test_revision_history_retrieval(client, auth_headers, test_curriculum):
    """Test retrieving student revision history."""
    concept_id = test_curriculum["concept"].id
    # Start and complete one
    start = client.post("/api/revision/start", headers=auth_headers, json={"concept_id": concept_id})
    s_id = start.json()["id"]
    client.post(f"/api/revision/{s_id}/complete", headers=auth_headers, json={"duration_seconds": 300.0})

    history_resp = client.get("/api/revision/history", headers=auth_headers)
    assert history_resp.status_code == 200
    history = history_resp.json()
    assert len(history) >= 1
    assert history[0]["id"] == s_id

