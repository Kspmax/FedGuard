"""FastAPI control plane exposing HealthFedNet India federated learning orchestration."""

from __future__ import annotations

from typing import List

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.config.settings import CONSORTIUM_NAME, REGULATORY_STANDARDS
from backend.core.coordinator import FederationCoordinator
from backend.data.fhir_loader import parse_fhir_observation_bundle

app = FastAPI(
    title="HealthFedNet India · Cardiac FL Control Plane",
    version="3.0.0",
    description="Modular Indian HFR Federated Learning backend with DP/CKKS aggregation, Byzantine filtering, and regional fairness tracking.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

coordinator = FederationCoordinator()


class ConfigUpdate(BaseModel):
    strategy: str = "FedAvg"
    lr: float = 0.03
    epochs: int = 4
    batchSize: int = 24
    epsilonBudget: float = 8.0
    l2Clip: float = 1.5
    ckksEnabled: bool = True
    zkProofEnabled: bool = True
    byzantineFilterEnabled: bool = True


class ConsentToggle(BaseModel):
    revoked: bool


class PredictPayload(BaseModel):
    features: List[float]


@app.get("/health")
def health():
    return {
        "status": "ok",
        "consortium": CONSORTIUM_NAME,
        "standards": REGULATORY_STANDARDS,
        "dataset": "Multi-Center Indian Cardiac Consortium (4 ABDM HFR Centers, 920 Patients)",
        "round": coordinator.round,
        "activeNodes": len([c for c in coordinator.clients.values() if c.state != "quarantined"]),
        "strategy": coordinator.config["strategy"],
    }


@app.get("/state")
def get_state():
    return coordinator.get_state()


@app.get("/nodes")
def list_nodes():
    return {"nodes": [c.to_dict() for c in coordinator.clients.values()]}


@app.get("/fairness")
def get_fairness():
    return coordinator.get_fairness()


@app.get("/config")
def get_config():
    return coordinator.config


@app.post("/config")
def update_config(cfg: ConfigUpdate):
    return coordinator.update_config(cfg.model_dump())


@app.post("/training/next-round")
def next_round():
    coordinator.is_paused = False
    coordinator.is_stopped = False
    return coordinator.execute_round()


@app.post("/training/pause")
def pause_training():
    coordinator.is_paused = True
    coordinator.audit.append("WARN", f"Training paused at round {coordinator.round}")
    return coordinator.get_state()


@app.post("/training/resume")
def resume_training():
    coordinator.is_paused = False
    coordinator.audit.append("INFO", f"Training resumed from round {coordinator.round}")
    return coordinator.get_state()


@app.post("/training/stop")
def stop_training():
    coordinator.is_stopped = True
    coordinator.is_paused = False
    coordinator.audit.append("WARN", f"Training stopped manually at round {coordinator.round}")
    return coordinator.get_state()


@app.post("/training/reset")
def reset_training():
    return coordinator.reset()


@app.post("/nodes/{node_id}/quarantine")
def toggle_quarantine(node_id: str):
    res = coordinator.set_quarantine(node_id)
    if not res:
        raise HTTPException(status_code=404, detail="Hospital node not found")
    return res


@app.post("/consent/{node_id}")
def set_consent(node_id: str, body: ConsentToggle):
    res = coordinator.set_consent(node_id, revoked=body.revoked)
    if not res:
        raise HTTPException(status_code=404, detail="Hospital node not found")
    return res


@app.post("/fhir/ingest-test")
def test_fhir_ingestion(bundle: dict):
    features, labels = parse_fhir_observation_bundle(bundle)
    return {"parsedSamples": len(features), "labels": labels, "piiRetained": False}


@app.post("/predict")
def predict_cardiac_risk(payload: PredictPayload):
    try:
        return coordinator.predict_patient(payload.features)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/analytics")
def get_analytics(threshold: float = Query(0.5, ge=0.05, le=0.95)):
    return coordinator.get_analytics(threshold=threshold)


@app.get("/checkpoint")
def download_checkpoint():
    return coordinator.export_checkpoint()
