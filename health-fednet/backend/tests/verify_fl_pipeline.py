"""End-to-end verification test for HealthFedNet India modular cardiac FL pipeline."""

from backend.core.coordinator import FederationCoordinator


def run_verification():
    coord = FederationCoordinator()
    assert coord.round == 5, f"Expected pre-warmed Round 5 start, got {coord.round}"
    coord.reset()
    assert coord.round == 0, "Expected clean Round 0 after reset"
    assert len(coord.clients) == 4, "Expected 4 ABDM HFR Indian cardiac hospital centers"
    assert "aiims-delhi" in coord.clients, "Expected AIIMS New Delhi node"
    total_records = sum(c.class_counts["total"] for c in coord.clients.values())
    assert total_records == 920, f"Expected 920 real cardiac records, got {total_records}"

    state = coord.execute_round()
    assert state["round"] == 1, "Round did not advance to 1"
    assert state["auditLogs"][-1]["entry_hash"] != "GENESIS", "Hash chain failed"
    assert "fairness" in state and "accuracyParityRatio" in state["fairness"], "Missing fairness metrics"
    assert "monitoring" in state and "budgetUtilizationPct" in state["monitoring"], "Missing monitoring telemetry"

    coord.set_consent("medanta-gurugram", revoked=True)
    res = coord.execute_round()
    assert res["round"] == 2
    analytics = coord.get_analytics(threshold=0.5)
    assert analytics["testRecords"] > 0
    assert len(analytics["fairness"]["regionalSummary"]) >= 2
    ckpt = coord.export_checkpoint()
    assert "checkpoint_hash" in ckpt
    print(
        "ALL INDIAN HFR CARDIAC FL CHECKS PASSED:",
        ckpt["checkpoint_hash"],
        "Acc:",
        analytics["accuracy"],
        "Parity:",
        analytics["fairness"]["accuracyParityRatio"],
    )


if __name__ == "__main__":
    run_verification()
