"""
app/core/xray_validator.py
======================================
Research-grade X-ray validation module

THRESHOLDS calibrated from real data:

Cat image stats (should FAIL):
  saturation=39, channel_diff=23, dark_ratio=0.013

Real X-ray stats (should PASS):
  saturation=2-8, channel_diff=1-5, dark_ratio=0.15+

"""

import cv2
import numpy as np
from dataclasses import dataclass, field


# =========================================================
# RESULT MODEL
# =========================================================

@dataclass
class ValidationResult:
    is_valid:         bool
    reason:           str
    confidence_score: float = field(default=100.0)


# =========================================================
# THRESHOLDS  (calibrated from real data)
# =========================================================

MIN_FILE_SIZE_BYTES    = 3_000
MAX_FILE_SIZE_BYTES    = 25_000_000

MIN_RESOLUTION         = 64

MAX_SATURATION         = 20.0    # ← tightened: cat=39 rejected, X-ray=2-8 passes
MAX_COLOR_CHANNEL_DIFF = 15.0    # ← tightened: cat=23 rejected, X-ray=1-5 passes

MIN_STD_DEV            = 12.0

MIN_BRIGHT_PIXEL_RATIO = 0.0001  # kept loose — dark X-rays allowed
MIN_DARK_PIXEL_RATIO   = 0.05    # ← tightened: cat=0.013 rejected, X-ray=0.15+ passes

MAX_ASPECT_RATIO       = 3.5


# =========================================================
# MAIN VALIDATOR
# =========================================================

def validate_xray(file_bytes: bytes, filename: str = "") -> ValidationResult:

    score = 100.0

    # ── 1. File size ──────────────────────────────────────────────
    size = len(file_bytes)
    if size < MIN_FILE_SIZE_BYTES:
        return ValidationResult(False,
            f"File too small ({size} bytes). Minimum is {MIN_FILE_SIZE_BYTES} bytes.", 0.0)
    if size > MAX_FILE_SIZE_BYTES:
        return ValidationResult(False,
            f"File too large ({size // 1_000_000} MB). Maximum is 25 MB.", 0.0)

    # ── 2. Decode ─────────────────────────────────────────────────
    npimg = np.frombuffer(file_bytes, np.uint8)
    img   = cv2.imdecode(npimg, cv2.IMREAD_COLOR)
    if img is None:
        return ValidationResult(False,
            "Cannot decode image. Please upload a valid JPEG or PNG X-ray image.", 0.0)

    # ── 3. Resolution ─────────────────────────────────────────────
    h, w = img.shape[:2]
    if h < MIN_RESOLUTION or w < MIN_RESOLUTION:
        return ValidationResult(False,
            f"Resolution too low ({w}x{h}). Minimum is {MIN_RESOLUTION}x{MIN_RESOLUTION}.", 10.0)

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    hsv  = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)

    # ── 4. Color saturation ───────────────────────────────────────
    mean_sat = float(hsv[:, :, 1].mean())
    if mean_sat > MAX_SATURATION:
        score -= 25
        return ValidationResult(False,
            f"Image appears to be a color photo (saturation={mean_sat:.1f}). "
            f"X-rays have saturation < {MAX_SATURATION}. Please upload a grayscale X-ray.",
            max(score, 0.0))

    # ── 5. Channel difference ─────────────────────────────────────
    b_mean   = float(img[:, :, 0].mean())
    g_mean   = float(img[:, :, 1].mean())
    r_mean   = float(img[:, :, 2].mean())
    max_diff = max(abs(r_mean-g_mean), abs(g_mean-b_mean), abs(r_mean-b_mean))
    if max_diff > MAX_COLOR_CHANNEL_DIFF:
        score -= 20
        return ValidationResult(False,
            f"Strong color tint detected (channel diff={max_diff:.1f}). "
            f"X-rays should have R=G=B (diff < {MAX_COLOR_CHANNEL_DIFF}).",
            max(score, 0.0))

    # ── 6. Blank image ────────────────────────────────────────────
    std_dev = float(gray.std())
    if std_dev < MIN_STD_DEV:
        score -= 30
        return ValidationResult(False,
            f"Image appears blank or near-uniform (std={std_dev:.1f}). "
            "Please upload a valid X-ray.", max(score, 0.0))

    # ── 7. Bright region ──────────────────────────────────────────
    bright_ratio = float((gray > 200).sum()) / gray.size
    if bright_ratio < MIN_BRIGHT_PIXEL_RATIO:
        score -= 15
        return ValidationResult(False,
            f"Very few bright bone regions (ratio={bright_ratio:.4f}). "
            "This may not be a bone X-ray.", max(score, 0.0))

    # ── 8. Dark background ────────────────────────────────────────
    dark_ratio = float((gray < 30).sum()) / gray.size
    if dark_ratio < MIN_DARK_PIXEL_RATIO:
        score -= 15
        return ValidationResult(False,
            f"Insufficient dark background (ratio={dark_ratio:.3f}, required >= {MIN_DARK_PIXEL_RATIO}). "
            "X-ray images have large black background areas. "
            "This appears to be a regular photo, not an X-ray.",
            max(score, 0.0))

    # ── 9. Aspect ratio ───────────────────────────────────────────
    aspect = max(h, w) / max(min(h, w), 1)
    if aspect > MAX_ASPECT_RATIO:
        score -= 20
        return ValidationResult(False,
            f"Aspect ratio too extreme ({aspect:.1f}:1). "
            "This does not look like a valid X-ray.", max(score, 0.0))

    return ValidationResult(True, "Valid X-ray image.", round(score, 2))


# =========================================================
# DEBUG TOOL
# =========================================================

def image_stats(file_bytes: bytes) -> dict:
    npimg = np.frombuffer(file_bytes, np.uint8)
    img   = cv2.imdecode(npimg, cv2.IMREAD_COLOR)
    if img is None:
        return {"error": "Cannot decode image"}

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    hsv  = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    b_m  = float(img[:, :, 0].mean())
    g_m  = float(img[:, :, 1].mean())
    r_m  = float(img[:, :, 2].mean())
    h, w = img.shape[:2]

    return {
        "resolution":         f"{w}x{h}",
        "file_size_kb":       round(len(file_bytes) / 1024, 2),
        "gray_mean":          round(float(gray.mean()), 2),
        "gray_std":           round(float(gray.std()), 2),
        "saturation_mean":    round(float(hsv[:, :, 1].mean()), 2),
        "bright_pixel_ratio": round(float((gray > 200).sum()) / gray.size, 4),
        "dark_pixel_ratio":   round(float((gray < 30).sum()) / gray.size, 4),
        "channel_diff_max":   round(max(abs(r_m-g_m), abs(g_m-b_m), abs(r_m-b_m)), 2),
        "aspect_ratio":       round(max(h, w) / max(min(h, w), 1), 2),
    }