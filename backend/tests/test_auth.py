from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.models.audit_log import AuditLog
from app.models.outbox_event import OutboxEvent
from app.models.user import Role, User

EMAIL = "manager@doxa-test.com"


def actions(db):
    db.expire_all()
    return [a.action for a in db.scalars(select(AuditLog).order_by(AuditLog.id))]


def test_login_succeeds_and_is_audited(make_user, login, db):
    make_user(EMAIL)
    resp = login(EMAIL)
    assert resp.status_code == 200
    assert resp.json()["token_type"] == "bearer"
    assert "auth.login_succeeded" in actions(db)


def test_email_is_case_insensitive(make_user, login):
    make_user(EMAIL)
    assert login(EMAIL.upper()).status_code == 200


def test_wrong_password_and_unknown_email_look_identical(make_user, login, db):
    make_user(EMAIL)
    wrong = login(EMAIL, "not-the-password")
    unknown = login("nobody@doxa-test.com", "whatever-password")
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()
    assert actions(db).count("auth.login_failed") == 2


def test_five_failures_lock_the_account_and_alert_hr(make_user, login, db):
    make_user(EMAIL)
    codes = [login(EMAIL, "bad-password-1").status_code for _ in range(5)]
    assert codes == [401, 401, 401, 401, 423]

    # Even the CORRECT password is refused while locked.
    assert login(EMAIL).status_code == 423

    assert "auth.account_locked" in actions(db)
    events = db.scalars(select(OutboxEvent)).all()
    assert [e.event_type for e in events] == ["security.account_locked"]


def test_lock_expires_and_counters_reset(make_user, login, db):
    user = make_user(EMAIL)
    for _ in range(5):
        login(EMAIL, "bad-password-1")
    db.expire_all()
    u = db.get(User, user.id)
    u.locked_until = datetime.now(timezone.utc) - timedelta(seconds=1)
    db.commit()

    assert login(EMAIL).status_code == 200
    db.expire_all()
    u = db.get(User, user.id)
    assert u.failed_login_attempts == 0 and u.locked_until is None


def test_inactive_user_cannot_log_in(make_user, login, db):
    user = make_user(EMAIL)
    user.is_active = False
    db.commit()
    assert login(EMAIL).status_code == 401


def test_garbage_and_missing_tokens_are_rejected(client):
    assert client.get("/api/auth/me").status_code == 401
    bad = client.get("/api/auth/me", headers={"Authorization": "Bearer not.a.token"})
    assert bad.status_code == 401


def test_me_returns_roles(make_user, client, auth_headers):
    make_user(EMAIL, roles=[Role.MANAGER, Role.RECRUITER])
    body = client.get("/api/auth/me", headers=auth_headers(EMAIL)).json()
    assert body["roles"] == ["manager", "recruiter"]


def test_logout_all_revokes_existing_tokens(make_user, client, auth_headers):
    make_user(EMAIL)
    headers = auth_headers(EMAIL)
    assert client.get("/api/auth/me", headers=headers).status_code == 200
    assert client.post("/api/auth/logout-all", headers=headers).status_code == 204
    assert client.get("/api/auth/me", headers=headers).status_code == 401
    # ...but logging in again works.
    assert client.get("/api/auth/me", headers=auth_headers(EMAIL)).status_code == 200
