"""One-off local-demo helper: create five fake role accounts.

Mounted read-only into the backend container and executed on backend startup
only when SEED_TEST_USERS=true (see docker-compose.yml). Never runs in normal
production use, and never modifies existing accounts.

Requires DATABASE_URL, SECRET_KEY and TEST_USER_PASSWORD (12+ chars) in env.
"""

import os
import sys

from sqlalchemy import func, select

from app.database import SessionLocal
from app.models.audit_log import ActorType
from app.models.user import Role, User
from app.services import audit_service, user_service

ACCOUNTS = (
    ("Fake Manager", "manager.test@example.com", Role.MANAGER, "Management"),
    ("Fake HR", "hr.test@example.com", Role.HR, "HR"),
    ("Fake Recruiter", "recruiter.test@example.com", Role.RECRUITER, "Recruitment"),
    ("Fake Internal Evaluator", "internal.test@example.com", Role.INTERNAL_EVALUATOR, "Evaluation"),
    ("Fake Assessor", "assessor.test@example.com", Role.ASSESSOR, "Assessment"),
)


def main() -> int:
    password = os.environ.get("TEST_USER_PASSWORD", "").strip()
    if len(password) < 12:
        print("Set TEST_USER_PASSWORD (at least 12 characters) in root .env before seeding test users.")
        return 1

    db = SessionLocal()
    try:
        for full_name, email, role, department in ACCOUNTS:
            email_norm = email.strip().lower()
            user = db.scalar(select(User).where(func.lower(User.email) == email_norm))
            if user is not None:
                roles = {ur.role for ur in user.user_roles}
                if role in roles:
                    print(f"Already exists: {email_norm} ({role.value})")
                else:
                    print(f"Email already exists with different roles, skipped: {email_norm}")
                continue

            created = user_service.create_user(
                db,
                full_name=full_name,
                email=email_norm,
                password=password,
                roles=[role],
                department=department,
            )
            audit_service.record(
                db,
                action="user.test_seed_created",
                entity_type="user",
                entity_id=created.id,
                actor_type=ActorType.SYSTEM,
                after={"email": created.email, "roles": [role.value]},
            )
            db.commit()
            print(f"Created test user: {created.email} ({role.value}, id {created.id})")
        return 0
    finally:
        db.close()


if __name__ == "__main__":
    sys.exit(main())
