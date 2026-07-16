"""
app/api/debug.py
=================
Debug endpoints — only use during development/testing.

GET  /api/debug/image-stats  — upload any image, get full diagnostic stats
                                Shows exactly which validator checks pass/fail
                                and why an image was accepted or rejected.

Disable in production by removing from main.py router registration.
"""

from fastapi import APIRouter, UploadFile, File, HTTPException, Request
from app.core.xray_validator import validate_xray, image_stats

router = APIRouter()


@router.post("/debug/image-stats")
async def get_image_stats(request: Request):
    """
    Upload any image → get full diagnostic stats + validation result.

    Use this to:
      - Understand why a real X-ray was rejected
      - Understand why a non-X-ray passed
      - Tune thresholds in xray_validator.py

    Returns all stats + which checks passed/failed.
    """
    try:
        form = await request.form()
    except Exception:
        raise HTTPException(status_code=400, detail="Could not parse form data.")

    uploaded = form.getlist("file") or form.getlist("files")
    if not uploaded:
        raise HTTPException(status_code=400, detail="No file uploaded.")

    f       = uploaded[0]
    content = await f.read()
    fname   = getattr(f, "filename", None) or "unknown"

    # Get raw stats
    stats = image_stats(content)

    # Run validator
    result = validate_xray(content, filename=fname)

    # Show which thresholds passed/failed
    checks = {}

    if "gray_std" in stats:
        checks["blank_check"]       = {"value": stats["gray_std"],           "threshold": ">= 12.0",  "passed": stats["gray_std"] >= 12.0}
        checks["saturation_check"]  = {"value": stats["saturation_mean"],    "threshold": "<= 60.0",  "passed": stats["saturation_mean"] <= 60.0}
        checks["channel_diff"]      = {"value": stats["channel_diff_max"],   "threshold": "<= 35.0",  "passed": stats["channel_diff_max"] <= 35.0}
        checks["bright_pixels"]     = {"value": stats["bright_pixel_ratio"], "threshold": ">= 0.0001","passed": stats["bright_pixel_ratio"] >= 0.0001}
        checks["dark_background"]   = {"value": stats["dark_pixel_ratio"],   "threshold": ">= 0.008", "passed": stats["dark_pixel_ratio"] >= 0.008}
        checks["aspect_ratio"]      = {"value": stats["aspect_ratio"],       "threshold": "<= 3.5",   "passed": stats["aspect_ratio"] <= 3.5}

    return {
        "filename":         fname,
        "file_size_kb":     stats.get("file_size_kb"),
        "resolution":       stats.get("resolution"),
        "validation": {
            "is_valid":         result.is_valid,
            "reason":           result.reason,
            "xray_confidence":  result.confidence_score,
        },
        "raw_stats":  stats,
        "checks":     checks,
    }