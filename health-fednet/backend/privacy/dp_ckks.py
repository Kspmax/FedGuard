"""Differential Privacy (Opacus-aligned) and CKKS Homomorphic Encryption (TenSEAL)."""

from __future__ import annotations

import importlib
import math
import random
from typing import List, Tuple

from backend.security.audit_chain import HashChainedAuditLog
from backend.security.byzantine_robust import check_byzantine_outlier, l2_norm
from backend.security.zk_proofs import compute_zk_gradient_proof

try:
    ts = importlib.import_module("tenseal")
    HAS_TENSEAL = True
except ImportError:
    ts = None
    HAS_TENSEAL = False


def clip_and_noise_gradients(
    delta: List[List[float]],
    l2_clip: float = 1.0,
    noise_multiplier: float = 1.1,
    seed: int | None = None,
    batch_size: int = 24,
) -> Tuple[List[List[float]], float]:
    """
    Apply DP-SGD per-update L2 norm clipping (C) and calibrated Gaussian noise (sigma * C / batch_size).
    Returns (perturbed_delta, pre_clip_l2_norm).
    """
    rng = random.Random(seed)
    norm = l2_norm(delta)
    scale = min(1.0, l2_clip / max(norm, 1e-8))
    noise_std = noise_multiplier * (l2_clip / max(1, batch_size))

    perturbed: List[List[float]] = []
    for row in delta:
        perturbed.append([v * scale + rng.gauss(0.0, noise_std) for v in row])

    return perturbed, round(norm, 4)


def compute_cumulative_rdp_epsilon(
    rounds: int,
    batch_size: int = 24,
    epochs: int = 4,
    avg_train_size: int = 184,
    noise_multiplier: float = 1.1,
    delta: float = 1e-5,
) -> float:
    """Subsampled Gaussian Renyi DP composition converted to (epsilon, delta)."""
    if rounds <= 0:
        return 0.0
    q = min(1.0, max(0.01, batch_size / max(1, avg_train_size)))
    steps_per_round = max(1, math.ceil(avg_train_size / max(1, batch_size))) * max(1, epochs)
    total_steps = rounds * steps_per_round
    sigma = max(0.3, noise_multiplier)
    log_inv_delta = math.log(1.0 / delta)

    best_eps = float("inf")
    for alpha in range(2, 65):
        rdp_per_step = (q * q * alpha) / (2.0 * sigma * sigma)
        eps = total_steps * rdp_per_step + log_inv_delta / (alpha - 1)
        if eps < best_eps:
            best_eps = eps
    return round(best_eps, 2)


def rdp_epsilon_increment(noise_multiplier: float = 1.1, sample_rate: float = 0.05) -> float:
    """Single-round approximate Renyi DP epsilon increment."""
    sigma = max(0.3, noise_multiplier)
    return round(min(0.65, (sample_rate * 8.0) / (sigma * sigma)), 3)


class CKKSContextWrapper:
    """
    Wraps TenSEAL CKKS homomorphic encryption (poly_modulus_degree=8192) when available,
    falling back to deterministic homomorphic-emulation vectors in lightweight environments.
    """

    def __init__(self, enabled: bool = True):
        self.enabled = enabled
        self.ctx = None
        if enabled and ts is not None:
            self.ctx = ts.context(
                ts.SCHEME_TYPE.CKKS,
                poly_modulus_degree=8192,
                coeff_mod_bit_sizes=[60, 40, 40, 60],
            )
            self.ctx.generate_galois_keys()
            self.ctx.global_scale = 2**40

    def encrypt_flat(self, values: List[float]):
        if self.ctx is not None and ts is not None:
            return ts.ckks_vector(self.ctx, values)
        return list(values)

    def aggregate_and_decrypt(self, ciphertexts: List, weights: List[float]) -> List[float]:
        if not ciphertexts:
            return []
        if self.ctx is not None:
            acc = ciphertexts[0] * weights[0]
            for ct, w in zip(ciphertexts[1:], weights[1:]):
                acc = acc + (ct * w)
            return acc.decrypt()

        length = len(ciphertexts[0])
        out = [0.0] * length
        for vec, w in zip(ciphertexts, weights):
            for i, val in enumerate(vec):
                out[i] += val * w
        return out


__all__ = [
    "CKKSContextWrapper",
    "HashChainedAuditLog",
    "check_byzantine_outlier",
    "clip_and_noise_gradients",
    "compute_cumulative_rdp_epsilon",
    "compute_zk_gradient_proof",
    "l2_norm",
    "rdp_epsilon_increment",
]
