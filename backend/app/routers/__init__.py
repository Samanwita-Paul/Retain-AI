"""Routers package export."""
from app.routers.auth import router as auth_router
from app.routers.subjects import router as subjects_router
from app.routers.quiz import router as quiz_router
from app.routers.revisions import router as revisions_router
from app.routers.queue import router as queue_router
from app.routers.recall import router as recall_router
from app.routers.analytics import router as analytics_router
from app.routers.admin import router as admin_router
from app.routers.ai_coach import router as ai_coach_router

__all__ = [
    "auth_router",
    "subjects_router",
    "quiz_router",
    "revisions_router",
    "queue_router",
    "recall_router",
    "analytics_router",
    "admin_router",
    "ai_coach_router",
]

