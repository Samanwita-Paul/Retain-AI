"""
CLI Script to train and evaluate ML models for Retain-AI.
Usage:
    python backend/scripts/train_model.py
"""
import sys
import os
import json

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.database import SessionLocal
from app.ml.train import train_and_evaluate_models


def main():
    print("Initiating ML training and chronological evaluation pipeline...")
    db = SessionLocal()
    try:
        results = train_and_evaluate_models(db)
        print("\n--- Training Results ---")
        print(json.dumps(results, indent=2))
    finally:
        db.close()


if __name__ == "__main__":
    main()

