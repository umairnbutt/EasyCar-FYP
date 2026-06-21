"""Validators for ML service input."""

def validate_prediction_input(features: dict) -> list:
    errors = []
    if not isinstance(features, dict):
        errors.append("features must be a dictionary")
        return errors
    numeric_fields = ['avg_engine_temp', 'max_engine_temp', 'avg_rpm', 'rpm_spike_count',
                      'fuel_level_avg', 'dtc_count', 'critical_dtc_count', 'vehicle_age',
                      'mileage', 'idle_ratio', 'harsh_acceleration_score']
    for field in numeric_fields:
        if field in features and features[field] is not None:
            try:
                float(features[field])
            except (TypeError, ValueError):
                errors.append(f"{field} must be numeric")
    return errors
