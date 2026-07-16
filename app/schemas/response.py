# ==========================================
# schemas/response.py
# Hospital-grade API response schemas
# ==========================================

from pydantic import BaseModel
from typing import List, Optional, Dict

class PredictionDetail(BaseModel):
    label: str
    confidence: float
    raw_logits: Optional[List[float]] = None

class UncertaintyInfo(BaseModel):
    epistemic: float
    predictive_entropy: float
    mc_dropout_runs: int

class GradCAMResponse(BaseModel):
    heatmap_path: str
    overlay_path: Optional[str] = None

class PredictionResponse(BaseModel):
    status: str

    # Multi-head outputs
    fracture_head: PredictionDetail
    tumor_head: PredictionDetail  # benign / malignant
    final_prediction: PredictionDetail

    uncertainty: UncertaintyInfo
    calibration_temperature: float

    explanation: Optional[GradCAMResponse] = None

    metadata: Dict = {}
