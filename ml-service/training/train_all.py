"""Train all 3 ML models."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, mean_absolute_error
from training.generate_dataset import generate_dataset
from models import risk_classifier, failure_predictor, health_regressor

FEATURE_COLS = [
    'avg_engine_temp', 'max_engine_temp', 'avg_rpm', 'rpm_spike_count',
    'fuel_level_avg', 'dtc_count', 'critical_dtc_count', 'vehicle_age',
    'mileage', 'idle_ratio', 'harsh_acceleration_score'
]

def train_all():
    print("=" * 50)
    print("EasyCar ML — Training Pipeline")
    print("=" * 50)

    # Generate dataset
    print("\n[1/4] Generating training dataset...")
    df = generate_dataset(5000)
    X = df[FEATURE_COLS].values

    # Train Risk Classifier
    print("\n[2/4] Training Risk Classifier (RandomForest)...")
    y_risk = df['risk_level'].values
    X_train, X_test, y_train, y_test = train_test_split(X, y_risk, test_size=0.2, random_state=42)
    model1 = risk_classifier.train(X_train, y_train)
    acc1 = accuracy_score(y_test, model1.predict(X_test))
    print(f"   Risk Classifier Accuracy: {acc1:.3f}")

    # Train Failure Predictor
    print("\n[3/4] Training Failure Predictor (GradientBoosting)...")
    y_fail = df['failure_component'].values
    X_train, X_test, y_train, y_test = train_test_split(X, y_fail, test_size=0.2, random_state=42)
    model2 = failure_predictor.train(X_train, y_train)
    acc2 = accuracy_score(y_test, model2.predict(X_test))
    print(f"   Failure Predictor Accuracy: {acc2:.3f}")

    # Train Health Regressor
    print("\n[4/4] Training Health Regressor (RandomForest)...")
    y_health = df['health_score'].values
    X_train, X_test, y_train, y_test = train_test_split(X, y_health, test_size=0.2, random_state=42)
    model3 = health_regressor.train(X_train, y_train)
    mae = mean_absolute_error(y_test, model3.predict(X_test))
    print(f"   Health Regressor MAE: {mae:.2f}")

    print("\n" + "=" * 50)
    print("All models trained and saved successfully!")
    print("=" * 50)

if __name__ == '__main__':
    train_all()
