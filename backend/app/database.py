"""Database connection and session management for Retain-AI."""
import os
from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

BACKEND_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

# Resolve database URL: cross-platform resolution for SQLite on Windows, macOS, and Linux
if settings.DATABASE_URL == "sqlite:///:memory:":
    resolved_db_url = settings.DATABASE_URL
elif settings.DATABASE_URL.startswith("sqlite"):
    raw_path = settings.DATABASE_URL.replace("sqlite:///", "")
    # Check if Windows absolute path (e.g. C:\... or C:/...) or Unix absolute path
    is_windows_abs = len(raw_path) > 1 and raw_path[1] == ":"
    is_unix_abs = raw_path.startswith("/") or raw_path.startswith("\\")
    if not (is_windows_abs or is_unix_abs or os.path.isabs(raw_path)):
        # Relative path: anchor to BACKEND_ROOT using platform-agnostic split/join
        clean_rel = raw_path.replace("\\", "/").lstrip("./")
        parts = [p for p in clean_rel.split("/") if p]
        abs_db_path = os.path.abspath(os.path.join(BACKEND_ROOT, *parts))
    else:
        abs_db_path = os.path.abspath(raw_path)

    dir_name = os.path.dirname(abs_db_path)
    if dir_name:
        os.makedirs(dir_name, exist_ok=True)
    
    # Use normalized forward-slash URL format for cross-platform SQLAlchemy compatibility
    normalized_path = abs_db_path.replace("\\", "/")
    resolved_db_url = f"sqlite:///{normalized_path}"
else:
    resolved_db_url = settings.DATABASE_URL

connect_args = {}
if resolved_db_url.startswith("sqlite"):
    connect_args["check_same_thread"] = False

engine = create_engine(
    resolved_db_url,
    connect_args=connect_args,
    echo=False
)

# Enable foreign keys for SQLite
@event.listens_for(Engine, "connect")
def set_sqlite_pragma(dbapi_connection, connection_record):
    if resolved_db_url.startswith("sqlite"):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """Dependency that provides an active database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

