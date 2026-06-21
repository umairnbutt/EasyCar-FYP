"""
EasyCar ML Service — FastAPI Application
Serves 3 ML models: Risk Classifier, Failure Predictor, Health Regressor
Production-ready with proper validation, error handling, and security.
"""
import os
import time
import logging
from fastapi import FastAPI, HTTPException, Header, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, field_validator
from typing import Optional, Dict, Any
from inference.pipeline import InferencePipeline
from utils.validators import validate_prediction_input

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger("easycar-ml")

app = FastAPI(
    title="EasyCar ML Service",
    version="1.0.0",
    description="Predictive automotive intelligence — Risk classification, failure prediction, health scoring",
    docs_url="/docs" if os.getenv("NODE_ENV") != "production" else None,
    redoc_url=None,
)

# CORS — restrict in production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5000", "http://127.0.0.1:5000"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "X-API-Key"],
)

API_KEY = os.getenv("ML_API_KEY", "easycar_ml_secret_key_2026")

# Initialize inference pipeline
pipeline = InferencePipeline()

# Request/Response models
class FeatureInput(BaseModel):
    features: Dict[str, Any]

    @field_validator('features')
    @classmethod
    def validate_features(cls, v):
        if not isinstance(v, dict):
            raise ValueError('features must be a dictionary')
        if len(v) == 0:
            raise ValueError('features cannot be empty')
        return v

class PredictionResponse(BaseModel):
    risk_level: str
    predicted_failure: str
    maintenance_required: bool
    predicted_health_score: float
    confidence_score: float

class HealthResponse(BaseModel):
    status: str
    models_loaded: bool
    version: str
    uptime_seconds: float

# Track server start time
START_TIME = time.time()

def verify_api_key(x_api_key: Optional[str] = None):
    """Verify API key for protected endpoints."""
    if API_KEY and x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid or missing API key")

@app.get("/health", response_model=HealthResponse)
def health():
    """Health check endpoint — no authentication required."""
    return HealthResponse(
        status="healthy",
        models_loaded=pipeline.models_loaded,
        version="1.0.0",
        uptime_seconds=round(time.time() - START_TIME, 1),
    )

@app.post("/predict", response_model=PredictionResponse)
def predict(data: FeatureInput, x_api_key: Optional[str] = Header(None)):
    """Run ML prediction on vehicle diagnostic features."""
    verify_api_key(x_api_key)

    # Validate input features
    errors = validate_prediction_input(data.features)
    if errors:
        raise HTTPException(status_code=422, detail=f"Validation errors: {'; '.join(errors)}")

    if not pipeline.models_loaded:
        logger.warning("Models not loaded — run training/train_all.py first")
        raise HTTPException(
            status_code=503,
            detail="ML models not loaded. Please run the training pipeline first."
        )

    try:
        start = time.time()
        result = pipeline.predict(data.features)
        elapsed = round((time.time() - start) * 1000, 1)
        logger.info(f"Prediction completed in {elapsed}ms — risk={result['risk_level']}, health={result['predicted_health_score']}")
        return PredictionResponse(**result)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        logger.error(f"Prediction error: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal prediction error. Please check input features.")

@app.get("/models/status")
def model_status(x_api_key: Optional[str] = Header(None)):
    """Get detailed model status."""
    verify_api_key(x_api_key)
    return {
        "risk_classifier": pipeline.risk_model is not None,
        "failure_predictor": pipeline.failure_model is not None,
        "health_regressor": pipeline.health_model is not None,
        "all_loaded": pipeline.models_loaded,
    }

# Suppress stack traces in production
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled error: {str(exc)}")
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"},
    )

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("ML_PORT", "8000"))
    uvicorn.run(app, host="0.0.0.0", port=port)
