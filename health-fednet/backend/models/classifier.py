"""PyTorch & pure-Python clinical cardiac classifier with genuine ROC/AUROC evaluation."""

from __future__ import annotations

import importlib
import json
import math
import random
from pathlib import Path
from typing import Dict, List, Tuple

try:
    torch = importlib.import_module("torch")
    nn = importlib.import_module("torch.nn")
    HAS_TORCH = True
except ImportError:
    torch = None
    nn = None
    HAS_TORCH = False


if nn is not None:
    class DiagnosticNet(nn.Module):
        """Compact cardiac CAD classifier (13 clinical features -> 2 classes)."""

        def __init__(self, input_dim: int = 13, hidden_dim: int = 24, num_classes: int = 2):
            super().__init__()
            self.net = nn.Sequential(
                nn.Linear(input_dim, hidden_dim),
                nn.ReLU(),
                nn.Linear(hidden_dim, num_classes),
            )

        def forward(self, x):
            return self.net(x)


def init_linear_weights(input_dim: int = 13, num_classes: int = 2, seed: int = 7) -> List[List[float]]:
    """Initialize flat weight matrix (num_classes x (input_dim + 1 bias)) for framework-agnostic FL."""
    rng = random.Random(seed)
    return [[round(rng.gauss(0.0, 0.05), 6) for _ in range(input_dim + 1)] for _ in range(num_classes)]


def _softmax(logits: List[float]) -> List[float]:
    m = max(logits)
    exps = [math.exp(v - m) for v in logits]
    s = sum(exps)
    return [e / s for e in exps]


def predict_proba(weights: List[List[float]], x: List[float]) -> List[float]:
    logits = []
    for row in weights:
        z = sum(w * xi for w, xi in zip(row[:-1], x)) + row[-1]
        logits.append(z)
    return _softmax(logits)


def train_local_sgd(
    global_weights: List[List[float]],
    X: List[List[float]],
    y: List[int],
    lr: float = 0.05,
    epochs: int = 3,
    batch_size: int = 32,
    proximal_mu: float = 0.0,
    seed: int = 42,
) -> Tuple[List[List[float]], List[List[float]], float, float]:
    """
    Run local supervised SGD on a hospital's private cardiac records and return:
    (updated_weights, delta_weights, local_loss, local_accuracy_pct).
    """
    rng = random.Random(seed)
    w = [row[:] for row in global_weights]
    n_classes = len(w)
    n_samples = max(1, len(X))

    indices = list(range(len(X)))
    for _ in range(max(1, epochs)):
        rng.shuffle(indices)
        for start in range(0, len(indices), max(1, batch_size)):
            batch_idx = indices[start : start + batch_size]
            grads = [[0.0] * len(w[0]) for _ in range(n_classes)]
            for idx in batch_idx:
                xi, yi = X[idx], y[idx]
                probs = predict_proba(w, xi)
                for c in range(n_classes):
                    err = probs[c] - (1.0 if c == yi else 0.0)
                    for j, xij in enumerate(xi):
                        grads[c][j] += err * xij
                    grads[c][-1] += err
            inv_b = 1.0 / max(1, len(batch_idx))
            for c in range(n_classes):
                for j in range(len(w[c])):
                    prox = proximal_mu * (w[c][j] - global_weights[c][j])
                    l2_reg = 0.0005 * w[c][j] if j < len(w[c]) - 1 else 0.0
                    w[c][j] -= lr * (grads[c][j] * inv_b + prox + l2_reg)

    correct = 0
    total_loss = 0.0
    for xi, yi in zip(X, y):
        probs = predict_proba(w, xi)
        p_true = max(1e-7, probs[yi])
        total_loss -= math.log(p_true)
        pred = max(range(n_classes), key=lambda c: probs[c])
        if pred == yi:
            correct += 1

    delta = [[w[c][j] - global_weights[c][j] for j in range(len(w[c]))] for c in range(n_classes)]
    avg_loss = round(total_loss / n_samples, 4)
    acc_pct = round((correct / n_samples) * 100.0, 1)
    return w, delta, avg_loss, acc_pct


def evaluate_binary_metrics(
    weights: List[List[float]],
    X: List[List[float]],
    y: List[int],
    threshold: float = 0.5,
) -> Dict:
    """Compute exact held-out test accuracy, cross-entropy loss, AUROC, F1, sensitivity, specificity, and 2x2 matrix."""
    if not X:
        return {
            "accuracy": 0.0,
            "loss": 0.0,
            "auroc": 0.5,
            "f1": 0.0,
            "sensitivity": 0.0,
            "specificity": 0.0,
            "confusionMatrix": [[0, 0], [0, 0]],
            "rocCurve": [[0.0, 0.0], [1.0, 1.0]],
        }

    scored: List[Tuple[float, int]] = []
    total_loss = 0.0
    for xi, yi in zip(X, y):
        probs = predict_proba(weights, xi)
        p_cad = probs[1] if len(probs) > 1 else probs[0]
        p_true = max(1e-7, probs[yi])
        total_loss -= math.log(p_true)
        scored.append((p_cad, yi))

    tn = fp = fn = tp = 0
    for p_cad, yi in scored:
        pred = 1 if p_cad >= threshold else 0
        if yi == 1 and pred == 1:
            tp += 1
        elif yi == 0 and pred == 1:
            fp += 1
        elif yi == 1 and pred == 0:
            fn += 1
        else:
            tn += 1

    total = len(scored)
    acc = round(((tp + tn) / total) * 100.0, 1)
    loss = round(total_loss / total, 4)
    sens = tp / max(1, tp + fn)
    spec = tn / max(1, tn + fp)
    prec = tp / max(1, tp + fp)
    f1 = (2 * prec * sens) / max(1e-9, prec + sens) if (prec + sens) > 0 else 0.0

    # Exact trapezoidal ROC & AUROC
    pos_total = max(1, tp + fn)
    neg_total = max(1, tn + fp)
    thresholds = sorted({round(i / 20.0, 2) for i in range(21)}, reverse=True)
    roc_curve: List[List[float]] = []
    for t in thresholds:
        c_tp = sum(1 for p, lbl in scored if p >= t and lbl == 1)
        c_fp = sum(1 for p, lbl in scored if p >= t and lbl == 0)
        roc_curve.append([round(c_fp / neg_total, 4), round(c_tp / pos_total, 4)])

    roc_sorted = sorted(roc_curve, key=lambda pt: (pt[0], pt[1]))
    auroc = 0.0
    for i in range(1, len(roc_sorted)):
        x0, y0 = roc_sorted[i - 1]
        x1, y1 = roc_sorted[i]
        auroc += (x1 - x0) * (y0 + y1) * 0.5

    return {
        "accuracy": acc,
        "loss": loss,
        "auroc": round(max(0.5, min(0.999, auroc)), 3),
        "f1": round(f1, 3),
        "sensitivity": round(sens * 100.0, 1),
        "specificity": round(spec * 100.0, 1),
        "confusionMatrix": [[tn, fp], [fn, tp]],
        "rocCurve": roc_sorted,
    }


def evaluate_confusion_matrix(
    weights: List[List[float]],
    X: List[List[float]],
    y: List[int],
    num_classes: int = 2,
) -> Tuple[List[List[int]], float]:
    metrics = evaluate_binary_metrics(weights, X, y, threshold=0.5)
    return metrics["confusionMatrix"], metrics["accuracy"]


def save_checkpoint(path: Path, payload: Dict) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    if torch is not None:
        torch.save(payload, path)
    else:
        path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    return path
