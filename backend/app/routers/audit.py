from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_permission
from app.models.audit_log import AuditLog
from app.models.user import User
from app.schemas.audit import AuditLogRead

router = APIRouter()


@router.get("", response_model=list[AuditLogRead])
def list_audit(
    action: Optional[str] = None,
    entity_type: Optional[str] = None,
    entity_id: Optional[int] = None,
    root_entity_type: Optional[str] = None,
    root_entity_id: Optional[int] = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    actor: User = Depends(require_permission("history:read")),
    db: Session = Depends(get_db),
):
    """Newest first. In Phase 2, 'everything about R-17' = root_entity_type=recruitment_request&root_entity_id=17."""
    stmt = select(AuditLog)
    for column, value in (
        (AuditLog.action, action),
        (AuditLog.entity_type, entity_type),
        (AuditLog.entity_id, entity_id),
        (AuditLog.root_entity_type, root_entity_type),
        (AuditLog.root_entity_id, root_entity_id),
    ):
        if value is not None:
            stmt = stmt.where(column == value)
    stmt = stmt.order_by(AuditLog.id.desc()).limit(limit).offset(offset)
    return db.scalars(stmt).all()
