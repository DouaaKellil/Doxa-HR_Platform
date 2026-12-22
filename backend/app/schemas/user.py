from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field

from app.models.user import Role, User


class UserCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)
    department: Optional[str] = Field(default=None, max_length=120)
    roles: list[Role] = Field(min_length=1)


class DeactivateRequest(BaseModel):
    reason: str = Field(min_length=3, max_length=500)


class UserRead(BaseModel):
    id: int
    full_name: str
    email: str
    department: Optional[str]
    is_active: bool
    roles: list[Role]
    created_at: datetime

    @classmethod
    def from_user(cls, user: User) -> "UserRead":
        return cls(
            id=user.id,
            full_name=user.full_name,
            email=user.email,
            department=user.department,
            is_active=user.is_active,
            roles=sorted((ur.role for ur in user.user_roles), key=lambda r: r.value),
            created_at=user.created_at,
        )
