"""Federated aggregation strategies: FedAvg, FedProx, and SCAFFOLD (Flower-compatible)."""

from __future__ import annotations

import importlib
from typing import List, Sequence, Tuple

try:
    importlib.import_module("flwr")
    HAS_FLWR = True
except ImportError:
    HAS_FLWR = False


def aggregate_deltas(
    global_weights: List[List[float]],
    client_deltas: Sequence[Tuple[List[List[float]], int]],
    strategy: str = "FedAvg",
    server_lr: float = 1.0,
    control_variate: List[List[float]] | None = None,
) -> Tuple[List[List[float]], List[List[float]]]:
    """
    Weighted aggregation across participating Indian hospital nodes.
    Supports FedAvg, FedProx, and SCAFFOLD variance-reduced updates.
    """
    if not client_deltas:
        return global_weights, control_variate or [[0.0] * len(r) for r in global_weights]

    total_samples = sum(max(1, n) for _, n in client_deltas)
    rows = len(global_weights)
    cols = len(global_weights[0])

    agg_delta = [[0.0] * cols for _ in range(rows)]
    for delta, n_samples in client_deltas:
        weight = max(1, n_samples) / total_samples
        for r in range(rows):
            for c in range(cols):
                agg_delta[r][c] += delta[r][c] * weight

    new_variate = control_variate or [[0.0] * cols for _ in range(rows)]
    if strategy.lower() == "scaffold":
        for r in range(rows):
            for c in range(cols):
                new_variate[r][c] = 0.8 * new_variate[r][c] + 0.2 * agg_delta[r][c]
                agg_delta[r][c] = agg_delta[r][c] - 0.1 * new_variate[r][c]

    updated_weights = [
        [global_weights[r][c] + server_lr * agg_delta[r][c] for c in range(cols)]
        for r in range(rows)
    ]
    return updated_weights, new_variate
