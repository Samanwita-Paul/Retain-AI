"""
Tests for Feature Engineering, Leakage Prevention, Mathematical Baseline, and Queue Ranking.
"""
from datetime import datetime, timedelta, timezone
from app.models import Attempt, RevisionSession
from app.services.features import extract_concept_features
from app.services.scoring import calculate_baseline_risk, generate_and_store_prediction


def test_missing_history_handled_explicitly(db_session, test_user, test_curriculum):
    """Features and baseline risk handle zero-history cleanly without crash or false precision."""
    concept_id = test_curriculum["concept"].id
    features = extract_concept_features(db_session, test_user.id, concept_id)
    assert features["has_history"] is False
    assert features["attempt_count"] == 0
    assert features["accuracy"] is None

    risk, recall_prob, band, explanation = calculate_baseline_risk(features)
    assert risk is None
    assert recall_prob is None
    assert band == "Insufficient data"


def test_feature_leakage_prevention(db_session, test_user, test_curriculum):
    """Ensures features as of timestamp T do NOT include attempts or revisions after T."""
    concept_id = test_curriculum["concept"].id
    q1 = test_curriculum["questions"][0]
    q2 = test_curriculum["questions"][1]

    t0 = datetime(2026, 1, 10, 12, 0, 0, tzinfo=timezone.utc)
    t_future = t0 + timedelta(days=2)

    # Attempt 1 at t0
    db_session.add(Attempt(
        user_id=test_user.id,
        question_id=q1.id,
        selected_option="B",
        is_correct=True,
        response_time_seconds=10.0,
        confidence=4,
        attempted_at=t0
    ))
    db_session.commit()

    # Attempt 2 at t_future
    db_session.add(Attempt(
        user_id=test_user.id,
        question_id=q2.id,
        selected_option="A",
        is_correct=False,
        response_time_seconds=15.0,
        confidence=2,
        attempted_at=t_future
    ))
    db_session.commit()

    # Features calculated as of t0 + 1 hour (BEFORE t_future)
    features_as_of_t0 = extract_concept_features(db_session, test_user.id, concept_id, as_of_time=t0 + timedelta(hours=1))

    # Must only reflect the 1 attempt at t0, not the future attempt
    assert features_as_of_t0["attempt_count"] == 1
    assert features_as_of_t0["accuracy"] == 1.0


def test_baseline_risk_monotonic_increase_with_elapsed_time():
    """Verifies that as elapsed time Δ increases, recall probability decreases and risk increases."""
    features_recent = {
        "has_history": True,
        "effective_elapsed_hours": 2.0,
        "accuracy": 0.8,
        "confidence_mean": 4.0,
        "correct_streak": 2,
    }
    risk_recent, recall_recent, band_recent, _ = calculate_baseline_risk(features_recent)

    features_delayed = {
        "has_history": True,
        "effective_elapsed_hours": 96.0,  # 4 days later
        "accuracy": 0.8,
        "confidence_mean": 4.0,
        "correct_streak": 2,
    }
    risk_delayed, recall_delayed, band_delayed, _ = calculate_baseline_risk(features_delayed)

    assert 0.0 <= risk_recent <= 1.0
    assert 0.0 <= risk_delayed <= 1.0
    assert risk_delayed > risk_recent
    assert recall_recent > recall_delayed


def test_revision_queue_sorting_and_insufficient_data(client, auth_headers, test_curriculum, db_session, test_user):
    """Verifies that revision queue returns high risk first and insufficient data at bottom."""
    concept_id = test_curriculum["concept"].id
    q = test_curriculum["questions"][0]

    # Create an attempt 5 days ago to generate high forgetting risk
    old_time = datetime.now(timezone.utc) - timedelta(days=5)
    db_session.add(Attempt(
        user_id=test_user.id,
        question_id=q.id,
        selected_option="B",
        is_correct=True,
        response_time_seconds=12.0,
        confidence=3,
        attempted_at=old_time
    ))
    db_session.commit()

    resp = client.get("/api/revision-queue", headers=auth_headers)
    assert resp.status_code == 200
    queue = resp.json()
    assert len(queue) >= 1

    # Items with risk score should come before items with None risk_score
    risk_items = [item for item in queue if item["risk_score"] is not None]
    insufficient_items = [item for item in queue if item["risk_score"] is None]

    if risk_items and insufficient_items:
        # First item in queue must be a risk item
        assert queue[0]["risk_score"] is not None
        # Insufficient item must come after
        assert queue[-1]["risk_band"] == "Insufficient data"

