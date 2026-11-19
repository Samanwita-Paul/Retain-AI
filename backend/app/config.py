"""Configuration settings for Retain-AI backend."""
from typing import List, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict
import os


_BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
_DEFAULT_DB_FILE = os.path.join(_BACKEND_DIR, "database", "retain.db")

class Settings(BaseSettings):
    PROJECT_NAME: str = "Retain-AI"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    SECRET_KEY: str = "retain_ai_insecure_development_secret_key_change_in_production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    DEBUG: bool = False
    
    # Database URL: absolute path to backend/database/retain.db (normalized forward slashes for cross-platform SQLite)
    DATABASE_URL: str = f"sqlite:///{_DEFAULT_DB_FILE.replace(os.sep, '/')}"
    
    # CORS Origins
    CORS_ORIGINS: List[str] = [
        "https://retain-ai.vercel.app",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ]
    
    # Memory modeling parameters
    DEFAULT_HALF_LIFE_HOURS: float = 72.0
    DELAYED_RECALL_THRESHOLD: float = 0.70
    ADMIN_EMAIL: str = "admin@retain.ai"

    # AI Revision Coach (Gemma 4 via Gemini API)
    GEMINI_API_KEY: Optional[str] = None
    GEMMA_MODEL: str = "gemma-4-26b-a4b-it"
    AI_REQUEST_TIMEOUT_SECONDS: float = 30.0

    model_config = SettingsConfigDict(
        env_file=(".env", "backend/.env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()

