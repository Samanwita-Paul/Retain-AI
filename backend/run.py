#!/usr/bin/env python3
"""
RETAIN.AI Standalone Backend Runner.
Runs the FastAPI development server with uvicorn.
Cross-platform compatible on Windows, macOS, and Linux.
"""
import os
import sys

_BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
if _BACKEND_DIR not in sys.path:
    sys.path.insert(0, _BACKEND_DIR)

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

