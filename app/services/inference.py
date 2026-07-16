"""
app/services/inference.py
==========================
Model loading + device setup for bone abnormality classification.

Improvements over basic version:
  - Auto device detection (CUDA / MPS / CPU)
  - GPU memory info logging
  - Model warmup pass (eliminates first-request latency spike)
  - Strict vs non-strict loading with clear error messages
  - Model summary (param count, weight names)
  - Singleton pattern (model loaded once at startup)
"""

import torch
import torch.nn as nn
from torchvision import models
import time
import os

# ─────────────────────────────────────────
# CONFIG
# ─────────────────────────────────────────
MODEL_PATH    = "model_weights/bone_model.pth"
NUM_CLASSES   = 4
WARMUP_RUNS   = 3       # number of dummy forward passes at startup
IMAGE_SIZE    = 224


# ─────────────────────────────────────────
# DEVICE SETUP
# ─────────────────────────────────────────
def get_device() -> str:
    """
    Auto-detect best available device.
    Priority: CUDA > MPS (Apple Silicon) > CPU
    """
    if torch.cuda.is_available():
        device = "cuda"
        gpu_name = torch.cuda.get_device_name(0)
        vram_gb  = torch.cuda.get_device_properties(0).total_memory / 1e9
        print(f"🟢 GPU detected: {gpu_name} ({vram_gb:.1f} GB VRAM)")
    elif hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        device = "mps"
        print("🟢 Apple MPS (Metal) detected")
    else:
        device = "cpu"
        print("🟡 No GPU found — running on CPU (inference will be slower)")

    return device


DEVICE = get_device()


# ─────────────────────────────────────────
# MODEL ARCHITECTURE
# ─────────────────────────────────────────
class Model4Class(nn.Module):
    """
    Ensemble of EfficientNet-B0 + ResNet-18 with learnable weights.

    w1 * EfficientNet_output + w2 * ResNet_output
    → 4-class bone classification
    """

    def __init__(self):
        super().__init__()

        # EfficientNet-B0 branch
        self.eff = models.efficientnet_b0(weights=None)
        self.eff.classifier[1] = nn.Linear(1280, NUM_CLASSES)

        # ResNet-18 branch
        self.res = models.resnet18(weights=None)
        self.res.fc = nn.Linear(512, NUM_CLASSES)

        # Learnable ensemble weights (trained during fine-tuning)
        self.w1 = nn.Parameter(torch.tensor(0.6))
        self.w2 = nn.Parameter(torch.tensor(0.4))

        self.dropout = nn.Dropout(0.3)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        o1 = self.dropout(self.eff(x))
        o2 = self.dropout(self.res(x))
        return self.w1 * o1 + self.w2 * o2

    def get_ensemble_weights(self) -> dict:
        """Return current learned ensemble weights (for logging/debug)."""
        return {
            "efficientnet_weight": round(self.w1.item(), 4),
            "resnet_weight":       round(self.w2.item(), 4),
        }


# ─────────────────────────────────────────
# MODEL LOADING
# ─────────────────────────────────────────
def _load_state_dict(checkpoint) -> dict:
    """
    Safely extract state_dict from various checkpoint formats.

    Handles:
      - Raw state_dict (old format)
      - {'model_state': ...} (your current format)
      - {'state_dict': ...} (common alternative)
      - {'model': ...}
    """
    if isinstance(checkpoint, dict):
        for key in ("model_state", "state_dict", "model"):
            if key in checkpoint:
                print(f"   Checkpoint key used: '{key}'")
                return checkpoint[key]

        # If dict has no known wrapper key, assume it IS the state_dict
        print("   Checkpoint is a flat state_dict")
        return checkpoint

    raise ValueError(
        f"Unexpected checkpoint type: {type(checkpoint)}. "
        "Expected dict with state_dict keys."
    )


def load_model() -> Model4Class:
    """
    Load Model4Class from disk with full diagnostics.

    Steps:
      1. Check model file exists
      2. Load checkpoint
      3. Extract state_dict
      4. Try strict load → fallback to non-strict with mismatch report
      5. Move to device
      6. Set eval mode
      7. Run warmup
    """

    # ── 1. File check ─────────────────────────────────────────────
    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(
            f"❌ Model weights not found at '{MODEL_PATH}'. "
            "Please place bone_model.pth in the model_weights/ directory."
        )

    file_size_mb = os.path.getsize(MODEL_PATH) / 1e6
    print(f"\n{'='*50}")
    print(f"📦 Loading model from: {MODEL_PATH}  ({file_size_mb:.1f} MB)")

    # ── 2. Load checkpoint ────────────────────────────────────────
    t0         = time.time()
    checkpoint = torch.load(MODEL_PATH, map_location=DEVICE)
    load_ms    = (time.time() - t0) * 1000
    print(f"   Checkpoint loaded in {load_ms:.0f} ms")

    # ── 3. Extract state_dict ─────────────────────────────────────
    state_dict = _load_state_dict(checkpoint)

    # ── 4. Build model + load weights ────────────────────────────
    model = Model4Class()

    try:
        model.load_state_dict(state_dict, strict=True)
        print("   ✅ Strict load — all weights matched")

    except RuntimeError as e:
        print(f"   ⚠️  Strict load failed: {e}")
        print("   🔄 Retrying with strict=False ...")

        missing, unexpected = model.load_state_dict(state_dict, strict=False)

        if missing:
            print(f"   Missing keys  ({len(missing)}): {missing[:5]} ...")
        if unexpected:
            print(f"   Unexpected keys ({len(unexpected)}): {unexpected[:5]} ...")

        print("   ✅ Non-strict load complete")

    # ── 5. Move to device + eval ──────────────────────────────────
    model = model.to(DEVICE)
    model.eval()

    # ── 6. Log ensemble weights ───────────────────────────────────
    ew = model.get_ensemble_weights()
    print(f"   Ensemble weights → EfficientNet: {ew['efficientnet_weight']}, "
          f"ResNet: {ew['resnet_weight']}")

    # ── 7. Parameter count ────────────────────────────────────────
    total_params   = sum(p.numel() for p in model.parameters())
    trainable      = sum(p.numel() for p in model.parameters() if p.requires_grad)
    print(f"   Parameters: {total_params:,} total | {trainable:,} trainable")

    # ── 8. Warmup passes ──────────────────────────────────────────
    _warmup(model)

    print(f"{'='*50}\n")
    return model


def _warmup(model: Model4Class):
    """
    Run dummy forward passes to warm up CUDA kernels.
    Eliminates the latency spike on the very first real request.
    """
    print(f"   🔥 Running {WARMUP_RUNS} warmup passes ...")
    dummy = torch.zeros(1, 3, IMAGE_SIZE, IMAGE_SIZE).to(DEVICE)

    t0 = time.time()
    with torch.no_grad():
        for _ in range(WARMUP_RUNS):
            _ = model(dummy)

    warmup_ms = (time.time() - t0) * 1000
    print(f"   ✅ Warmup done in {warmup_ms:.0f} ms "
          f"(avg {warmup_ms/WARMUP_RUNS:.0f} ms/pass)")


# ─────────────────────────────────────────
# SINGLETON — loaded once at startup
# ─────────────────────────────────────────
model = load_model()


# ─────────────────────────────────────────
# HEALTH CHECK HELPER
# ─────────────────────────────────────────
def model_health() -> dict:
    """
    Quick health check — call from /health endpoint.
    Returns device info, model status, GPU memory if available.
    """
    info = {
        "status":  "ok",
        "device":  DEVICE,
        "model":   "Model4Class (EfficientNet-B0 + ResNet-18)",
        "classes": ["fracture", "non-affected", "tumor-benign", "tumor-malignant"],
        "ensemble_weights": model.get_ensemble_weights(),
    }

    if DEVICE == "cuda":
        allocated = torch.cuda.memory_allocated() / 1e6
        reserved  = torch.cuda.memory_reserved()  / 1e6
        info["gpu_memory"] = {
            "allocated_mb": round(allocated, 1),
            "reserved_mb":  round(reserved, 1),
        }

    return info