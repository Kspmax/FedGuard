"""Indian HFR hospital edge client executing local SGD training on real cardiac cohorts."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, List

from backend.config.settings import HospitalProfile
from backend.data.fhir_loader import load_uci_cardiac_hospital_cohort
from backend.models.classifier import evaluate_binary_metrics, train_local_sgd
from backend.privacy.dp_ckks import CKKSContextWrapper, clip_and_noise_gradients
from backend.security.byzantine_robust import check_byzantine_outlier
from backend.security.zk_proofs import compute_zk_gradient_proof


@dataclass
class HospitalEdgeClient:
    profile: HospitalProfile
    state: str = "done"  # training | done | waiting | quarantined
    sigma: float = 1.3
    acc: float = 0.0
    sensitivity: float = 0.0
    local_loss: float = 0.0
    zk_proof: str = "Pending Round 1"
    consent_active: bool = True
    X_train: List[List[float]] = field(default_factory=list)
    y_train: List[int] = field(default_factory=list)
    X_test: List[List[float]] = field(default_factory=list)
    y_test: List[int] = field(default_factory=list)
    class_counts: Dict[str, int] = field(default_factory=dict)

    def __post_init__(self):
        if not self.X_train:
            (
                self.X_train,
                self.y_train,
                self.X_test,
                self.y_test,
                self.class_counts,
            ) = load_uci_cardiac_hospital_cohort(self.profile)

    def evaluate_on_test(self, weights: List[List[float]]) -> Dict:
        metrics = evaluate_binary_metrics(weights, self.X_test, self.y_test)
        self.acc = metrics["accuracy"]
        self.sensitivity = metrics["sensitivity"]
        self.local_loss = metrics["loss"]
        return metrics

    def run_local_round(
        self,
        global_weights: List[List[float]],
        round_num: int,
        lr: float,
        epochs: int,
        batch_size: int,
        l2_clip: float,
        strategy: str,
        ckks: CKKSContextWrapper,
        byzantine_filter_enabled: bool = True,
    ) -> Dict:
        if self.state == "quarantined" or not self.consent_active:
            return {"accepted": False, "reason": "quarantined_or_revoked", "node_id": self.profile.id}

        proximal_mu = 0.05 if strategy.lower() == "fedprox" else 0.0
        local_weights, delta, train_loss, _ = train_local_sgd(
            global_weights=global_weights,
            X=self.X_train,
            y=self.y_train,
            lr=max(0.005, lr * 3.0),
            epochs=epochs,
            batch_size=batch_size,
            proximal_mu=proximal_mu,
            seed=round_num * 37 + len(self.profile.id),
        )

        test_metrics = evaluate_binary_metrics(local_weights, self.X_test, self.y_test)
        self.acc = test_metrics["accuracy"]
        self.sensitivity = test_metrics["sensitivity"]
        self.local_loss = test_metrics["loss"]

        dp_delta, raw_norm = clip_and_noise_gradients(
            delta=delta,
            l2_clip=l2_clip,
            noise_multiplier=self.sigma,
            seed=round_num * 100 + len(self.profile.id),
            batch_size=batch_size,
        )

        if byzantine_filter_enabled and not check_byzantine_outlier(raw_norm, max_norm=max(2.5, l2_clip * 3.0)):
            self.state = "quarantined"
            return {"accepted": False, "reason": f"byzantine_outlier_norm={raw_norm}", "node_id": self.profile.id}

        flat_delta = [v for row in dp_delta for v in row]
        ciphertext = ckks.encrypt_flat(flat_delta)
        self.zk_proof = compute_zk_gradient_proof(self.profile.id, round_num, raw_norm)
        self.state = "done"

        return {
            "accepted": True,
            "node_id": self.profile.id,
            "samples": len(self.X_train),
            "local_acc": self.acc,
            "local_loss": train_loss,
            "raw_norm": raw_norm,
            "zk_proof": self.zk_proof,
            "ciphertext": ciphertext,
            "delta_shape": (len(dp_delta), len(dp_delta[0])),
        }

    def to_dict(self) -> Dict:
        return {
            "id": self.profile.id,
            "hfrId": self.profile.hfr_id,
            "facilityType": self.profile.facility_type,
            "name": self.profile.name,
            "location": self.profile.location,
            "region": self.profile.region,
            "ip": self.profile.ip,
            "samples": self.class_counts.get("total", self.profile.samples),
            "trainSamples": len(self.X_train),
            "testSamples": len(self.X_test),
            "normalCount": self.class_counts.get("normal", 0),
            "cadCount": self.class_counts.get("cad", 0),
            "acc": round(self.acc, 1),
            "sensitivity": round(self.sensitivity, 1),
            "loss": round(self.local_loss, 3),
            "state": self.state,
            "sigma": self.sigma,
            "zkProof": self.zk_proof,
            "fhirCompliant": True,
            "dpdpCompliant": True,
            "consentActive": self.consent_active,
        }
