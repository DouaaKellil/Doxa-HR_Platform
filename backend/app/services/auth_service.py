from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import (
    DUMMY_HASH,
    hash_password,
    password_needs_rehash,
    verify_password,
)
from app.models.audit_log import ActorType
from app.models.user import User
from app.services import audit_service, outbox_service


class AuthError(Exception):
    """code is 'invalid_credentials' or 'account_locked'."""

    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


def _log_failure(db: Session, email: str, user: Optional[User], ip: Optional[str], why: str):
    audit_service.record(
        db,
        action="auth.login_failed",
        entity_type="user",
        entity_id=user.id if user else None,
        actor_type=ActorType.STAFF,
        actor_id=user.id if user else None,
        actor_identifier=email,
        details={"ip": ip, "why": why},
    )


def authenticate(db: Session, *, email: str, password: str, ip: Optional[str] = None) -> User:
    """Guardian rules, all deterministic:
    - wrong email and wrong password look identical to the caller
    - N failures lock the account for a fixed time and queue an HR alert
    - every outcome is written to the audit log (and committed, even on failure)"""
    now = datetime.now(timezone.utc)
    email_norm = email.strip().lower()

    # FOR UPDATE: two simultaneous wrong guesses can't both read the same counter.
    user = db.scalar(
        select(User).where(func.lower(User.email) == email_norm).with_for_update()
    )

    if user is None:
        verify_password(password, DUMMY_HASH)  # burn the same time as a real check
        _log_failure(db, email_norm, None, ip, "unknown_email")
        db.commit()
        raise AuthError("invalid_credentials")

    if user.locked_until is not None and user.locked_until > now:
        audit_service.record(
            db,
            action="auth.login_blocked",
            entity_type="user",
            entity_id=user.id,
            actor_type=ActorType.STAFF,
            actor_id=user.id,
            actor_identifier=user.email,
            details={"ip": ip, "locked_until": user.locked_until.isoformat()},
        )
        db.commit()
        raise AuthError("account_locked")

    password_ok = verify_password(password, user.password_hash)

    if not password_ok or not user.is_active:
        # Inactive accounts get the same answer as wrong passwords (no leak).
        if not user.is_active:
            _log_failure(db, user.email, user, ip, "inactive_account")
            db.commit()
            raise AuthError("invalid_credentials")

        user.failed_login_attempts += 1
        _log_failure(db, user.email, user, ip, "wrong_password")

        if user.failed_login_attempts >= settings.max_failed_login_attempts:
            user.locked_until = now + timedelta(minutes=settings.lockout_minutes)
            user.failed_login_attempts = 0
            audit_service.record(
                db,
                action="auth.account_locked",
                entity_type="user",
                entity_id=user.id,
                actor_type=ActorType.SYSTEM,
                details={"ip": ip, "locked_until": user.locked_until.isoformat()},
            )
            # Picked up later by the notification worker -> alert HR.
            outbox_service.enqueue(
                db,
                event_type="security.account_locked",
                aggregate_type="user",
                aggregate_id=user.id,
                payload={"email": user.email, "locked_until": user.locked_until.isoformat()},
                idempotency_key=f"account_locked:{user.id}:{user.locked_until.isoformat()}",
            )
            db.commit()
            raise AuthError("account_locked")

        db.commit()
        raise AuthError("invalid_credentials")

    # Success
    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login_at = now
    if password_needs_rehash(user.password_hash):
        user.password_hash = hash_password(password)
    audit_service.record(
        db,
        **audit_service.by(user),
        action="auth.login_succeeded",
        entity_type="user",
        entity_id=user.id,
        details={"ip": ip},
    )
    db.commit()
    return user
