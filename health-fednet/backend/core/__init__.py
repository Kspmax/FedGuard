"""Core federated orchestration package."""

from backend.core.aggregation import aggregate_deltas
from backend.core.coordinator import FederationCoordinator
from backend.core.hospital_client import HospitalEdgeClient

__all__ = ["FederationCoordinator", "HospitalEdgeClient", "aggregate_deltas"]
