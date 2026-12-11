"""Consortium monitoring & telemetry tracker."""

from __future__ import annotations

from typing import Dict, List


def build_monitoring_summary(
    round_num: int,
    accuracy_history: List[float],
    loss_history: List[float],
    epsilon: float,
    max_epsilon: float,
    nodes: List[Dict],
) -> Dict:
    """Summarize training convergence, DP budget burn, and DPDP/HFR node compliance."""
    latest_acc = accuracy_history[-1] if accuracy_history else 0.0
    prev_acc = accuracy_history[-2] if len(accuracy_history) > 1 else latest_acc
    latest_loss = loss_history[-1] if loss_history else 0.0
    prev_loss = loss_history[-2] if len(loss_history) > 1 else latest_loss

    budget_pct = round(min(100.0, (epsilon / max(0.1, max_epsilon)) * 100.0), 1)
    active_nodes = [n for n in nodes if n.get("state") != "quarantined" and n.get("consentActive", True)]

    return {
        "round": round_num,
        "accuracyDelta": round(latest_acc - prev_acc, 2),
        "lossDelta": round(latest_loss - prev_loss, 4),
        "epsilonRemaining": round(max(0.0, max_epsilon - epsilon), 2),
        "budgetUtilizationPct": budget_pct,
        "hfrVerifiedNodes": len(nodes),
        "dpdpConsentActiveNodes": sum(1 for n in nodes if n.get("consentActive", True)),
        "participatingNodes": len(active_nodes),
    }
