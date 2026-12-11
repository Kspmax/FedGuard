"""Tamper-evident hash-chained audit log aligned with ABDM & DPDP Act 2023 audit integrity."""

from __future__ import annotations

import hashlib
from typing import Dict, List


class HashChainedAuditLog:
    """Append-only SHA-256 hash-chained log verifying non-repudiation of FL events."""

    def __init__(self):
        self.prev_hash = "GENESIS"
        self.entries: List[Dict] = []

    def append(self, lvl: str, msg: str, node_id: str | None = None) -> Dict:
        raw = f"{self.prev_hash}|{lvl}|{node_id or ''}|{msg}"
        entry_hash = hashlib.sha256(raw.encode("utf-8")).hexdigest()[:24]
        record = {
            "id": len(self.entries) + 1,
            "lvl": lvl,
            "msg": msg,
            "node_id": node_id,
            "prev_hash": self.prev_hash,
            "entry_hash": entry_hash,
        }
        self.prev_hash = entry_hash
        self.entries.append(record)
        return record
