"""
Tests for Privacy, Cross-User Isolation, and Research Admin Export Guardrails.
"""
from app.models import User, RevisionSession
from app.services.auth_service import get_password_hash, create_access_token


def test_user_a_cannot_complete_user_b_revision(client, db_session, test_user, test_curriculum):
    """User B cannot alter or complete User A's revision session."""
    # Create User B
    user_b = User(
        name="Student B",
        email="student_b@retain.ai",
        password_hash=get_password_hash("pass123"),
        is_admin=False
    )
    db_session.add(user_b)
    db_session.commit()
    token_b = create_access_token({"sub": str(user_b.id), "email": user_b.email})
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # User A starts revision
    token_a = create_access_token({"sub": str(test_user.id), "email": test_user.email})
    headers_a = {"Authorization": f"Bearer {token_a}"}

    start_resp = client.post(
        "/api/revision/start",
        headers=headers_a,
        json={"concept_id": test_curriculum["concept"].id}
    )
    session_id = start_resp.json()["id"]

    # User B attempts to complete User A's session -> must be rejected 403 Forbidden
    comp_resp = client.post(
        f"/api/revision/{session_id}/complete",
        headers=headers_b,
        json={"duration_seconds": 600.0}
    )
    assert comp_resp.status_code == 403


def test_non_admin_cannot_access_research_export(client, auth_headers):
    """Standard student account cannot access de-identified research export."""
    resp = client.get("/api/admin/export", headers=auth_headers)
    assert resp.status_code == 403


def test_admin_can_access_research_export(client, admin_headers):
    """Authorized research admin can export dataset."""
    resp = client.get("/api/admin/export?format=json", headers=admin_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "attempts" in data
    assert "export_metadata" in data

