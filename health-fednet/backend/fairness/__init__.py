"""Fairness package evaluating inter-hospital and Indian regional model equity."""

from backend.fairness.fairness_metrics import compute_consortium_fairness

__all__ = ["compute_consortium_fairness"]
