"""
app/utils/image.py
==================
Image preprocessing pipeline for bone X-ray classification.
- Resize, normalize (ImageNet stats), convert to tensor
- CLAHE enhancement for X-ray contrast
- Augmentation-safe preprocessing (inference mode only)
"""

import cv2
import numpy as np
import torch
from torchvision import transforms

# ─────────────────────────────────────────
# CONSTANTS
# ─────────────────────────────────────────
IMAGE_SIZE = 224  # EfficientNet-B0 / ResNet-18 standard

IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD  = [0.229, 0.224, 0.225]

# ─────────────────────────────────────────
# TORCHVISION TRANSFORM (inference)
# ─────────────────────────────────────────
inference_transform = transforms.Compose([
    transforms.ToPILImage(),
    transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
])


# ─────────────────────────────────────────
# CLAHE ENHANCEMENT (X-ray contrast boost)
# ─────────────────────────────────────────
def apply_clahe(img_bgr: np.ndarray) -> np.ndarray:
    """
    Apply CLAHE (Contrast Limited Adaptive Histogram Equalization)
    to improve bone visibility in X-ray images.
    Works on grayscale channel of LAB color space.
    """
    lab = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2LAB)
    l, a, b = cv2.split(lab)

    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    l_enhanced = clahe.apply(l)

    enhanced_lab = cv2.merge([l_enhanced, a, b])
    enhanced_bgr = cv2.cvtColor(enhanced_lab, cv2.COLOR_LAB2BGR)
    return enhanced_bgr


# ─────────────────────────────────────────
# RESIZE WITH ASPECT RATIO (letterbox)
# ─────────────────────────────────────────
def letterbox_resize(img: np.ndarray, target: int = IMAGE_SIZE) -> np.ndarray:
    """
    Resize image preserving aspect ratio, pad remainder with black.
    Better than squish-resize for X-rays (anatomy shape matters).
    """
    h, w = img.shape[:2]
    scale = target / max(h, w)
    new_w, new_h = int(w * scale), int(h * scale)

    resized = cv2.resize(img, (new_w, new_h), interpolation=cv2.INTER_AREA)

    canvas = np.zeros((target, target, 3), dtype=np.uint8)
    x_off = (target - new_w) // 2
    y_off = (target - new_h) // 2
    canvas[y_off:y_off + new_h, x_off:x_off + new_w] = resized
    return canvas


# ─────────────────────────────────────────
# MAIN PREPROCESSING FUNCTION
# ─────────────────────────────────────────
def preprocess_image(img_bgr: np.ndarray, enhance: bool = True) -> torch.Tensor:
    """
    Full preprocessing pipeline:
    1. CLAHE enhancement (optional but recommended for X-rays)
    2. BGR → RGB
    3. Resize → Normalize → Tensor

    Args:
        img_bgr: OpenCV image (H, W, 3) in BGR format
        enhance: apply CLAHE contrast enhancement

    Returns:
        torch.Tensor of shape (1, 3, 224, 224)
    """
    if enhance:
        img_bgr = apply_clahe(img_bgr)

    img_rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)

    tensor = inference_transform(img_rgb)  # shape: (3, 224, 224)
    return tensor.unsqueeze(0)             # shape: (1, 3, 224, 224)


# ─────────────────────────────────────────
# BATCH PREPROCESSING
# ─────────────────────────────────────────
def preprocess_batch(images: list, enhance: bool = True) -> torch.Tensor:
    """
    Preprocess a list of OpenCV images into a single batch tensor.

    Args:
        images: list of np.ndarray (BGR)
        enhance: apply CLAHE

    Returns:
        torch.Tensor of shape (N, 3, 224, 224)
    """
    tensors = [preprocess_image(img, enhance=enhance).squeeze(0) for img in images]
    return torch.stack(tensors)  # (N, 3, 224, 224)