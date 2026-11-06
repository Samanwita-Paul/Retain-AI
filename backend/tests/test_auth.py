"""
Tests for User Authentication, Registration, and JWT Security.
"""
from app.services.auth_service import verify_password


def test_user_registration_success(client):
    """Test standard student registration."""
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Jane Doe",
            "email": "jane@example.com",
            "password": "securepassword123"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "jane@example.com"
    assert data["user"]["name"] == "Jane Doe"


def test_user_registration_duplicate_email(client, test_user):
    """Test duplicate registration rejection."""
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Another Name",
            "email": test_user.email,
            "password": "anotherpassword123"
        }
    )
    assert response.status_code == 400
    assert "already exists" in response.json()["detail"].lower()


def test_user_login_success(client, test_user):
    """Test successful student login."""
    response = client.post(
        "/api/auth/login",
        json={
            "email": test_user.email,
            "password": "password123"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["id"] == test_user.id


def test_user_login_invalid_credentials(client, test_user):
    """Test invalid password rejection."""
    response = client.post(
        "/api/auth/login",
        json={
            "email": test_user.email,
            "password": "wrongpassword"
        }
    )
    assert response.status_code == 401
    assert "incorrect email or password" in response.json()["detail"].lower()


def test_get_current_user_profile(client, auth_headers, test_user):
    """Test retrieving user profile via authenticated /me endpoint."""
    response = client.get("/api/auth/me", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == test_user.email
    assert data["id"] == test_user.id


def test_unauthenticated_request_rejected(client):
    """Test that protected endpoints reject missing tokens."""
    response = client.get("/api/auth/me")
    assert response.status_code == 401


def test_dev_bypass_student(client):
    """Test instant dev bypass as demo student."""
    response = client.post("/api/auth/dev-bypass?role=student")
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "student@retain.ai"
    assert data["user"]["is_admin"] is False


def test_dev_bypass_admin(client):
    """Test instant dev bypass as research admin."""
    response = client.post("/api/auth/dev-bypass?role=admin")
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "admin@retain.ai"
    assert data["user"]["is_admin"] is True


