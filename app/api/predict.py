"""
app/api/predict.py
==================
POST /api/predict — Bone X-ray classification endpoint.

Swagger fix:
  FastAPI + Swagger has a known bug with List[UploadFile] —
  renders as string box instead of file picker.
  Fixed via openapi_extra with "format": "binary".

Pipeline:
  1. Parse multipart form
  2. Validate each file (X-ray check)
  3. Decode image
  4. Run ensemble inference
  5. Return structured results
"""

from fastapi import APIRouter, Request, HTTPException
import numpy as np
import cv2

from app.services.inference import model, DEVICE
from app.services.predict_logic import predict_batch
from app.core.xray_validator import validate_xray

router = APIRouter()

MAX_FILES = 10


# ─────────────────────────────────────────
# HELPER
# ─────────────────────────────────────────

def decode_image(file_bytes: bytes, filename: str = "") -> np.ndarray:
    npimg = np.frombuffer(file_bytes, np.uint8)
    img   = cv2.imdecode(npimg, cv2.IMREAD_COLOR)
    if img is None:
        raise HTTPException(
            status_code=400,
            detail=f"'{filename}' could not be decoded. Upload a valid JPEG or PNG."
        )
    return img


# ─────────────────────────────────────────
# ENDPOINT
# ─────────────────────────────────────────

@router.post(
    "/predict",
    openapi_extra={
        "requestBody": {
            "content": {
                "multipart/form-data": {
                    "schema": {
                        "type": "object",
                        "properties": {
                            "files": {
                                "type": "array",
                                "items": {
                                    "type":   "string",
                                    "format": "binary"
                                },
                                "description": "Upload one or more bone X-ray images (JPEG / PNG)"
                            }
                        },
                        "required": ["files"]
                    }
                }
            },
            "required": True
        }
    }
)
async def predict(request: Request):
    """
    Upload one or more X-ray images for bone abnormality classification.

    Returns:
        predicted class, confidence %, severity level,
        all class probabilities, and low-confidence warning per image.

    Rejected files (non X-ray) are returned separately with reason.
    """

    # ── Parse form ────────────────────────────────────────────────
    try:
        form = await request.form()
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Could not parse multipart form data."
        )

    uploaded = form.getlist("files")

    if not uploaded:
        raise HTTPException(
            status_code=400,
            detail="No files uploaded. Send files under the field name 'files'."
        )

    if len(uploaded) > MAX_FILES:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum {MAX_FILES} images per request."
        )

    # ── Validate + decode ─────────────────────────────────────────
    images    = []
    filenames = []
    rejected  = []

    for f in uploaded:
        content = await f.read()
        fname   = getattr(f, "filename", None) or "unknown"

        validation = validate_xray(content, filename=fname)

        if not validation.is_valid:
            rejected.append({
                "filename":        fname,
                "reason":          validation.reason,
                "xray_confidence": validation.confidence_score,
            })
            continue

        img = decode_image(content, filename=fname)
        images.append(img)
        filenames.append(fname)

    if not images:
        raise HTTPException(
            status_code=422,
            detail={
                "message":        "No valid X-ray images found in upload.",
                "rejected_files": rejected,
            }
        )

    # ── Inference ─────────────────────────────────────────────────
    results, _ = predict_batch(images, model, DEVICE)

    for i, result in enumerate(results):
        result["filename"] = filenames[i]

    # ── Response ──────────────────────────────────────────────────
    response = {
        "success":         True,
        "total_processed": len(results),
        "results":         results,
    }

    if rejected:
        response["rejected_files"] = rejected
        response["rejected_count"] = len(rejected)

    return response