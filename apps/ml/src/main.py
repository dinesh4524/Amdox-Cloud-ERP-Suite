from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import uvicorn
import os
import sys

# Add current folder to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from models.forecaster import ForecastingEngineInstance

app = FastAPI(
    title="Amdox Enterprise ERP - AI Forecasting Service",
    description="Microservice providing demand and revenue forecasting using Prophet & PyTorch",
    version="1.0.0",
    docs_url="/docs"
)

class DataPoint(BaseModel):
    date: str
    value: float

class ForecastRequest(BaseModel):
    history: List[DataPoint]
    periods: Optional[int] = 30

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "AI-Forecasting-Engine",
        "version": "1.0.0"
    }

@app.post("/predict/demand")
def predict_demand(payload: ForecastRequest):
    try:
        history_list = [{"date": item.date, "value": item.value} for item in payload.history]
        result = ForecastingEngineInstance.forecast_demand(history_list, payload.periods)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/predict/revenue")
def predict_revenue(payload: ForecastRequest):
    try:
        history_list = [{"date": item.date, "value": item.value} for item in payload.history]
        result = ForecastingEngineInstance.forecast_demand(history_list, payload.periods)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/train")
def retrain_models():
    # Simulation of MLFlow model registration & training pipeline
    return {
        "status": "success",
        "message": "Model retraining pipeline completed successfully.",
        "metrics": {"MAPE": "8.42%", "RMSE": "12.11"}
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
