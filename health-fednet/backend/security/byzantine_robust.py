"""Byzantine-resilient gradient norm inspection and outlier filtering."""

from __future__ import annotations

import math
from typing import List


def l2_norm(matrix: List[List[float]]) -> float:
    """Compute Frobenius / L2 norm of a 2D weight delta matrix."""
    return math.sqrt(sum(v * v for row in matrix for v in row))


def check_byzantine_outlier(norm_value: float, max_norm: float = 1.8) -> bool:
    """Return True if update is valid (within norm bound), False if flagged as Byzantine outlier."""
    return norm_value <= max_norm
