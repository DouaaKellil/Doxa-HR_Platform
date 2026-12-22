from typing import Iterable, Optional

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.user import Role, User, UserRole


class EmailAlreadyExists(Exception):
    pass


def create_user(
    db: Session,
    *,
    full_name: str,
    email: str,
    password: str,
    roles: Iterable[Role],
    department: Optional[str] = None,
) -> User:
    """Adds the user to the session (flushed, NOT committed): the caller adds the audit
    row and commits both together."""
    email_norm = email.strip().lower()
    if db.scalar(select(User.id).where(func.lower(User.email) == email_norm)):
        raise EmailAlreadyExists(email_norm)

    user = User(
        full_name=full_name.strip(),
        email=email_norm,
        password_hash=hash_password(password),
        department=department,
    )
    user.user_roles = [UserRole(role=r) for r in sorted(set(roles), key=lambda r: r.value)]
    db.add(user)
    db.flush()
    return user


def roles_of(user: User) -> set[Role]:
    return {ur.role for ur in user.user_roles}
