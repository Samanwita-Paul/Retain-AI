"""
Test configuration, database fixtures, and TestClient setup for Retain-AI.
Uses an isolated in-memory SQLite database with foreign keys enabled for fast, clean testing.
Cross-platform compatible on Windows, macOS, and Linux.
"""
import os
import sys

# Ensure backend root is on sys.path for cross-platform imports without requiring PYTHONPATH env var
_BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if _BACKEND_DIR not in sys.path:
    sys.path.insert(0, _BACKEND_DIR)

import pytest
from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient

from app.database import Base, get_db
from app.main import app
from app.models import User, Subject, Concept, Question
from app.services.auth_service import get_password_hash, create_access_token

# In-memory test SQLite engine with StaticPool so all threads/sessions share the same DB
TEST_DATABASE_URL = "sqlite:///:memory:"
test_engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool
)


@event.listens_for(test_engine, "connect")
def set_sqlite_pragma(dbapi_connection, connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


@pytest.fixture(scope="function")
def db_session():
    """Provides a fresh, isolated database session per test function."""
    Base.metadata.create_all(bind=test_engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=test_engine)


@pytest.fixture(scope="function")
def client(db_session):
    """Provides a TestClient with the database dependency overridden."""
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def test_user(db_session):
    """Creates a standard test student user."""
    user = User(
        name="Test Student",
        email="teststudent@retain.ai",
        password_hash=get_password_hash("password123"),
        is_admin=False,
        is_active=True
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def test_admin(db_session):
    """Creates an administrative research user."""
    admin = User(
        name="Test Admin",
        email="admin@retain.ai",
        password_hash=get_password_hash("admin123"),
        is_admin=True,
        is_active=True
    )
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)
    return admin


@pytest.fixture
def auth_headers(test_user):
    """Provides Bearer Authorization headers for test_user."""
    token = create_access_token({"sub": str(test_user.id), "email": test_user.email})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def admin_headers(test_admin):
    """Provides Bearer Authorization headers for test_admin."""
    token = create_access_token({"sub": str(test_admin.id), "email": test_admin.email})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def test_curriculum(db_session):
    """Creates a sample subject, concept, and question."""
    subject = Subject(name="Computer Science", description="CS fundamentals")
    db_session.add(subject)
    db_session.flush()

    concept = Concept(
        subject_id=subject.id,
        name="Recursion",
        description="Recursive concepts",
        difficulty_level=2,
        is_active=True
    )
    db_session.add(concept)
    db_session.flush()

    q1 = Question(
        concept_id=concept.id,
        prompt="What terminates recursion?",
        option_a="A while loop",
        option_b="A base case",
        option_c="Stack overflow",
        option_d="A break statement",
        correct_option="B",
        explanation="A base case halts recursive calls.",
        is_active=True
    )
    q2 = Question(
        concept_id=concept.id,
        prompt="What is the default memory structure for recursion?",
        option_a="Heap",
        option_b="Call Stack",
        option_c="Queue",
        option_d="Linked List",
        correct_option="B",
        explanation="Call stack stores activation frames.",
        is_active=True
    )
    db_session.add_all([q1, q2])
    db_session.commit()
    db_session.refresh(subject)
    db_session.refresh(concept)
    db_session.refresh(q1)
    db_session.refresh(q2)

    return {"subject": subject, "concept": concept, "questions": [q1, q2]}
