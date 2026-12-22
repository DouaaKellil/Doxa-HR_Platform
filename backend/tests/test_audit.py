import pytest
from sqlalchemy import select, text
from sqlalchemy.exc import DBAPIError

from app.models.audit_log import ActorType, AuditLog
from app.models.user import Role
from app.services import audit_service


def test_audit_rows_cannot_be_updated_or_deleted(db):
    audit_service.record(db, action="test.event", entity_type="thing", actor_type=ActorType.SYSTEM)
    db.commit()

    with pytest.raises(DBAPIError):
        db.execute(text("UPDATE audit_logs SET action = 'tampered'"))
    db.rollback()
    with pytest.raises(DBAPIError):
        db.execute(text("DELETE FROM audit_logs"))
    db.rollback()

    assert db.scalars(select(AuditLog.action)).one() == "test.event"


def test_record_does_not_commit_by_itself(db):
    """Audit + business change must succeed or fail together."""
    audit_service.record(db, action="test.event", entity_type="thing")
    db.rollback()
    assert db.scalars(select(AuditLog)).all() == []


def test_reason_before_after_conventions(db):
    row = audit_service.record(
        db, action="x", entity_type="y", reason="because", before={"a": 1}, after={"a": 2},
        details={"extra": True},
    )
    assert row.details == {"extra": True, "reason": "because", "before": {"a": 1}, "after": {"a": 2}}


def test_audit_endpoint_filters(make_user, client, auth_headers):
    make_user("hr@doxa-test.com", roles=[Role.HR])
    headers = auth_headers("hr@doxa-test.com")
    body = client.get("/api/audit", params={"action": "auth.login_succeeded"}, headers=headers).json()
    assert len(body) == 1 and body[0]["action"] == "auth.login_succeeded"
    assert client.get("/api/audit", params={"action": "nope"}, headers=headers).json() == []
