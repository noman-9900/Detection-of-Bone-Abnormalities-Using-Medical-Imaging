"""
app/api/health.py
==================
Health check endpoint — verifies model is loaded and device is ready.

GET /api/health  →  model status, device, GPU memory, ensemble weights
"""

from fastapi import APIRouter
from app.services.inference import model_health

router = APIRouter()


@router.get("/health")
def health_check():
    """
    Returns model health status.

    Example response:
    {
      "status": "ok",
      "device": "cuda",
      "model": "Model4Class (EfficientNet-B0 + ResNet-18)",
      "classes": ["fracture", "non-affected", "tumor-benign", "tumor-malignant"],
      "ensemble_weights": {"efficientnet_weight": 0.612, "resnet_weight": 0.391},
      "gpu_memory": {"allocated_mb": 142.3, "reserved_mb": 210.0}
    }
    """
    return model_health()