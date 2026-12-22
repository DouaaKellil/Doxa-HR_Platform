from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.dependencies import require_permission
from app.models.user import User
from app.schemas.user import DeactivateRequest, UserCreate, UserRead
from app.services import audit_service, user_service

router = APIRouter()


@router.post("", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def create_user(
    body: UserCreate,
    actor: User = Depends(require_permission("user:manage")),
    db: Session = Depends(get_db),
):
    try:
        user = user_service.create_user(
            db,
            full_name=body.full_name,
            email=body.email,
            password=body.password,
            roles=body.roles,
            department=body.department,
        )
        audit_service.record(
            db,
            **audit_service.by(actor),
            action="user.created",
            entity_type="user",
            entity_id=user.id,
            # Never log the password. Email and roles are enough to reconstruct what happened.
            after={"email": user.email, "roles": sorted(r.value for r in body.roles)},
        )
        db.commit()
    except (user_service.EmailAlreadyExists, IntegrityError):
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "A user with this email already exists")

    db.refresh(user)
    return UserRead.from_user(user)


@router.get("", response_model=list[UserRead])
def list_users(
    actor: User = Depends(require_permission("user:manage")),
    db: Session = Depends(get_db),
):
    users = db.scalars(
        select(User).options(selectinload(User.user_roles)).order_by(User.id)
    ).all()
    return [UserRead.from_user(u) for u in users]


@router.post("/{user_id}/deactivate", response_model=UserRead)
def deactivate_user(
    user_id: int,
    body: DeactivateRequest,
    actor: User = Depends(require_permission("user:manage")),
    db: Session = Depends(get_db),
):
    """Accounts are deactivated, never deleted: History must keep showing who did what."""
    if user_id == actor.id:
        raise HTTPException(status.HTTP_409_CONFLICT, "You cannot deactivate your own account")

    target = db.scalar(
        select(User).where(User.id == user_id).options(selectinload(User.user_roles))
    )
    if target is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    if not target.is_active:
        raise HTTPException(status.HTTP_409_CONFLICT, "User is already inactive")

    target.is_active = False
    target.token_version += 1  # kills every token they currently hold
    audit_service.record(
        db,
        **audit_service.by(actor),
        action="user.deactivated",
        entity_type="user",
        entity_id=target.id,
        reason=body.reason,
        before={"is_active": True},
        after={"is_active": False},
    )
    db.commit()
    return UserRead.from_user(target)
