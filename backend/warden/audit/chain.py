"""Hash-chained audit log. Any edit, insert or delete in history breaks the chain."""

import hashlib
import json
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from warden.models import AuditEntry

GENESIS = "0" * 64


def _digest(prev_hash: str, run_id: str | None, event: str, payload: dict[str, Any], ts: str) -> str:
    body = json.dumps(
        {"prev": prev_hash, "run": run_id, "event": event, "payload": payload, "ts": ts},
        sort_keys=True,
        default=str,
    )
    return hashlib.sha256(body.encode()).hexdigest()


def append(session: Session, event: str, payload: dict[str, Any], run_id: str | None = None) -> AuditEntry:
    last = session.scalars(select(AuditEntry).order_by(AuditEntry.seq.desc()).limit(1)).first()
    prev = last.hash if last else GENESIS
    ts = datetime.now(UTC).isoformat()
    entry = AuditEntry(run_id=run_id, event=event, payload=payload, ts=ts, prev_hash=prev, hash="")
    entry.hash = _digest(prev, run_id, event, payload, ts)
    session.add(entry)
    session.flush()
    return entry


def verify(session: Session) -> tuple[bool, int, int | None]:
    """Walk the chain. Returns (ok, entries_checked, first_broken_seq)."""
    prev = GENESIS
    count = 0
    for e in session.scalars(select(AuditEntry).order_by(AuditEntry.seq)):
        count += 1
        expected = _digest(prev, e.run_id, e.event, e.payload, e.ts)
        if e.prev_hash != prev or e.hash != expected:
            return False, count, e.seq
        prev = e.hash
    return True, count, None
