
from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.models.job_profile import JobProfileStatus


class JobProfileCreate(BaseModel):
    recruitment_request_id: int = Field(gt=0)
    title: str = Field(min_length=2, max_length=150)
    responsibilities: str = Field(min_length=1)
    qualifications: str = Field(min_length=1)
    location: str = Field(min_length=1, max_length=255)
    terms: str = Field(min_length=1)
    must_have_skills: list[str] = Field(default_factory=list)
    learnable_skills: list[str] = Field(default_factory=list)


class JobProfileUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=150)
    responsibilities: Optional[str] = Field(default=None, min_length=1)
    qualifications: Optional[str] = Field(default=None, min_length=1)
    location: Optional[str] = Field(default=None, min_length=1, max_length=255)
    terms: Optional[str] = Field(default=None, min_length=1)
    must_have_skills: Optional[list[str]] = None
    learnable_skills: Optional[list[str]] = None


class JobProfileRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    recruitment_request_id: int
    root_profile_id: Optional[int]
    version_number: int
    title: str
    responsibilities: str
    qualifications: str
    location: str
    terms: str
    must_have_skills: list[str]
    learnable_skills: list[str]
    status: JobProfileStatus
    created_by_id: int
    reviewed_by_id: Optional[int]
    review_notes: Optional[str]
    approved_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime


class JobProfileDecision(str, Enum):
    APPROVE = "approve"
    RETURN = "return"


class JobProfileReview(BaseModel):
    decision: JobProfileDecision
    review_notes: Optional[str] = Field(default=None, max_length=2000)
