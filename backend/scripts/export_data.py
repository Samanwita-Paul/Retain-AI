"""
CLI Script to export de-identified research records.
Usage:
    python backend/scripts/export_data.py --format json --output research_export.json
    python backend/scripts/export_data.py --format csv --output research_export.csv
"""
import sys
import os
import argparse
import json
import csv

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.database import SessionLocal
from app.models import User, Concept, Question, Attempt, RevisionSession, Prediction, RecallTest


def export_data(format_type: str, output_path: str):
    db = SessionLocal()
    try:
        users = db.query(User).order_by(User.id.asc()).all()
        user_map = {u.id: f"P_{i+1:03d}" for i, u in enumerate(users)}

        tests = db.query(RecallTest).order_by(RecallTest.scheduled_for.asc()).all()
        outcomes_data = []
        for t in tests:
            c = db.query(Concept).filter(Concept.id == t.concept_id).first()
            pred = db.query(Prediction).filter(Prediction.id == t.linked_prediction_id).first() if t.linked_prediction_id else None
            outcomes_data.append({
                "participant_id": user_map.get(t.user_id, "P_UNKNOWN"),
                "recall_test_id": t.id,
                "concept_name": c.name if c else "Unknown",
                "scheduled_for": t.scheduled_for.isoformat() if t.scheduled_for else None,
                "completed_at": t.completed_at.isoformat() if t.completed_at else None,
                "delay_hours": t.delay_hours,
                "score": t.score,
                "recalled": int(t.recalled) if t.recalled is not None else None,
                "predicted_risk_score": pred.risk_score if pred else None,
                "predicted_recall_prob": pred.recall_probability if pred else None,
                "model_name": pred.model_name if pred else None,
                "model_version": pred.model_version if pred else None,
            })

        if format_type == "json":
            with open(output_path, "w", encoding="utf-8") as f:
                json.dump(outcomes_data, f, indent=2)
            print(f"Exported {len(outcomes_data)} research outcome records to {output_path}")
        else:
            with open(output_path, "w", newline="", encoding="utf-8") as f:
                if outcomes_data:
                    writer = csv.DictWriter(f, fieldnames=list(outcomes_data[0].keys()))
                    writer.writeheader()
                    writer.writerows(outcomes_data)
            print(f"Exported {len(outcomes_data)} research outcome records to {output_path}")
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Retain-AI Research Export")
    parser.add_argument("--format", choices=["json", "csv"], default="json")
    parser.add_argument("--output", default="research_export.json")
    args = parser.parse_args()
    export_data(args.format, args.output)

