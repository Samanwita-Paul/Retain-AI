"""
Tests for Delayed Recall Scheduling, Outcome Evaluation, and Linkage to Prediction.
"""
from datetime import datetime, timedelta, timezone
from app.models import RecallTest, Prediction, Attempt


def test_delayed_recall_scheduling_and_prediction_linkage(client, auth_headers, test_curriculum, db_session, test_user):
    """Verifies that scheduling a delayed recall test generates and links a baseline prediction."""
    concept_id = test_curriculum["concept"].id
    q = test_curriculum["questions"][0]

    # First record an initial attempt so prediction can be calculated
    client.post(
        "/api/attempt",
        headers=auth_headers,
        json={
            "question_id": q.id,
            "selected_option": "B",
            "response_time_seconds": 12.0,
            "confidence": 4
        }
    )

    scheduled_time = datetime.now(timezone.utc) + timedelta(hours=72)
    resp = client.post(
        "/api/recall/schedule",
        headers=auth_headers,
        json={
            "concept_id": concept_id,
            "scheduled_for": scheduled_time.isoformat(),
            "target_horizon_hours": 72.0
        }
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["linked_prediction_id"] is not None
    assert data["completed_at"] is None

    test_id = data["id"]

    # Submit delayed recall answers
    submit_resp = client.post(
        f"/api/recall/{test_id}/submit",
        headers=auth_headers,
        json={
            "answers": [
                {
                    "question_id": q.id,
                    "selected_option": "B",  # Correct
                    "confidence": 5,
                    "response_time_seconds": 10.0
                }
            ]
        }
    )
    assert submit_resp.status_code == 200
    sub_data = submit_resp.json()
    assert sub_data["completed_at"] is not None
    assert sub_data["score"] == 1.0
    assert sub_data["recalled"] is True
    assert sub_data["delay_hours"] is not None
    assert sub_data["linked_prediction_id"] == data["linked_prediction_id"]

