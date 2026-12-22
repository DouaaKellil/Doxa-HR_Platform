from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict

from app.models.audit_log import ActorType


class AuditLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    actor_type: ActorType
    actor_id: Optional[int]
    actor_identifier: Optional[str]
    action: str
    entity_type: str
    entity_id: Optional[int]
    root_entity_type: Optional[str]
    root_entity_id: Optional[int]
    details: dict[str, Any]
    created_at: datetime
