# app/services/explainability.py
# ============================================================
# RESEARCH-GRADE GradCAM++ for Bone Abnormality Detection
# ============================================================
# Features:
# - Dual-branch GradCAM++ (EfficientNet + ResNet18)
# - Heatmap fusion for ensemble explainability
# - Temperature scaling calibration
# - Medical-grade overlays
# - Side-by-side report-ready comparison outputs
# - Safe hook cleanup
#
# FIXES applied over original:
#   1. logits detached before second backward pass (RuntimeError fix)
#   2. tensor cloned per engine — hooks don't share state
#   3. generate_gradcam signature matches explainability_api.py
#   4. save_comparison adds panel labels (Original|Heatmap|Overlay)
#   5. model.zero_grad() called once before both passes, not inside engine
# ============================================================

import os
import cv2
import torch
import torch.nn as nn
import torch.nn.functional as F
import numpy as np
from typing import Optional

from app.services.inference import DEVICE
from app.utils.image import preprocess_image


# ============================================================
# CONFIG
# ============================================================

OUTPUT_DIR = "outputs/gradcam"
os.makedirs(OUTPUT_DIR, exist_ok=True)

CLASS_LABELS = [
    "fracture",
    "non-affected",
    "tumor-benign",
    "tumor-malignant",
]

DEFAULT_ALPHA            = 0.35
MIN_CONFIDENCE_THRESHOLD = 0.60
TEMPERATURE              = 1.5   # temperature scaling factor


# ============================================================
# CORE GRADCAM++ ENGINE
# ============================================================

class GradCAMPlusPlus:

    def __init__(self, model: nn.Module, target_layer: nn.Module):
        self.model        = model
        self.activations  = None
        self.gradients    = None
        self._hooks       = []

        self._hooks.append(
            target_layer.register_forward_hook(self._save_activation)
        )
        self._hooks.append(
            target_layer.register_full_backward_hook(self._save_gradient)
        )

    def _save_activation(self, module, input, output):
        self.activations = output.detach()

    def _save_gradient(self, module, grad_input, grad_output):
        self.gradients = grad_output[0].detach()

    def remove_hooks(self):
        for h in self._hooks:
            h.remove()
        self._hooks.clear()

    def generate(
        self,
        x: torch.Tensor,
        class_idx: int,
        retain_graph: bool = False,
    ) -> Optional[np.ndarray]:
        """
        Run one GradCAM++ pass for class_idx.
        x must already be on DEVICE with requires_grad=True.
        """
        # Fresh forward pass per engine
        output = self.model(x)
        score  = output[0, class_idx]
        score.backward(retain_graph=retain_graph)

        grads = self.gradients
        acts  = self.activations

        if grads is None or acts is None:
            return None

        grads_sq   = grads.pow(2)
        grads_cube = grads.pow(3)
        denom      = (
            2 * grads_sq
            + (acts * grads_cube).sum(dim=(2, 3), keepdim=True)
            + 1e-8
        )

        alpha   = grads_sq / denom
        weights = (alpha * F.relu(grads)).sum(dim=(2, 3))

        cam = (weights[:, :, None, None] * acts).sum(dim=1)
        cam = F.relu(cam).squeeze().cpu().numpy()

        cam_min, cam_max = cam.min(), cam.max()
        if cam_max - cam_min > 1e-8:
            cam = (cam - cam_min) / (cam_max - cam_min)
        else:
            cam = np.zeros_like(cam)

        return cam


# ============================================================
# CONFIDENCE CALIBRATION (Temperature Scaling)
# ============================================================

def calibrated_confidence(logits: torch.Tensor, class_idx: int) -> float:
    """
    Temperature scaling reduces overconfidence.
    Raw softmax often gives 99%+ even when uncertain.
    T=1.5 softens the distribution realistically.
    """
    scaled = logits / TEMPERATURE
    probs  = F.softmax(scaled, dim=1)
    return float(probs[0, class_idx].item())


# ============================================================
# TARGET LAYERS
# ============================================================

def get_target_layers(model):
    """
    EfficientNet-B0: features[-2] = last MBConv block
      → output shape (1, 320, 7, 7) — good spatial resolution

    ResNet-18: layer4[-1] = last residual block
      → output shape (1, 512, 7, 7) — same resolution
    """
    eff_layer = model.eff.features[-2] if hasattr(model, "eff") else None
    res_layer = model.res.layer4[-1]   if hasattr(model, "res") else None
    return eff_layer, res_layer


# ============================================================
# HEATMAP FUSION
# ============================================================

def fuse_heatmaps(
    cam1: Optional[np.ndarray],
    cam2: Optional[np.ndarray],
) -> np.ndarray:
    """
    Average EfficientNet + ResNet heatmaps.
    Combined map is more robust than either branch alone.
    """
    if cam1 is None and cam2 is None:
        raise ValueError("Both CAM branches returned None.")
    if cam1 is None:
        return cam2
    if cam2 is None:
        return cam1

    # Resize to same shape if needed
    if cam1.shape != cam2.shape:
        cam2 = cv2.resize(cam2, (cam1.shape[1], cam1.shape[0]))

    fused = (cam1 + cam2) / 2.0
    fused = (fused - fused.min()) / (fused.max() - fused.min() + 1e-8)
    return fused


# ============================================================
# OVERLAY BUILDER
# ============================================================

def build_overlay(
    original_bgr: np.ndarray,
    cam: np.ndarray,
    label: str,
    confidence: float,
    alpha: float = DEFAULT_ALPHA,
) -> np.ndarray:

    h, w        = original_bgr.shape[:2]
    cam_resized = cv2.resize(cam, (w, h))
    heatmap     = cv2.applyColorMap(np.uint8(255 * cam_resized), cv2.COLORMAP_JET)
    overlay     = cv2.addWeighted(original_bgr, 1 - alpha, heatmap, alpha, 0)

    text       = f"{label.upper()} | {confidence * 100:.1f}%"
    font       = cv2.FONT_HERSHEY_SIMPLEX
    font_scale = max(0.6, w / 600)
    thickness  = max(1, int(w / 300))

    cv2.putText(overlay, text, (12, 32), font, font_scale, (0,0,0),       thickness+2, cv2.LINE_AA)
    cv2.putText(overlay, text, (10, 30), font, font_scale, (255,255,255), thickness,   cv2.LINE_AA)

    return overlay


# ============================================================
# 3-PANEL REPORT IMAGE
# ============================================================

def save_comparison(
    original: np.ndarray,
    cam: np.ndarray,
    overlay: np.ndarray,
    save_path: str,
):
    h, w        = original.shape[:2]
    cam_resized = cv2.resize(cam, (w, h))
    heatmap_img = cv2.applyColorMap(np.uint8(255 * cam_resized), cv2.COLORMAP_JET)

    def label_panel(img, text):
        out = img.copy()
        cv2.putText(out, text, (8, 22),  cv2.FONT_HERSHEY_SIMPLEX, 0.65, (0,0,0),       2, cv2.LINE_AA)
        cv2.putText(out, text, (7, 20),  cv2.FONT_HERSHEY_SIMPLEX, 0.65, (255,255,255), 1, cv2.LINE_AA)
        return out

    panel = np.hstack([
        label_panel(original,    "ORIGINAL"),
        label_panel(heatmap_img, "GRAD-CAM++ (Fused)"),
        label_panel(overlay,     "OVERLAY"),
    ])

    cv2.imwrite(save_path, panel)


# ============================================================
# MAIN PIPELINE
# ============================================================

def generate_gradcam(
    img_bgr: np.ndarray,
    model: nn.Module,
    class_idx: Optional[int] = None,
    filename: str = "gradcam",
    save_comparison_img: bool = True,
) -> dict:
    """
    Full dual-branch GradCAM++ pipeline.

    Steps:
      1. Preprocess image
      2. Forward pass → get predicted class + calibrated confidence
      3. GradCAM++ on EfficientNet branch (retain_graph=True)
      4. GradCAM++ on ResNet branch
      5. Fuse both heatmaps
      6. Build overlay + save comparison
    """

    tensor = preprocess_image(img_bgr, enhance=True).to(DEVICE)
    model.eval()
    model.zero_grad()

    # ── Step 1: Get prediction ────────────────────────────────────
    with torch.no_grad():
        logits_clean = model(tensor)

    if class_idx is None:
        class_idx = int(logits_clean.argmax(dim=1).item())

    label      = CLASS_LABELS[class_idx]
    confidence = calibrated_confidence(logits_clean, class_idx)

    # ── Step 2: EfficientNet GradCAM++ ───────────────────────────
    eff_layer, res_layer = get_target_layers(model)
    cam_eff = None
    cam_res = None

    if eff_layer is not None:
        # FIX: fresh tensor with grad for each backward pass
        t1         = preprocess_image(img_bgr, enhance=True).to(DEVICE).requires_grad_(True)
        engine_eff = GradCAMPlusPlus(model, eff_layer)
        model.zero_grad()
        try:
            cam_eff = engine_eff.generate(t1, class_idx, retain_graph=False)
        except Exception as e:
            print(f"⚠️ EfficientNet GradCAM failed: {e}")
        finally:
            engine_eff.remove_hooks()

    # ── Step 3: ResNet GradCAM++ ─────────────────────────────────
    if res_layer is not None:
        t2         = preprocess_image(img_bgr, enhance=True).to(DEVICE).requires_grad_(True)
        engine_res = GradCAMPlusPlus(model, res_layer)
        model.zero_grad()
        try:
            cam_res = engine_res.generate(t2, class_idx, retain_graph=False)
        except Exception as e:
            print(f"⚠️ ResNet GradCAM failed: {e}")
        finally:
            engine_res.remove_hooks()

    # ── Step 4: Fuse ──────────────────────────────────────────────
    final_cam = fuse_heatmaps(cam_eff, cam_res)

    # ── Step 5: Save ──────────────────────────────────────────────
    overlay         = build_overlay(img_bgr, final_cam, label, confidence)
    overlay_path    = os.path.join(OUTPUT_DIR, f"{filename}_overlay.jpg")
    comparison_path = os.path.join(OUTPUT_DIR, f"{filename}_comparison.jpg")

    cv2.imwrite(overlay_path, overlay)
    if save_comparison_img:
        save_comparison(img_bgr, final_cam, overlay, comparison_path)

    warning = (
        "⚠️ Low confidence — manual radiologist review recommended."
        if confidence < MIN_CONFIDENCE_THRESHOLD else None
    )

    return {
        "predicted_class":  label,
        "class_index":      class_idx,
        "confidence":       round(confidence, 4),
        "confidence_pct":   f"{confidence * 100:.1f}%",
        "overlay_path":     overlay_path,
        "comparison_path":  comparison_path if save_comparison_img else None,
        "warning":          warning,
        "cam_array":        final_cam,
    }