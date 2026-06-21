"""Model 3 — Health Score Regressor (RandomForestRegressor)"""
from sklearn.ensemble import RandomForestRegressor
import joblib, os
import numpy as np

MODEL_PATH = os.path.join(os.path.dirname(__file__), '..', 'datasets', 'health_regressor.joblib')

def create_model():
    return RandomForestRegressor(n_estimators=100, max_depth=12, random_state=42)

def train(X, y):
    model = create_model()
    model.fit(X, y)
    joblib.dump(model, MODEL_PATH)
    return model

def load():
    if os.path.exists(MODEL_PATH):
        return joblib.load(MODEL_PATH)
    return None

def predict(model, X):
    pred = model.predict(X)[0]
    score = float(np.clip(pred, 0, 100))
    return round(score, 1)
