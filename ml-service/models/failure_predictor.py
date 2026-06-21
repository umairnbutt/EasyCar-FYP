"""Model 2 — Component Failure Predictor (GradientBoostingClassifier)"""
from sklearn.ensemble import GradientBoostingClassifier
import joblib, os

MODEL_PATH = os.path.join(os.path.dirname(__file__), '..', 'datasets', 'failure_predictor.joblib')
COMPONENTS = ['Engine', 'Cooling System', 'Fuel System', 'Ignition System', 'Transmission']

def create_model():
    return GradientBoostingClassifier(n_estimators=100, max_depth=5, learning_rate=0.1, random_state=42)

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
    idx = int(pred)
    component = COMPONENTS[idx] if idx < len(COMPONENTS) else 'Engine'
    return component, confidence
