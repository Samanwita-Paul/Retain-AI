#!/usr/bin/env python3
"""
RETAIN.AI Standalone Backend Runner.
Runs the FastAPI development server with uvicorn.
"""
import sys
import uvicorn
from app.config import settings

def main():
    print(f"[RETAIN.AI] Starting FastAPI Backend on {settings.HOST}:{settings.PORT} (Debug: {settings.DEBUG})")
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
        log_level="info",
    )

if __name__ == "__main__":
    main()

