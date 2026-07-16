"""
app/services/predict_logic.py
==============================
Core inference logic for bone abnormality classification.

Takes preprocessed images, runs ensemble model, returns:
  - predicted class label
  - confidence score
  - all class probabilities
  - clinical warning flag (low confidence)
"""

import torch
import torch.nn.functional as F
import numpy as np
from typing import List, Tuple

from app.utils.image import preprocess_batch


# ─────────────────────────────────────────
# CLASS LABELS (must match training order)
# ─────────────────────────────────────────
CLASS_LABELS = [
    "fracture",
    "non-affected",
    "tumor-benign",
    "tumor-malignant",
]

# Clinical severity mapping
SEVERITY = {
    "fracture":        "HIGH",
    "tumor-malignant": "CRITICAL",
    "tumor-benign":    "MODERATE",
    "non-affected":    "NORMAL",
}

# Confidence threshold - below this, flag as uncertain
CONFIDENCE_THRESHOLD = 0.60


# ─────────────────────────────────────────
# SINGLE RESULT BUILDER
# ─────────────────────────────────────────
def _build_result(probs: np.ndarray, image_index: int) -> dict:
    """
    Convert a probability array into a structured result dict.

    Args:
        probs: np.ndarray of shape (4,) — softmax probabilities
        image_index: index of image in the batch

    Returns:
        dict with prediction details
    """
    pred_idx    = int(np.argmax(probs))
    pred_label  = CLASS_LABELS[pred_idx]
    confidence  = float(probs[pred_idx])

    all_probs = {
        label: round(float(p), 4)
        for label, p in zip(CLASS_LABELS, probs)
    }

    low_confidence = confidence < CONFIDENCE_THRESHOLD

    return {
        "image_index":    image_index,
        "prediction":     pred_label,
        "confidence":     round(confidence, 4),
        "confidence_pct": f"{confidence * 100:.1f}%",
        "severity":       SEVERITY[pred_label],
        "all_probabilities": all_probs,
        "low_confidence_warning": low_confidence,
        "warning_message": (
            "⚠️ Low confidence prediction. Please verify with a radiologist."
            if low_confidence else None
        ),
    }


# ─────────────────────────────────────────
# MAIN BATCH PREDICT
# ─────────────────────────────────────────
def predict_batch(
    images: List[np.ndarray],
    model: torch.nn.Module,
    device: str,
    enhance: bool = True,
) -> Tuple[List[dict], np.ndarray]:
    """
    Run inference on a batch of OpenCV images.

    Args:
        images:  list of np.ndarray (BGR, uint8) — already decoded
        model:   loaded Model4Class (ensemble)
        device:  'cuda' or 'cpu'
        enhance: apply CLAHE preprocessing

    Returns:
        (results, raw_probs_array)
        - results: list of result dicts, one per image
        - raw_probs_array: np.ndarray shape (N, 4)
    """
    if not images:
        return [], np.array([])

    # ── Preprocess ────────────────────────────────────────────────
    batch_tensor = preprocess_batch(images, enhance=enhance)
    batch_tensor = batch_tensor.to(device)

    # ── Inference (no grad = faster + less memory) ────────────────
    model.eval()
    with torch.no_grad():
        logits = model(batch_tensor)               # (N, 4)
        probs  = F.softmax(logits, dim=1)          # (N, 4)
        probs_np = probs.cpu().numpy()             # numpy for easy handling

    # ── Build results ─────────────────────────────────────────────
    results = [
        _build_result(probs_np[i], image_index=i)
        for i in range(len(images))
    ]

    return results, probs_np


# ─────────────────────────────────────────
# SINGLE IMAGE SHORTCUT
# ─────────────────────────────────────────
def predict_single(
    image: np.ndarray,
    model: torch.nn.Module,
    device: str,
    enhance: bool = True,
) -> dict:
    """
    Convenience wrapper for single-image prediction.

    Returns a single result dict (not a list).
    """
    results, _ = predict_batch([image], model, device, enhance=enhance)
    return results[0]