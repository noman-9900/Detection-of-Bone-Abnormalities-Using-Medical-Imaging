"""
app/main.py
============
FastAPI application entry point.
Routes:
  GET  /api/health                    — model status + device info
  POST /api/predict                   — batch bone classification
  POST /api/explain                   — GradCAM++ heatmap
  GET  /api/explain/image/{filename}  — serve saved heatmap
  POST /api/evaluate                  — run test set evaluation
  GET  /api/evaluation/report         — fetch last eval report
  POST /api/debug/image-stats         — diagnose validator pass/fail
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.predict            import router as predict_router
from app.api.health             import router as health_router
from app.api.explainability_api import router as explain_router
from app.api.debug              import router as debug_router

app = FastAPI(
    title="Bone Abnormality Detection API",
    description=(
        "Medical X-ray classification using EfficientNet-B0 + ResNet-18 ensemble. "
        "Classifies bone X-rays into: fracture, non-affected, tumor-benign, tumor-malignant."
    ),
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router,  prefix="/api", tags=["Health"])
app.include_router(predict_router, prefix="/api", tags=["Prediction"])
app.include_router(explain_router, prefix="/api", tags=["Explainability & Evaluation"])
app.include_router(debug_router,   prefix="/api", tags=["Debug"])


@app.get("/", tags=["Root"])
def root():
    return {
        "message": "Bone Abnormality Detection API v2.0",
        "docs":    "/docs",
        "health":  "/api/health",
    }