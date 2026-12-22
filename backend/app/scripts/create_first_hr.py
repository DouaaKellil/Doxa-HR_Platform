"""One-time bootstrap: creates the first HR account (the spec has no Admin role).

    python -m app.scripts.create_first_hr

Refuses to run if an HR user already exists; after that, HR creates everyone else
through POST /api/users."""
import getpass
import sys

from sqlalchemy import select

from app.database import SessionLocal
from app.models.audit_log import ActorType
from app.models.user import Role, UserRole
from app.services import audit_service, user_service


def main() -> int:
    db = SessionLocal()
    try:
        if db.scalar(select(UserRole.user_id).where(UserRole.role == Role.HR).limit(1)):
            print("An HR user already exists. Nothing to do.")
            return 1

        full_name = input("Full name: ").strip()
        email = input("Email: ").strip()
        password = getpass.getpass("Password (min 12 characters): ")
        if getpass.getpass("Repeat password: ") != password:
            print("Passwords do not match.")
            return 1
        if len(full_name) < 2 or "@" not in email or len(password) < 12:
            print("Invalid input (name, email or password too short).")
            return 1

        user = user_service.create_user(
            db, full_name=full_name, email=email, password=password,
            roles=[Role.HR], department="HR",
        )
        audit_service.record(
            db,
            action="user.bootstrap_created",
            entity_type="user",
            entity_id=user.id,
            actor_type=ActorType.SYSTEM,
            after={"email": user.email, "roles": ["hr"]},
        )
        db.commit()
        print(f"Created HR user {user.email} (id {user.id}).")
        return 0
    finally:
        db.close()


if __name__ == "__main__":
    sys.exit(main())
