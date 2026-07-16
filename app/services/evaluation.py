"""
app/services/evaluation.py
============================
Proper evaluation suite for bone classification model.

Covers all 4 missing pieces:
  1. ✅ Confusion matrix (per-class breakdown)
  2. ✅ Confidence calibration (ECE + reliability diagram data)
  3. ✅ Proper test set evaluation (separate from training data)
  4. ✅ Per-class accuracy, precision, recall, F1

Run this ONCE on your held-out test set.
Save results to outputs/evaluation_report.json
"""

import torch
import torch.nn.functional as F
import numpy as np
import json
import os
import cv2
from typing import List, Tuple, Dict
from pathlib import Path
from collections import defaultdict

from app.services.inference import DEVICE
from app.utils.image import preprocess_image

CLASS_LABELS = ["fracture", "non-affected", "tumor-benign", "tumor-malignant"]
NUM_CLASSES  = len(CLASS_LABELS)
OUTPUT_DIR   = "outputs/evaluation"
os.makedirs(OUTPUT_DIR, exist_ok=True)


# ─────────────────────────────────────────
# 1. CONFUSION MATRIX
# ─────────────────────────────────────────
def compute_confusion_matrix(
    y_true: List[int],
    y_pred: List[int],
) -> np.ndarray:
    """
    Compute NxN confusion matrix.

    Returns:
        cm: np.ndarray (N, N)
            cm[i][j] = number of samples where true=i, predicted=j
    """
    cm = np.zeros((NUM_CLASSES, NUM_CLASSES), dtype=int)
    for t, p in zip(y_true, y_pred):
        cm[t][p] += 1
    return cm


def confusion_matrix_report(cm: np.ndarray) -> dict:
    """
    Derive per-class metrics from confusion matrix.

    Returns dict with:
      - per_class: {label: {TP, FP, FN, precision, recall, f1, accuracy}}
      - overall_accuracy
      - macro_f1
      - matrix: raw 2D list (JSON serializable)
    """
    report = {"per_class": {}, "matrix": cm.tolist()}

    f1_scores = []

    for i, label in enumerate(CLASS_LABELS):
        TP = int(cm[i, i])
        FP = int(cm[:, i].sum()) - TP
        FN = int(cm[i, :].sum()) - TP
        TN = int(cm.sum()) - TP - FP - FN

        precision = TP / (TP + FP + 1e-8)
        recall    = TP / (TP + FN + 1e-8)
        f1        = 2 * precision * recall / (precision + recall + 1e-8)
        acc       = (TP + TN) / (TP + TN + FP + FN + 1e-8)

        f1_scores.append(f1)

        report["per_class"][label] = {
            "TP":        TP,
            "FP":        FP,
            "FN":        FN,
            "TN":        TN,
            "precision": round(precision, 4),
            "recall":    round(recall, 4),
            "f1_score":  round(f1, 4),
            "accuracy":  round(acc, 4),
            "support":   int(cm[i, :].sum()),
        }

    total_correct = int(np.trace(cm))
    total_samples = int(cm.sum())

    report["overall_accuracy"] = round(total_correct / (total_samples + 1e-8), 4)
    report["macro_f1"]         = round(float(np.mean(f1_scores)), 4)
    report["total_samples"]    = total_samples

    return report


# ─────────────────────────────────────────
# 2. CONFIDENCE CALIBRATION
# ─────────────────────────────────────────
def compute_calibration(
    y_true: List[int],
    y_probs: np.ndarray,
    n_bins: int = 10,
) -> dict:
    """
    Compute Expected Calibration Error (ECE) and bin data
    for reliability diagram.

    ECE measures: does 80% confidence → 80% actual accuracy?
    Lower ECE = better calibrated model.

    Args:
        y_true:  list of true class indices
        y_probs: np.ndarray (N, 4) softmax probabilities
        n_bins:  number of confidence bins

    Returns:
        dict with ECE, MCE, bin_data (for plotting)
    """
    confidences = y_probs.max(axis=1)     # top class confidence
    predictions = y_probs.argmax(axis=1)  # predicted class
    accuracies  = (predictions == np.array(y_true)).astype(float)

    bin_edges  = np.linspace(0, 1, n_bins + 1)
    bin_data   = []
    ece        = 0.0
    mce        = 0.0
    n_samples  = len(y_true)

    for i in range(n_bins):
        lo, hi = bin_edges[i], bin_edges[i + 1]
        mask   = (confidences >= lo) & (confidences < hi)

        if mask.sum() == 0:
            bin_data.append({
                "bin":        f"{lo:.1f}–{hi:.1f}",
                "count":      0,
                "avg_conf":   round((lo + hi) / 2, 3),
                "avg_acc":    0.0,
                "gap":        0.0,
            })
            continue

        avg_conf = float(confidences[mask].mean())
        avg_acc  = float(accuracies[mask].mean())
        gap      = abs(avg_conf - avg_acc)
        weight   = mask.sum() / n_samples

        ece += weight * gap
        mce  = max(mce, gap)

        bin_data.append({
            "bin":      f"{lo:.1f}–{hi:.1f}",
            "count":    int(mask.sum()),
            "avg_conf": round(avg_conf, 4),
            "avg_acc":  round(avg_acc, 4),
            "gap":      round(gap, 4),
        })

    calibration_grade = (
        "Excellent" if ece < 0.05 else
        "Good"      if ece < 0.10 else
        "Moderate"  if ece < 0.15 else
        "Poor — consider temperature scaling"
    )

    return {
        "ece":               round(ece, 4),
        "mce":               round(mce, 4),
        "calibration_grade": calibration_grade,
        "n_bins":            n_bins,
        "bin_data":          bin_data,
        "note": (
            "ECE < 0.05 is excellent. "
            "ECE > 0.15 means model is overconfident — "
            "apply temperature scaling before clinical use."
        ),
    }


# ─────────────────────────────────────────
# 3. TEST SET LOADER
# ─────────────────────────────────────────
def load_test_images_from_folder(
    test_dir: str,
) -> Tuple[List[np.ndarray], List[int], List[str]]:
    """
    Load test images from a folder with structure:
        test_dir/
            fracture/
            non-affected/
            tumor-benign/
            tumor-malignant/

    This must be a SEPARATE held-out set — never seen during training.

    Returns:
        images:    list of np.ndarray (BGR)
        labels:    list of int class indices
        filenames: list of file paths
    """
    images, labels, filenames = [], [], []

    for class_idx, class_name in enumerate(CLASS_LABELS):
        class_dir = Path(test_dir) / class_name
        if not class_dir.exists():
            print(f"⚠️  Missing test folder: {class_dir}")
            continue

        files = list(class_dir.glob("*.jpg")) + \
                list(class_dir.glob("*.jpeg")) + \
                list(class_dir.glob("*.png"))

        print(f"   {class_name}: {len(files)} images")

        for f in files:
            img = cv2.imread(str(f))
            if img is None:
                continue
            images.append(img)
            labels.append(class_idx)
            filenames.append(str(f))

    print(f"   Total test images loaded: {len(images)}")
    return images, labels, filenames


# ─────────────────────────────────────────
# 4. FULL EVALUATION PIPELINE
# ─────────────────────────────────────────
def run_full_evaluation(
    model: torch.nn.Module,
    test_dir: str,
    batch_size: int = 16,
    save_report: bool = True,
) -> dict:
    """
    Run complete evaluation on held-out test set.

    Steps:
      1. Load test images from folder
      2. Run inference in batches
      3. Compute confusion matrix + per-class metrics
      4. Compute calibration (ECE)
      5. Save JSON report

    Args:
        model:      loaded Model4Class
        test_dir:   path to test dataset folder
        batch_size: images per inference batch
        save_report: write results to JSON

    Returns:
        full evaluation report dict
    """
    print(f"\n{'='*55}")
    print(f"📊 RUNNING FULL EVALUATION")
    print(f"   Test directory: {test_dir}")
    print(f"{'='*55}")

    # ── Load images ───────────────────────────────────────────────
    images, y_true, filenames = load_test_images_from_folder(test_dir)

    if len(images) == 0:
        raise ValueError(f"No images found in {test_dir}. Check folder structure.")

    # ── Inference in batches ──────────────────────────────────────
    model.eval()
    y_pred  = []
    y_probs = []

    for i in range(0, len(images), batch_size):
        batch_imgs = images[i:i + batch_size]
        tensors    = []

        for img in batch_imgs:
            t = preprocess_image(img, enhance=True).squeeze(0)
            tensors.append(t)

        batch_tensor = torch.stack(tensors).to(DEVICE)

        with torch.no_grad():
            logits = model(batch_tensor)
            probs  = F.softmax(logits, dim=1).cpu().numpy()

        preds = probs.argmax(axis=1).tolist()
        y_pred.extend(preds)
        y_probs.append(probs)

        print(f"   Processed {min(i+batch_size, len(images))}/{len(images)} images...", end="\r")

    print()
    y_probs_all = np.vstack(y_probs)

    # ── Metrics ───────────────────────────────────────────────────
    cm          = compute_confusion_matrix(y_true, y_pred)
    cm_report   = confusion_matrix_report(cm)
    calibration = compute_calibration(y_true, y_probs_all)

    # ── Find worst predictions (for manual review) ────────────────
    wrong_indices = [
        i for i, (t, p) in enumerate(zip(y_true, y_pred)) if t != p
    ]
    worst_misses = []
    for idx in wrong_indices[:10]:  # top 10 errors
        worst_misses.append({
            "file":       filenames[idx],
            "true_label": CLASS_LABELS[y_true[idx]],
            "predicted":  CLASS_LABELS[y_pred[idx]],
            "confidence": round(float(y_probs_all[idx].max()), 4),
        })

    # ── Final report ──────────────────────────────────────────────
    report = {
        "summary": {
            "overall_accuracy": cm_report["overall_accuracy"],
            "macro_f1":         cm_report["macro_f1"],
            "total_test_images": len(images),
            "correct":          int(np.trace(cm)),
            "incorrect":        len(wrong_indices),
        },
        "per_class_metrics":  cm_report["per_class"],
        "confusion_matrix":   cm_report["matrix"],
        "class_labels":       CLASS_LABELS,
        "calibration":        calibration,
        "worst_predictions":  worst_misses,
    }

    # ── Print summary ─────────────────────────────────────────────
    print(f"\n{'='*55}")
    print(f"✅ EVALUATION COMPLETE")
    print(f"   Overall Accuracy : {cm_report['overall_accuracy']*100:.2f}%")
    print(f"   Macro F1 Score   : {cm_report['macro_f1']*100:.2f}%")
    print(f"   ECE (Calibration): {calibration['ece']:.4f} → {calibration['calibration_grade']}")
    print(f"\n   Per-Class Breakdown:")
    for label, m in cm_report["per_class"].items():
        print(f"   {label:<20} Acc={m['accuracy']:.3f}  F1={m['f1_score']:.3f}  "
              f"P={m['precision']:.3f}  R={m['recall']:.3f}  (n={m['support']})")
    print(f"\n   Confusion Matrix:")
    print(f"   {'':20}", "  ".join(f"{l[:6]:>6}" for l in CLASS_LABELS))
    for i, row in enumerate(cm.tolist()):
        print(f"   {CLASS_LABELS[i]:<20}", "  ".join(f"{v:>6}" for v in row))
    print(f"{'='*55}\n")

    # ── Save JSON ─────────────────────────────────────────────────
    if save_report:
        report_path = os.path.join(OUTPUT_DIR, "evaluation_report.json")
        with open(report_path, "w") as f:
            json.dump(report, f, indent=2)
        print(f"💾 Report saved → {report_path}")

    return report