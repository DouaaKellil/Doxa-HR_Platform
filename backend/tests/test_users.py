from sqlalchemy import select

from app.models.audit_log import AuditLog
from app.models.user import Role

HR = "hr@doxa-test.com"
NEW_USER = {
    "full_name": "Nassim Sales",
    "email": "nassim@doxa-test.com",
    "password": "a-very-long-password",
    "department": "Sales",
    "roles": ["manager"],
}


def test_phase1_acceptance_flow(make_user, client, auth_headers, login, db):
    """HR creates a Manager; the Manager logs in; is blocked from HR-only endpoints;
    and every step is visible in the audit log."""
    make_user(HR, roles=[Role.HR])
    hr_headers = auth_headers(HR)

    created = client.post("/api/users", json=NEW_USER, headers=hr_headers)
    assert created.status_code == 201
    assert created.json()["roles"] == ["manager"]

    manager_headers = auth_headers(NEW_USER["email"], NEW_USER["password"])
    assert client.get("/api/users", headers=manager_headers).status_code == 403

    seen = {a.action for a in db.scalars(select(AuditLog))}
    assert {"auth.login_succeeded", "user.created", "auth.permission_denied"} <= seen


def test_password_is_never_stored_or_logged_in_clear(make_user, client, auth_headers, db):
    make_user(HR, roles=[Role.HR])
    client.post("/api/users", json=NEW_USER, headers=auth_headers(HR))
    for row in db.scalars(select(AuditLog)):
        assert NEW_USER["password"] not in str(row.details)


def test_duplicate_email_is_409_even_with_different_case(make_user, client, auth_headers):
    make_user(HR, roles=[Role.HR])
    headers = auth_headers(HR)
    assert client.post("/api/users", json=NEW_USER, headers=headers).status_code == 201
    dup = {**NEW_USER, "email": NEW_USER["email"].upper()}
    assert client.post("/api/users", json=dup, headers=headers).status_code == 409


def test_weak_password_and_missing_roles_are_rejected(make_user, client, auth_headers):
    make_user(HR, roles=[Role.HR])
    headers = auth_headers(HR)
    assert client.post("/api/users", json={**NEW_USER, "password": "short"}, headers=headers).status_code == 422
    assert client.post("/api/users", json={**NEW_USER, "roles": []}, headers=headers).status_code == 422


def test_deactivation_needs_a_reason_and_kills_tokens(make_user, client, auth_headers, db):
    make_user(HR, roles=[Role.HR])
    target = make_user("target@doxa-test.com", roles=[Role.ASSESSOR])
    hr_headers = auth_headers(HR)
    target_headers = auth_headers("target@doxa-test.com")
    assert client.get("/api/auth/me", headers=target_headers).status_code == 200

    no_reason = client.post(f"/api/users/{target.id}/deactivate", json={}, headers=hr_headers)
    assert no_reason.status_code == 422

    ok = client.post(
        f"/api/users/{target.id}/deactivate", json={"reason": "Left the company"}, headers=hr_headers
    )
    assert ok.status_code == 200 and ok.json()["is_active"] is False

    assert client.get("/api/auth/me", headers=target_headers).status_code == 401
    row = db.scalars(select(AuditLog).where(AuditLog.action == "user.deactivated")).one()
    assert row.details["reason"] == "Left the company"
    assert row.details["before"] == {"is_active": True}


def test_hr_cannot_deactivate_self(make_user, client, auth_headers):
    me = make_user(HR, roles=[Role.HR])
    resp = client.post(
        f"/api/users/{me.id}/deactivate", json={"reason": "oops"}, headers=auth_headers(HR)
    )
    assert resp.status_code == 409
