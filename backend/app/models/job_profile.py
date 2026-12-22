
import enum
from datetime import datetime
from typing import Optional

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class JobProfileStatus(str, enum.Enum):
    DRAFT = "draft"
    PENDING = "pending"
    APPROVED = "approved"
    RETURNED = "returned"


job_profile_status_enum = Enum(
    JobProfileStatus,
    name="job_profile_status",
    values_callable=lambda obj: [e.value for e in obj],
)


class JobProfile(Base):
    __tablename__ = "job_profiles"

    id: Mapped[int] = mapped_column(
        BigInteger,
        primary_key=True,
        autoincrement=True,
    )

    recruitment_request_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("recruitment_requests.id", ondelete="RESTRICT"),
        nullable=False,
    )

    root_profile_id: Mapped[Optional[int]] = mapped_column(
        BigInteger,
        ForeignKey("job_profiles.id", ondelete="RESTRICT"),
        nullable=True,
    )

    version_number: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=1,
        server_default=text("1"),
    )

    title: Mapped[str] = mapped_column(String(150), nullable=False)
    responsibilities: Mapped[str] = mapped_column(Text, nullable=False)
    qualifications: Mapped[str] = mapped_column(Text, nullable=False)
    location: Mapped[str] = mapped_column(String(255), nullable=False)
    terms: Mapped[str] = mapped_column(Text, nullable=False)

    must_have_skills: Mapped[list] = mapped_column(
        JSONB,
        nullable=False,
        default=list,
        server_default=text("'[]'::jsonb"),
    )

    learnable_skills: Mapped[list] = mapped_column(
        JSONB,
        nullable=False,
        default=list,
        server_default=text("'[]'::jsonb"),
    )

    status: Mapped[JobProfileStatus] = mapped_column(
        job_profile_status_enum,
        nullable=False,
        default=JobProfileStatus.DRAFT,
        server_default=text("'draft'"),
    )

    created_by_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )

    reviewed_by_id: Mapped[Optional[int]] = mapped_column(
        BigInteger,
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=True,
    )

    review_notes: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )

    approved_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    recruitment_request = relationship(
        "RecruitmentRequest",
        back_populates="job_profiles",
    )

    root_profile = relationship(
        "JobProfile",
        remote_side="JobProfile.id",
        foreign_keys=[root_profile_id],
    )

    __table_args__ = (
        UniqueConstraint(
            "recruitment_request_id",
            "version_number",
            name="uq_job_profile_request_version",
        ),
        CheckConstraint(
            "version_number >= 1",
            name="ck_job_profile_version_positive",
        ),
    )
