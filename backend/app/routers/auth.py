from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import create_access_token
from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.auth import TokenResponse
from app.schemas.user import UserRead
from app.services import audit_service, auth_service

router = APIRouter()


@router.post("/login", response_model=TokenResponse)
def login(
    request: Request,
    form: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    ip = request.client.host if request.client else None
    try:
        user = auth_service.authenticate(
            db, email=form.username, password=form.password, ip=ip
        )
    except auth_service.AuthError as exc:
        if exc.code == "account_locked":
            raise HTTPException(status.HTTP_423_LOCKED, "Account locked. Try again later.")
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Wrong credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return TokenResponse(
        access_token=create_access_token(user.id, user.token_version),
        expires_in=settings.access_token_expire_minutes * 60,
    )


@router.get("/me", response_model=UserRead)
def me(user: User = Depends(get_current_user)):
    return UserRead.from_user(user)


@router.post("/logout-all", status_code=status.HTTP_204_NO_CONTENT)
def logout_everywhere(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Invalidates every token issued so far (all devices) by bumping token_version."""
    user.token_version += 1
    audit_service.record(
        db,
        **audit_service.by(user),
        action="auth.sessions_revoked",
        entity_type="user",
        entity_id=user.id,
    )
    db.commit()
