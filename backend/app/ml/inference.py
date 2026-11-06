"""
Inference engine for Retain-AI forgetting predictions.
Loads calibrated ML model if trained, or seamlessly uses the mathematical baseline.
"""
import os
import joblib
import pandas as pd
from typing import Dict, Any, Tuple, Optional
from app.ml.pipeline import FEATURE_NAMES
from app.services.scoring import calculate_baseline_risk

ARTIFACT_DIR = os.path.join(os.path.dirname(__file__), "artifacts")


def predict_forgetting_risk(
    features: Dict[str, Any],
    preferred_model: str = "auto"
) -> Tuple[Optional[float], Optional[float], str, str, str, str]:
    """
    Predict forgetting risk.
    Returns:
        (risk_score, recall_prob, risk_band, explanation, model_name, model_version)
    """
    if not features.get("has_history"):
        return (
            None,
            None,
            "Insufficient data",
            "No historical attempts or revisions recorded.",
            "half_life_baseline",
            "v1.0.0-baseline"
        )

    # Check if a trained ML artifact exists
    lr_path = os.path.join(ARTIFACT_DIR, "logistic_regression.joblib")
    if preferred_model in ("auto", "logistic_regression") and os.path.exists(lr_path):
        try:
            model = joblib.load(lr_path)
            row_df = pd.DataFrame([{f: features.get(f) for f in FEATURE_NAMES}])
            prob_forgotten = float(model.predict_proba(row_df)[0, 1])
            risk_score = round(max(0.0, min(1.0, prob_forgotten)), 4)
            recall_prob = round(1.0 - risk_score, 4)

            band = "Higher risk" if risk_score >= 0.70 else ("Moderate risk" if risk_score >= 0.40 else "Lower risk")
            explanation = (
                f"ML model (Logistic Regression) estimated forgetting probability at {risk_score * 100:.1f}% "
                f"based on historical accuracy and response intervals."
            )
            return risk_score, recall_prob, band, explanation, "logistic_regression", "v1.1.0-logreg"
        except Exception:
            pass

    # Default to mathematical half-life baseline
    risk_score, recall_prob, band, explanation = calculate_baseline_risk(features)
    return risk_score, recall_prob, band, explanation, "half_life_baseline", "v1.0.0-baseline"

