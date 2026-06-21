"""Unified Inference Pipeline — loads all 3 models and runs predictions."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from models import risk_classifier, failure_predictor, health_regressor
from utils.feature_extractor import extract_features, validate_features

class InferencePipeline:
    def __init__(self):
        self.risk_model = risk_classifier.load()
        self.failure_model = failure_predictor.load()
        self.health_model = health_regressor.load()
        self.models_loaded = all([self.risk_model, self.failure_model, self.health_model])
        if self.models_loaded:
            print("All 3 ML models loaded successfully.")
        else:
            print("WARNING: Some models not found. Run training/train_all.py first.")

    def predict(self, raw_features: dict) -> dict:
        if not validate_features(raw_features):
            raise ValueError("Insufficient features for prediction (need at least 3).")

        X = extract_features(raw_features)

        # Model 1: Risk level
        if self.risk_model:
            risk_level, risk_conf = risk_classifier.predict(self.risk_model, X)
        else:
            risk_level, risk_conf = 'medium', 0.5

        # Model 2: Failure prediction
        if self.failure_model:
            predicted_failure, fail_conf = failure_predictor.predict(self.failure_model, X)
        else:
            predicted_failure, fail_conf = 'None', 0.5

        # Model 3: Health score
        if self.health_model:
            health_score = health_regressor.predict(self.health_model, X)
        else:
            health_score = 70.0

        # Maintenance logic
        maintenance_required = (risk_level in ['medium', 'high']) or (health_score < 65)

        # Average confidence
        confidence = round((risk_conf + fail_conf) / 2, 3)

        # If risk is low and health is high, component prediction is "None"
        if risk_level == 'low' and health_score > 80:
            predicted_failure = 'None'

        return {
            'risk_level': risk_level,
            'predicted_failure': predicted_failure,
            'maintenance_required': maintenance_required,
            'predicted_health_score': health_score,
            'confidence_score': confidence,
        }
