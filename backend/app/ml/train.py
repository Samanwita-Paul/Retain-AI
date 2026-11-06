"""
Training and evaluation module for Retain-AI forgetting prediction models.
Implements chronological train-test split, leakage-aware pipeline fitting,
and metrics computation (Brier score, ROC-AUC, Precision, Recall, F1).
"""
import os
import json
import joblib
import numpy as np
import pandas as pd
from datetime import datetime, timezone
from typing import Dict, Any, Tuple, Optional
from sqlalchemy.orm import Session
from sklearn.metrics import (
    roc_auc_score, brier_score_loss, log_loss,
    accuracy_score, precision_score, recall_score, f1_score
)
from app.models import RecallTest, Prediction
from app.ml.pipeline import (
    FEATURE_NAMES,
    create_logistic_regression_pipeline,
    create_random_forest_pipeline
)

ARTIFACT_DIR = os.path.join(os.path.dirname(__file__), "artifacts")


def extract_training_dataset(db: Session) -> pd.DataFrame:
    """
    Extract genuine delayed-recall outcomes and their linked prediction features.
    Target y = 1 if forgotten (recalled == False), y = 0 if retained (recalled == True).
    """
    tests = (
        db.query(RecallTest)
        .filter(RecallTest.completed_at.isnot(None), RecallTest.recalled.isnot(None))
        .order_by(RecallTest.completed_at.asc())
        .all()
    )

    rows = []
    for t in tests:
        # Load feature snapshot from linked prediction if available
        features = {}
        baseline_risk = None
        if t.linked_prediction_id:
            pred = db.query(Prediction).filter(Prediction.id == t.linked_prediction_id).first()
            if pred and pred.feature_snapshot_json:
                try:
                    features = json.loads(pred.feature_snapshot_json)
                    baseline_risk = pred.risk_score
                except Exception:
                    pass

        row = {
            "test_id": t.id,
            "user_id": t.user_id,
            "concept_id": t.concept_id,
            "completed_at": t.completed_at,
            "delay_hours": t.delay_hours or 0.0,
            "baseline_risk": baseline_risk,
            "y_forgotten": 1 if not t.recalled else 0,
        }

        # Populate features
        for f in FEATURE_NAMES:
            row[f] = features.get(f, np.nan)

        rows.append(row)

    return pd.DataFrame(rows)


def train_and_evaluate_models(db: Session) -> Dict[str, Any]:
    """
    Train and evaluate Logistic Regression and Random Forest models on completed tests.
    """
    os.makedirs(ARTIFACT_DIR, exist_ok=True)
    df = extract_training_dataset(db)

    total_records = len(df)
    if total_records < 4:
        return {
            "status": "insufficient_data",
            "message": f"Collected {total_records} delayed recall records. Minimum 4 required for evaluation split.",
            "total_records": total_records,
            "active_model": "half_life_baseline (v1.0.0-baseline)",
        }

    # Chronological split: earliest 70% for train, latest 30% for test
    split_idx = max(2, int(total_records * 0.7))
    train_df = df.iloc[:split_idx]
    test_df = df.iloc[split_idx:]

    X_train = train_df[FEATURE_NAMES]
    y_train = train_df["y_forgotten"]
    X_test = test_df[FEATURE_NAMES]
    y_test = test_df["y_forgotten"]

    results = {
        "status": "success",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "train_samples": len(train_df),
        "test_samples": len(test_df),
        "class_balance_train": y_train.value_counts().to_dict(),
        "class_balance_test": y_test.value_counts().to_dict(),
        "models": {},
    }

    # 1. Baseline Model Evaluation on test set
    if "baseline_risk" in test_df.columns and test_df["baseline_risk"].notnull().any():
        base_preds = test_df["baseline_risk"].fillna(0.5).values
        base_binary = (base_preds >= 0.5).astype(int)
        results["models"]["half_life_baseline"] = {
            "brier_score": round(float(brier_score_loss(y_test, base_preds)), 4),
            "accuracy": round(float(accuracy_score(y_test, base_binary)), 4),
        }

    # 2. Logistic Regression
    lr_pipe = create_logistic_regression_pipeline()
    lr_pipe.fit(X_train, y_train)
    lr_probs = lr_pipe.predict_proba(X_test)[:, 1] if len(np.unique(y_train)) > 1 else np.full(len(X_test), 0.5)
    lr_preds = (lr_probs >= 0.5).astype(int)

    lr_metrics = {
        "brier_score": round(float(brier_score_loss(y_test, lr_probs)), 4),
        "accuracy": round(float(accuracy_score(y_test, lr_preds)), 4),
    }
    if len(np.unique(y_test)) > 1:
        lr_metrics["roc_auc"] = round(float(roc_auc_score(y_test, lr_probs)), 4)
        lr_metrics["f1"] = round(float(f1_score(y_test, lr_preds, zero_division=0)), 4)
    results["models"]["logistic_regression"] = lr_metrics

    # Save artifact
    joblib.dump(lr_pipe, os.path.join(ARTIFACT_DIR, "logistic_regression.joblib"))

    # 3. Random Forest
    rf_pipe = create_random_forest_pipeline()
    rf_pipe.fit(X_train, y_train)
    rf_probs = rf_pipe.predict_proba(X_test)[:, 1] if len(np.unique(y_train)) > 1 else np.full(len(X_test), 0.5)
    rf_preds = (rf_probs >= 0.5).astype(int)

    rf_metrics = {
        "brier_score": round(float(brier_score_loss(y_test, rf_probs)), 4),
        "accuracy": round(float(accuracy_score(y_test, rf_preds)), 4),
    }
    if len(np.unique(y_test)) > 1:
        rf_metrics["roc_auc"] = round(float(roc_auc_score(y_test, rf_probs)), 4)
        rf_metrics["f1"] = round(float(f1_score(y_test, rf_preds, zero_division=0)), 4)
    results["models"]["random_forest"] = rf_metrics

    joblib.dump(rf_pipe, os.path.join(ARTIFACT_DIR, "random_forest.joblib"))

    # Save metadata
    with open(os.path.join(ARTIFACT_DIR, "model_metadata.json"), "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)

    return results

