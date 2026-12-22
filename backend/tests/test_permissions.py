import pytest
from sqlalchemy import select

from app.core.permissions import PERMISSIONS, has_permission, permissions_for
from app.models.audit_log import AuditLog
from app.models.user import Role

PASSWORD_PROTECTED = [("GET", "/api/users"), ("GET", "/api/audit")]


def test_every_role_has_a_permission_entry():
    """Adding a Role but forgetting its permissions would silently lock them out."""
    assert set(PERMISSIONS) == set(Role)


def test_multiple_roles_get_the_union():
    perms = permissions_for([Role.MANAGER, Role.RECRUITER])
    assert "request:create" in perms and "profile:write" in perms
    assert not has_permission([Role.MANAGER, Role.RECRUITER], "user:manage")


@pytest.mark.parametrize("method,path", PASSWORD_PROTECTED)
def test_no_token_is_401(client, method, path):
    assert client.request(method, path).status_code == 401


@pytest.mark.parametrize("method,path", PASSWORD_PROTECTED)
@pytest.mark.parametrize(
    "role", [Role.MANAGER, Role.RECRUITER, Role.INTERNAL_EVALUATOR, Role.ASSESSOR]
)
def test_non_hr_roles_get_403(make_user, client, auth_headers, method, path, role):
    make_user("staff@doxa-test.com", roles=[role])
    resp = client.request(method, path, headers=auth_headers("staff@doxa-test.com"))
    assert resp.status_code == 403


@pytest.mark.parametrize("method,path", PASSWORD_PROTECTED)
def test_hr_gets_200(make_user, client, auth_headers, method, path):
    make_user("hr@doxa-test.com", roles=[Role.HR])
    resp = client.request(method, path, headers=auth_headers("hr@doxa-test.com"))
    assert resp.status_code == 200


def test_denied_attempts_are_audited(make_user, client, auth_headers, db):
    make_user("m@doxa-test.com", roles=[Role.MANAGER])
    client.get("/api/users", headers=auth_headers("m@doxa-test.com"))
    row = db.scalars(select(AuditLog).where(AuditLog.action == "auth.permission_denied")).one()
    assert row.details["permission"] == "user:manage"
    assert row.details["path"] == "/api/users"
