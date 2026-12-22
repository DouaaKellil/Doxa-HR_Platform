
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
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class RecruitmentRequestStatus(str, enum.Enum):
    DRAFT = "draft"
    SUBMITTED = "submitted"
    NEEDS_INFO = "needs_info"
    APPROVED = "approved"
    DENIED = "denied"

request_status_enum = Enum(
    RecruitmentRequestStatus,
    name="recruitment_request_status",
    values_callable=lambda obj: [e.value for e in obj],
)


class RecruitmentRequest(Base):
    __tablename__ = "recruitment_requests"

    id: Mapped[int] = mapped_column(
        BigInteger,
        primary_key=True,
        autoincrement=True,
    )

    position_title: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    reason: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    number_of_positions: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    locations: Mapped[list] = mapped_column(
        JSONB,
        nullable=False,
        default=list,
        server_default=text("'[]'::jsonb"),
    )

    responsibilities: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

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

    status: Mapped[RecruitmentRequestStatus] = mapped_column(
        request_status_enum,
        nullable=False,
        default=RecruitmentRequestStatus.DRAFT,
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

    submitted_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    reviewed_at: Mapped[Optional[datetime]] = mapped_column(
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

    created_by = relationship(
        "User",
        foreign_keys=[created_by_id],
        back_populates="created_recruitment_requests",
    )

    reviewed_by = relationship(
        "User",
        foreign_keys=[reviewed_by_id],
        back_populates="reviewed_recruitment_requests",

    )
    job_profiles = relationship(
    "JobProfile",
    back_populates="recruitment_request",
    )

    __table_args__ = (
        CheckConstraint(
            "number_of_positions >= 1",
            name="ck_recruitment_request_positions_positive",
        ),
        CheckConstraint(
            "length(trim(responsibilities)) >= 100",
            name="ck_recruitment_request_responsibilities_min_length",
        ),
    )
