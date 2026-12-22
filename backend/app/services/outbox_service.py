from typing import Any, Optional

from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

from app.models.outbox_event import OutboxEvent


def enqueue(
    db: Session,
    *,
    event_type: str,
    aggregate_type: str,
    aggregate_id: Optional[int] = None,
    payload: Optional[dict[str, Any]] = None,
    idempotency_key: Optional[str] = None,
) -> None:
    """Queue background work in the SAME transaction as the change that caused it.
    A repeated idempotency_key is silently ignored, so retries never duplicate work."""
    stmt = pg_insert(OutboxEvent).values(
        event_type=event_type,
        aggregate_type=aggregate_type,
        aggregate_id=aggregate_id,
        payload=payload or {},
        idempotency_key=idempotency_key,
    )
    if idempotency_key is not None:
        stmt = stmt.on_conflict_do_nothing(index_elements=["idempotency_key"])
    db.execute(stmt)
