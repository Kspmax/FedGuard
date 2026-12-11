"""Inter-hospital & regional fairness evaluation (demographic parity and sensitivity gap)."""

from __future__ import annotations

from collections import defaultdict
from typing import Dict, List


def compute_consortium_fairness(node_metrics: List[Dict]) -> Dict:
    """
    Evaluate fairness across Indian clinical regions and participating HFR centers.
    Computes accuracy parity ratio (min/max), max accuracy disparity, and regional averages.
    """
    active = [n for n in node_metrics if n.get("state") != "quarantined" and n.get("samples", 0) > 0]
    if not active:
        return {
            "accuracyParityRatio": 1.0,
            "maxAccuracyGap": 0.0,
            "sensitivityGap": 0.0,
            "fairnessStatus": "Pending",
            "regionalSummary": [],
        }

    accs = [float(n.get("acc", 0.0)) for n in active]
    sens = [float(n.get("sensitivity", n.get("acc", 0.0))) for n in active]

    max_acc = max(accs)
    min_acc = min(accs)
    parity_ratio = round(min_acc / max_acc, 3) if max_acc > 0 else 1.0
    acc_gap = round(max_acc - min_acc, 1)
    sens_gap = round(max(sens) - min(sens), 1)

    by_region: Dict[str, List[Dict]] = defaultdict(list)
    for n in active:
        by_region[str(n.get("region", "India"))].append(n)

    regional_summary = []
    for region, items in by_region.items():
        avg_acc = round(sum(float(i.get("acc", 0.0)) for i in items) / len(items), 1)
        total_records = sum(int(i.get("samples", 0)) for i in items)
        regional_summary.append(
            {
                "region": region,
                "centers": len(items),
                "records": total_records,
                "avgAccuracy": avg_acc,
            }
        )

    status = "Equitable" if (parity_ratio >= 0.85 and acc_gap <= 14.0) else "Monitor Disparity"
    return {
        "accuracyParityRatio": parity_ratio,
        "maxAccuracyGap": acc_gap,
        "sensitivityGap": sens_gap,
        "fairnessStatus": status,
        "regionalSummary": regional_summary,
    }
