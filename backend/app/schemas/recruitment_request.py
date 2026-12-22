from enum import Enum
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.models.recruitment_request import RecruitmentRequestStatus


class RecruitmentRequestCreate(BaseModel):
    """Data a manager must provide to create a recruitment request."""

    position_title: str = Field(min_length=2, max_length=150)
    reason: str = Field(min_length=1)
    number_of_positions: int = Field(ge=1)

    locations: list[str] = Field(default_factory=list)

    responsibilities: str = Field(min_length=100)

    must_have_skills: list[str] = Field(default_factory=list)
    learnable_skills: list[str] = Field(default_factory=list)


class RecruitmentRequestRead(BaseModel):
    """Data returned by the API to the frontend."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    position_title: str
    reason: str
    number_of_positions: int
    locations: list[str]
    responsibilities: str
    must_have_skills: list[str]
    learnable_skills: list[str]
    status: RecruitmentRequestStatus

    created_by_id: int
    reviewed_by_id: Optional[int]
    review_notes: Optional[str]

    submitted_at: Optional[datetime]
    reviewed_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

class RecruitmentRequestUpdate(BaseModel):
    """Fields a manager can edit while preparing a request."""

    position_title: Optional[str] = Field(default=None, min_length=2, max_length=150)
    reason: Optional[str] = Field(default=None, min_length=1)
    number_of_positions: Optional[int] = Field(default=None, ge=1)
    locations: Optional[list[str]] = None
    responsibilities: Optional[str] = Field(default=None, min_length=100)
    must_have_skills: Optional[list[str]] = None
    learnable_skills: Optional[list[str]] = None

class RecruitmentRequestDecision(str, Enum):
    APPROVED = "approved"
    DENIED = "denied"
    NEEDS_INFO = "needs_info"

class RecruitmentRequestReview(BaseModel):
    status: RecruitmentRequestDecision
    review_notes: Optional[str] = Field(default=None, max_length=2000)
