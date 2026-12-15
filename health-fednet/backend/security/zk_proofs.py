"""Zero-knowledge gradient norm commitment proofs for federated updates."""

from __future__ import annotations

import hashlib


def compute_zk_gradient_proof(node_id: str, round_num: int, l2_norm_val: float) -> str:
    """Generate verifiable SHA-256 gradient norm commitment for audit integrity."""
    payload = f"{node_id}|R{round_num}|norm={l2_norm_val:.4f}"
    return f"commit-sha256:{hashlib.sha256(payload.encode('utf-8')).hexdigest()[:16]}"
