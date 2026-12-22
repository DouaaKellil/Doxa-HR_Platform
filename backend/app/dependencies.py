from datetime import datetime, timezone

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.permissions import has_permission
from app.core.security import decode_access_token
from app.database import get_db
from app.models.audit_log import ActorType
from app.models.user import User
from app.services import audit_service
from app.services.user_service import roles_of

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


def _unauthorized(detail: str) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Who are you? Valid signature + not expired + account still active +
    token_version still current (bumped on deactivation and 'log out everywhere')."""
    try:
        payload = decode_access_token(token)
        user_id = int(payload["sub"])
        token_version = int(payload["tv"])
    except jwt.ExpiredSignatureError:
        raise _unauthorized("Session expired")
    except (jwt.PyJWTError, KeyError, ValueError, TypeError):
        raise _unauthorized("Invalid token")

    user = db.scalar(
        select(User).where(User.id == user_id).options(selectinload(User.user_roles))
    )
    if user is None or not user.is_active or user.token_version != token_version:
        raise _unauthorized("Invalid token")
    return user


def require_permission(permission: str):
    """What may you do? Use as: user = Depends(require_permission("user:manage"))"""

    def checker(
        request: Request,
        user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ) -> User:
        if not has_permission(roles_of(user), permission):
            audit_service.record(
                db,
                **audit_service.by(user),
                action="auth.permission_denied",
                entity_type="endpoint",
                details={
                    "permission": permission,
                    "method": request.method,
                    "path": request.url.path,
                },
            )
            db.commit()
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Not allowed for your role")
        return user

    return checker
