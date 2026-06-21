"""
Feature Extractor — Validates and transforms raw features for ML models.
"""
import numpy as np

FEATURE_NAMES = [
    'avg_engine_temp', 'max_engine_temp', 'avg_rpm', 'rpm_spike_count',
    'fuel_level_avg', 'dtc_count', 'critical_dtc_count', 'vehicle_age',
    'mileage', 'idle_ratio', 'harsh_acceleration_score'
]

FEATURE_DEFAULTS = {
    'avg_engine_temp': 85.0, 'max_engine_temp': 90.0, 'avg_rpm': 2000.0,
    'rpm_spike_count': 0, 'fuel_level_avg': 50.0, 'dtc_count': 0,
    'critical_dtc_count': 0, 'vehicle_age': 3, 'mileage': 30000,
    'idle_ratio': 0.3, 'harsh_acceleration_score': 0.1
}

def extract_features(raw_features: dict) -> np.ndarray:
    """Convert raw feature dict to ordered numpy array."""
    values = []
    for name in FEATURE_NAMES:
        val = raw_features.get(name, FEATURE_DEFAULTS.get(name, 0))
        try:
            values.append(float(val))
        except (TypeError, ValueError):
            values.append(float(FEATURE_DEFAULTS.get(name, 0)))
    return np.array(values).reshape(1, -1)

def validate_features(raw_features: dict) -> bool:
    """Check if at least some meaningful features are present."""
    provided = sum(1 for name in FEATURE_NAMES if name in raw_features and raw_features[name] is not None)
    return provided >= 3
