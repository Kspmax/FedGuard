"""Consortium configuration, ABDM/DPDP compliance metadata, and Indian HFR hospital node registry."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List

CONSORTIUM_NAME = "HealthFedNet India · ICMR Cardiac Consortium"
REGULATORY_STANDARDS = [
    "ABDM HFR / HPR Verified",
    "DPDP Act 2023 (Zero Patient PII)",
    "HL7 FHIR R4 · SNOMED-CT",
]

DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data" / "cardiac"

DEFAULT_FL_CONFIG: Dict = {
    "strategy": "FedAvg",
    "lr": 0.03,
    "epochs": 4,
    "batchSize": 24,
    "epsilonBudget": 8.0,
    "l2Clip": 1.5,
    "ckksEnabled": True,
    "zkProofEnabled": True,
    "byzantineFilterEnabled": True,
}


@dataclass(frozen=True)
class HospitalProfile:
    id: str
    hfr_id: str
    facility_type: str
    name: str
    location: str
    region: str
    ip: str
    filename: str
    samples: int


INDIAN_CARDIAC_HOSPITALS: List[HospitalProfile] = [
    HospitalProfile(
        id="aiims-delhi",
        hfr_id="IN-HFR-DL-0001",
        facility_type="Apex Tertiary Cardiac Center",
        name="AIIMS New Delhi",
        location="New Delhi, Delhi",
        region="North India",
        ip="10.14.2.11",
        filename="cleveland.data",
        samples=303,
    ),
    HospitalProfile(
        id="apollo-chennai",
        hfr_id="IN-HFR-TN-0042",
        facility_type="Multi-Specialty Cardiac Institute",
        name="Apollo Hospitals Chennai",
        location="Chennai, Tamil Nadu",
        region="South India",
        ip="10.18.4.12",
        filename="hungarian.data",
        samples=294,
    ),
    HospitalProfile(
        id="narayana-blr",
        hfr_id="IN-HFR-KA-0108",
        facility_type="High-Volume Cardiac Care",
        name="Narayana Health Bengaluru",
        location="Bengaluru, Karnataka",
        region="South India",
        ip="10.22.8.91",
        filename="switzerland.data",
        samples=123,
    ),
    HospitalProfile(
        id="medanta-gurugram",
        hfr_id="IN-HFR-HR-0076",
        facility_type="Quaternary Cardiac Institute",
        name="Medanta Gurugram",
        location="Gurugram, Haryana",
        region="NCR / North India",
        ip="10.26.9.44",
        filename="va.data",
        samples=200,
    ),
]
