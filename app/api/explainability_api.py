"""
app/api/explainability_api.py
==============================
FastAPI routes for:
  POST /api/explain          — GradCAM++ heatmap for a single X-ray
  POST /api/evaluate         — Run full test set evaluation
  GET  /api/evaluation/report — Fetch last saved evaluation report
"""

from fastapi import APIRouter, UploadFile, File, HTTPException, Query
from fastapi.responses import FileResponse, JSONResponse
import numpy as np
import cv2
import json
import os

from app.services.inference import model, DEVICE
from app.services.explainability import generate_gradcam
from app.services.evaluation import run_full_evaluation
from app.core.xray_validator import validate_xray

router = APIRouter()

EVAL_REPORT_PATH = "outputs/evaluation/evaluation_report.json"
CLASS_LABELS     = ["fracture", "non-affected", "tumor-benign", "tumor-malignant"]


# ─────────────────────────────────────────
# POST /api/explain
# ─────────────────────────────────────────
@router.post("/explain")
async def explain(
    file: UploadFile = File(...),
    class_override: int = Query(
        default=-1,
        description="Force GradCAM for specific class index (0–3). -1 = use predicted class.",
        ge=-1, le=3
    ),
    save_comparison: bool = Query(
        default=True,
        description="Also save 3-panel Original | Heatmap | Overlay image"
    ),
):
    """
    POST /api/explain

    Upload a single X-ray image.
    Returns GradCAM++ heatmap showing which regions influenced the prediction.

    Query params:
      - class_override: 0=fracture, 1=non-affected, 2=tumor-benign, 3=tumor-malignant
      - save_comparison: save side-by-side 3-panel image

    Returns JSON with:
      - prediction, confidence
      - overlay_path (heatmap blended on image)
      - comparison_path (3-panel)
    """
    content = await file.read()
    fname   = file.filename or "image"

    # X-ray validation
    validation = validate_xray(content, filename=fname)
    if not validation.is_valid:
        raise HTTPException(
            status_code=422,
            detail={
                "message": "Not a valid X-ray image.",
                "reason":  validation.reason,
            }
        )

    # Decode
    npimg = np.frombuffer(content, np.uint8)
    img   = cv2.imdecode(npimg, cv2.IMREAD_COLOR)
    if img is None:
        raise HTTPException(status_code=400, detail="Could not decode image.")

    # Base filename for saving
    base_name = os.path.splitext(fname)[0]
    class_idx = None if class_override == -1 else class_override

    # Generate GradCAM++
    result = generate_gradcam(
        img_bgr=img,
        model=model,
        class_idx=class_idx,
        filename=base_name,
        save_comparison_img=save_comparison,
    )

    return {
        "success":         True,
        "filename":        fname,
        "predicted_class": result["predicted_class"],
        "class_index":     result["class_index"],
        "confidence":      result["confidence"],
        "confidence_pct":  result["confidence_pct"],
        "overlay_path":    result["overlay_path"],
        "comparison_path": result["comparison_path"],
        "message": (
            f"GradCAM++ generated. Model focused on highlighted regions "
            f"to predict '{result['predicted_class']}' "
            f"with {result['confidence_pct']} confidence."
        ),
    }


# ─────────────────────────────────────────
# GET /api/explain/image/{filename}
# ─────────────────────────────────────────
@router.get("/explain/image/{filename}")
def get_gradcam_image(filename: str, panel: str = Query(default="overlay")):
    """
    GET /api/explain/image/{filename}?panel=overlay|comparison

    Serve saved GradCAM image directly.

    panel=overlay     → heatmap blended on X-ray
    panel=comparison  → 3-panel side-by-side
    """
    suffix = "overlay" if panel == "overlay" else "comparison"
    path   = f"outputs/gradcam/{filename}_{suffix}.jpg"

    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail=f"GradCAM image not found: {path}")

    return FileResponse(path, media_type="image/jpeg")


# ─────────────────────────────────────────
# POST /api/evaluate
# ─────────────────────────────────────────
@router.post("/evaluate")
def evaluate(
    test_dir: str = Query(
        default="data/test",
        description="Path to test dataset folder with class subfolders"
    ),
    batch_size: int = Query(default=16, ge=1, le=64),
):
    """
    POST /api/evaluate?test_dir=data/test

    Run full evaluation on held-out test set.

    Expects folder structure:
        test_dir/
            fracture/
            non-affected/
            tumor-benign/
            tumor-malignant/

    Returns:
        Complete report with confusion matrix, per-class F1,
        calibration (ECE), and worst predictions.
    """
    if not os.path.exists(test_dir):
        raise HTTPException(
            status_code=400,
            detail=f"Test directory not found: '{test_dir}'. "
                   "Please provide the correct path to your test dataset."
        )

    try:
        report = run_full_evaluation(
            model=model,
            test_dir=test_dir,
            batch_size=batch_size,
            save_report=True,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Evaluation failed: {str(e)}")

    return {
        "success": True,
        "summary": report["summary"],
        "calibration": {
            "ece":               report["calibration"]["ece"],
            "calibration_grade": report["calibration"]["calibration_grade"],
        },
        "per_class_f1": {
            label: metrics["f1_score"]
            for label, metrics in report["per_class_metrics"].items()
        },
        "message": "Full report saved to outputs/evaluation/evaluation_report.json",
    }


# ─────────────────────────────────────────
# GET /api/evaluation/report
# ─────────────────────────────────────────
@router.get("/evaluation/report")
def get_evaluation_report():
    """
    GET /api/evaluation/report

    Fetch the last saved evaluation report as JSON.
    Run POST /api/evaluate first to generate it.
    """
    if not os.path.exists(EVAL_REPORT_PATH):
        raise HTTPException(
            status_code=404,
            detail="No evaluation report found. Run POST /api/evaluate first."
        )

    with open(EVAL_REPORT_PATH) as f:
        report = json.load(f)

    return report