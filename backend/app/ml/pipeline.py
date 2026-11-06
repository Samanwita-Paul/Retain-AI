"""
Machine Learning Pipeline definitions for Retain-AI.
Constructs scikit-learn Pipelines for Logistic Regression and Random Forest.
"""
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier

FEATURE_NAMES = [
    "effective_elapsed_hours",
    "attempt_count",
    "revision_count",
    "accuracy",
    "recent_accuracy",
    "recent_error_rate",
    "response_time_mean",
    "confidence_mean",
    "confidence_accuracy_gap",
    "correct_streak",
    "concept_difficulty",
]


def create_logistic_regression_pipeline() -> Pipeline:
    """Create an interpretable linear baseline pipeline."""
    return Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
        ("classifier", LogisticRegression(penalty="l2", C=1.0, random_state=42, class_weight="balanced")),
    ])


def create_random_forest_pipeline() -> Pipeline:
    """Create a tree-based comparison pipeline."""
    return Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("classifier", RandomForestClassifier(n_estimators=100, max_depth=4, random_state=42, class_weight="balanced")),
    ])

