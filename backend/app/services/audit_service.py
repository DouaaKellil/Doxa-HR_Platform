"""Append-only history. `record()` only ADDS a row to the caller's session and never
commits: the audit row and the change it describes succeed or fail together."""
from typing import Any, Optional

from sqlalchemy.orm import Session

from app.models.audit_log import ActorType, AuditLog
from app.models.user import User


def by(user: User) -> dict[str, Any]:
    """Actor keyword arguments for a signed-in staff member: record(db, **by(user), ...)"""
    return {
        "actor_type": ActorType.STAFF,
        "actor_id": user.id,
        "actor_identifier": user.email,
    }


def record(
    db: Session,
    *,
    action: str,
    entity_type: str,
    entity_id: Optional[int] = None,
    actor_type: ActorType = ActorType.SYSTEM,
    actor_id: Optional[int] = None,
    actor_identifier: Optional[str] = None,
    root_entity_type: Optional[str] = None,
    root_entity_id: Optional[int] = None,
    reason: Optional[str] = None,
    before: Optional[dict[str, Any]] = None,
    after: Optional[dict[str, Any]] = None,
    details: Optional[dict[str, Any]] = None,
) -> AuditLog:
    # Conventions the History page (H6) relies on: reason = "why", before/after = "changes".
    payload: dict[str, Any] = dict(details or {})
    if reason is not None:
        payload["reason"] = reason
    if before is not None:
        payload["before"] = before
    if after is not None:
        payload["after"] = after

    entry = AuditLog(
        actor_type=actor_type,
        actor_id=actor_id,
        actor_identifier=actor_identifier[:255] if actor_identifier else None,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        root_entity_type=root_entity_type,
        root_entity_id=root_entity_id,
        details=payload,
    )
    db.add(entry)
    return entry
