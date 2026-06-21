"""Model 1 — Fault Risk Classifier (RandomForestClassifier)"""
from sklearn.ensemble import RandomForestClassifier
import joblib, os

MODEL_PATH = os.path.join(os.path.dirname(__file__), '..', 'datasets', 'risk_classifier.joblib')

def create_model():
    return RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42, class_weight='balanced')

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
    proba = model.predict_proba(X)[0]
    confidence = float(max(proba))
    label_map = {0: 'low', 1: 'medium', 2: 'high'}
    return label_map.get(int(pred), 'medium'), confidence
