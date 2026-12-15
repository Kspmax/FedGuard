"""Central Federated Learning coordinator for HealthFedNet India (ICMR / ABDM HFR Consortium)."""

from __future__ import annotations

import hashlib
from pathlib import Path
from typing import Dict, List

from backend.config.settings import CONSORTIUM_NAME, DEFAULT_FL_CONFIG, INDIAN_CARDIAC_HOSPITALS, REGULATORY_STANDARDS
from backend.core.aggregation import aggregate_deltas
from backend.core.hospital_client import HospitalEdgeClient
from backend.data.fhir_loader import CARDIAC_FEATURE_NAMES, PATHOLOGY_CLASSES, REF_MEANS, REF_STDS
from backend.fairness.fairness_metrics import compute_consortium_fairness
from backend.models.classifier import (
    evaluate_binary_metrics,
    init_linear_weights,
    predict_proba,
    save_checkpoint,
    train_local_sgd,
)
from backend.monitoring.metrics_tracker import build_monitoring_summary
from backend.privacy.dp_ckks import CKKSContextWrapper, compute_cumulative_rdp_epsilon
from backend.security.audit_chain import HashChainedAuditLog


class FederationCoordinator:
    def __init__(self, checkpoint_dir: Path | None = None):
        self.checkpoint_dir = checkpoint_dir or (Path(__file__).resolve().parent.parent / "checkpoints")
        self.total_rounds = 25
        self.config: Dict = dict(DEFAULT_FL_CONFIG)
        self.clients: Dict[str, HospitalEdgeClient] = {}
        self.reset()
        for _ in range(5):
            self.execute_round()

    def reset(self) -> Dict:
        self.round = 0
        self.is_paused = False
        self.is_stopped = False
        self.epsilon = 0.0
        self.global_weights = init_linear_weights(input_dim=13, num_classes=len(PATHOLOGY_CLASSES), seed=7)
        self.control_variate = None
        self.audit = HashChainedAuditLog()

        self.clients = {profile.id: HospitalEdgeClient(profile=profile) for profile in INDIAN_CARDIAC_HOSPITALS}

        init_metrics = self._evaluate_global(threshold=0.5)
        self.accuracy_history = [init_metrics["accuracy"]]
        self.loss_history = [init_metrics["loss"]]

        total_records = sum(c.class_counts.get("total", 0) for c in self.clients.values())
        self.audit.append(
            "INFO",
            f"Initialized Round 0 across {len(self.clients)} ABDM HFR Indian Cardiac centers ({total_records} patient records, DPDP Act 2023 zero-PII).",
        )
        return self.get_state()

    def _combined_test_set(self):
        all_X: List[List[float]] = []
        all_y: List[int] = []
        for client in self.clients.values():
            if client.state != "quarantined":
                client.evaluate_on_test(self.global_weights)
                all_X.extend(client.X_test)
                all_y.extend(client.y_test)
        return all_X, all_y

    def _evaluate_global(self, threshold: float = 0.5) -> Dict:
        all_X, all_y = self._combined_test_set()
        return evaluate_binary_metrics(self.global_weights, all_X, all_y, threshold=threshold)

    def update_config(self, new_cfg: Dict) -> Dict:
        self.config.update(new_cfg)
        self.audit.append(
            "INFO",
            f"Config updated: {self.config['strategy']} LR={self.config['lr']} eps_budget={self.config['epsilonBudget']}",
        )
        return self.config

    def set_quarantine(self, node_id: str, quarantine: bool | None = None) -> Dict | None:
        client = self.clients.get(node_id)
        if not client:
            return None
        next_q = (client.state != "quarantined") if quarantine is None else quarantine
        client.state = "quarantined" if next_q else "done"
        self.audit.append("WARN" if next_q else "OK", f"{client.profile.name} state set to {client.state}", node_id)
        return client.to_dict()

    def set_consent(self, node_id: str, revoked: bool) -> Dict | None:
        client = self.clients.get(node_id)
        if not client:
            return None
        client.consent_active = not revoked
        self.audit.append(
            "WARN" if revoked else "OK",
            f"DPDP Act 2023 consent artifact {'revoked' if revoked else 'activated'} for {client.profile.name}",
            node_id,
        )
        return client.to_dict()

    def execute_round(self) -> Dict:
        if self.is_stopped:
            return {"status": "stopped", "round": self.round}
        if self.epsilon >= self.config["epsilonBudget"]:
            self.is_paused = True
            self.audit.append("WARN", f"DP privacy budget exhausted ({self.epsilon}/{self.config['epsilonBudget']})")
            return {"status": "budget_exhausted", "round": self.round}

        next_round = self.round + 1
        ckks = CKKSContextWrapper(enabled=bool(self.config["ckksEnabled"]))

        results = []
        for client in self.clients.values():
            res = client.run_local_round(
                global_weights=self.global_weights,
                round_num=next_round,
                lr=float(self.config["lr"]),
                epochs=int(self.config["epochs"]),
                batch_size=int(self.config["batchSize"]),
                l2_clip=float(self.config["l2Clip"]),
                strategy=str(self.config["strategy"]),
                ckks=ckks,
                byzantine_filter_enabled=bool(self.config["byzantineFilterEnabled"]),
            )
            if res["accepted"]:
                results.append(res)

        if results:
            total_samples = sum(r["samples"] for r in results)
            weights = [r["samples"] / total_samples for r in results]
            agg_flat = ckks.aggregate_and_decrypt([r["ciphertext"] for r in results], weights)
            rows, cols = results[0]["delta_shape"]
            agg_matrix = [agg_flat[i * cols : (i + 1) * cols] for i in range(rows)]
            self.global_weights, self.control_variate = aggregate_deltas(
                self.global_weights,
                [(agg_matrix, total_samples)],
                strategy=str(self.config["strategy"]),
                control_variate=self.control_variate,
            )

            eval_metrics = self._evaluate_global(threshold=0.5)
            self.round = next_round
            self.accuracy_history.append(eval_metrics["accuracy"])
            self.loss_history.append(eval_metrics["loss"])
            avg_train_size = round(total_samples / max(1, len(results)))
            self.epsilon = min(
                float(self.config["epsilonBudget"]),
                compute_cumulative_rdp_epsilon(
                    rounds=self.round,
                    batch_size=int(self.config["batchSize"]),
                    epochs=int(self.config["epochs"]),
                    avg_train_size=avg_train_size,
                    noise_multiplier=1.3,
                ),
            )

            self.audit.append(
                "OK",
                f"Round {self.round} ({self.config['strategy']}) evaluated across Indian HFR cohort: acc={eval_metrics['accuracy']}%, loss={eval_metrics['loss']}, eps={self.epsilon}",
            )

        return self.get_state()

    def predict_patient(self, raw_features: List[float]) -> Dict:
        """Predict CAD probability for a 13-feature cardiac profile standardized against consortium scales."""
        if len(raw_features) < 13:
            raise ValueError("Expected 13 clinical cardiac features.")

        standardized = [(float(v) - m) / s for v, m, s in zip(raw_features[:13], REF_MEANS, REF_STDS)]
        probs = predict_proba(self.global_weights, standardized)
        cad_prob = round(probs[1] * 100.0, 1)
        return {
            "round": self.round,
            "cadProbabilityPct": cad_prob,
            "normalProbabilityPct": round(probs[0] * 100.0, 1),
            "prediction": "Coronary Artery Disease Risk" if probs[1] >= 0.5 else "Low CAD Risk (Normal)",
            "featuresUsed": CARDIAC_FEATURE_NAMES,
        }

    def get_fairness(self) -> Dict:
        node_dicts = [c.to_dict() for c in self.clients.values()]
        return compute_consortium_fairness(node_dicts)

    def get_analytics(self, threshold: float = 0.5) -> Dict:
        metrics = self._evaluate_global(threshold=threshold)
        all_X, all_y = self._combined_test_set()
        total_records = sum(c.class_counts.get("total", 0) for c in self.clients.values())

        isolated_curves: Dict[str, List[float]] = {}
        rounds_eval = max(1, len(self.accuracy_history))
        for cid, client in self.clients.items():
            w_iso = init_linear_weights(input_dim=13, num_classes=len(PATHOLOGY_CLASSES), seed=7)
            curve = [self.accuracy_history[0]]
            for r in range(1, rounds_eval):
                w_iso, _, _, _ = train_local_sgd(
                    global_weights=w_iso,
                    X=client.X_train,
                    y=client.y_train,
                    lr=max(0.005, float(self.config["lr"]) * 3.0),
                    epochs=int(self.config["epochs"]),
                    batch_size=int(self.config["batchSize"]),
                    seed=r * 19 + len(cid),
                )
                iso_eval = evaluate_binary_metrics(w_iso, all_X, all_y, threshold=threshold)
                curve.append(iso_eval["accuracy"])
            isolated_curves[cid] = curve

        node_dicts = [c.to_dict() for c in self.clients.values()]
        fairness = compute_consortium_fairness(node_dicts)
        monitoring = build_monitoring_summary(
            round_num=self.round,
            accuracy_history=self.accuracy_history,
            loss_history=self.loss_history,
            epsilon=self.epsilon,
            max_epsilon=float(self.config["epsilonBudget"]),
            nodes=node_dicts,
        )

        return {
            "consortium": CONSORTIUM_NAME,
            "round": self.round,
            "totalRecords": total_records,
            "testRecords": len(all_y),
            "classes": PATHOLOGY_CLASSES,
            "accuracyHistory": self.accuracy_history,
            "lossHistory": self.loss_history,
            "isolatedBaselines": isolated_curves,
            "fairness": fairness,
            "monitoring": monitoring,
            "hospitalDistributions": [
                {
                    "id": c.profile.id,
                    "hfrId": c.profile.hfr_id,
                    "name": c.profile.name,
                    "location": c.profile.location,
                    "region": c.profile.region,
                    "total": c.class_counts.get("total", 0),
                    "normal": c.class_counts.get("normal", 0),
                    "cad": c.class_counts.get("cad", 0),
                    "acc": c.acc,
                    "sensitivity": c.sensitivity,
                }
                for c in self.clients.values()
            ],
            **metrics,
        }

    def export_checkpoint(self) -> Dict:
        ckpt_hash = hashlib.sha256(str(self.global_weights).encode("utf-8")).hexdigest()[:24]
        payload = {
            "consortium": CONSORTIUM_NAME,
            "model_type": "CardiacNet-India-HFR-Federated",
            "dataset": "Multi-Center Indian Cardiac Consortium (920 Records across 4 HFR Centers)",
            "compliance": REGULATORY_STANDARDS,
            "framework": "Flower FL 1.8 + PyTorch 2.2",
            "aggregation_round": self.round,
            "consensus_accuracy": self.accuracy_history[-1],
            "training_loss": self.loss_history[-1],
            "encryption": "TenSEAL CKKS Homomorphic 8192-poly",
            "privacy_epsilon": self.epsilon,
            "privacy_delta": 1e-5,
            "checkpoint_hash": f"sha256:{ckpt_hash}",
            "weights": self.global_weights,
        }
        save_checkpoint(self.checkpoint_dir / f"round_{self.round}_model.pt", payload)
        return payload

    def get_state(self) -> Dict:
        node_dicts = [c.to_dict() for c in self.clients.values()]
        fairness = compute_consortium_fairness(node_dicts)
        monitoring = build_monitoring_summary(
            round_num=self.round,
            accuracy_history=self.accuracy_history,
            loss_history=self.loss_history,
            epsilon=self.epsilon,
            max_epsilon=float(self.config["epsilonBudget"]),
            nodes=node_dicts,
        )
        return {
            "consortium": CONSORTIUM_NAME,
            "standards": REGULATORY_STANDARDS,
            "round": self.round,
            "totalRounds": self.total_rounds,
            "isPaused": self.is_paused,
            "isStopped": self.is_stopped,
            "accuracyHistory": self.accuracy_history,
            "lossHistory": self.loss_history,
            "epsilon": self.epsilon,
            "maxEpsilon": self.config["epsilonBudget"],
            "totalRecords": sum(c.class_counts.get("total", 0) for c in self.clients.values()),
            "config": self.config,
            "nodes": node_dicts,
            "fairness": fairness,
            "monitoring": monitoring,
            "auditLogs": self.audit.entries[-30:],
        }
