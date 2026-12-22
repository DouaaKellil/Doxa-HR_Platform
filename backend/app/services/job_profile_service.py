
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.permissions import has_permission
from app.models.job_profile import JobProfile, JobProfileStatus
from app.models.recruitment_request import (
    RecruitmentRequest,
    RecruitmentRequestStatus,
)
from app.models.user import User
from app.schemas.job_profile import (
    JobProfileCreate,
    JobProfileDecision,
    JobProfileReview,
    JobProfileUpdate,
)
from app.services import audit_service, outbox_service
from app.services.user_service import roles_of


class JobProfileNotFound(Exception):
    pass


class JobProfileForbidden(Exception):
    pass


class InvalidJobProfileState(Exception):
    pass


class RecruitmentRequestNotFound(Exception):
    pass


class RecruitmentRequestNotApproved(Exception):
    pass


def _require_permission(user: User, permission: str) -> None:
    if not has_permission(roles_of(user), permission):
        raise JobProfileForbidden()


def _get_profile(
    db: Session,
    profile_id: int,
    *,
    lock: bool = False,
) -> JobProfile:
    stmt = select(JobProfile).where(JobProfile.id == profile_id)

    if lock:
        stmt = stmt.with_for_update()

    profile = db.scalar(stmt)

    if profile is None:
        raise JobProfileNotFound()

    return profile


def _get_request(
    db: Session,
    request_id: int,
    *,
    lock: bool = False,
) -> RecruitmentRequest:
    stmt = select(RecruitmentRequest).where(
        RecruitmentRequest.id == request_id
    )

    if lock:
        stmt = stmt.with_for_update()

    request = db.scalar(stmt)

    if request is None:
        raise RecruitmentRequestNotFound()

    return request


def _require_owner(profile: JobProfile, user: User) -> None:
    if profile.created_by_id != user.id:
        raise JobProfileForbidden()


def _snapshot(profile: JobProfile) -> dict:
    return {
        "id": profile.id,
        "recruitment_request_id": profile.recruitment_request_id,
        "root_profile_id": profile.root_profile_id,
        "version_number": profile.version_number,
        "title": profile.title,
        "responsibilities": profile.responsibilities,
        "qualifications": profile.qualifications,
        "location": profile.location,
        "terms": profile.terms,
        "must_have_skills": profile.must_have_skills,
        "learnable_skills": profile.learnable_skills,
        "status": profile.status.value,
        "created_by_id": profile.created_by_id,
        "reviewed_by_id": profile.reviewed_by_id,
        "review_notes": profile.review_notes,
    }


def _can_read_all(user: User) -> bool:
    return has_permission(roles_of(user), "profile:approve")


def create_profile(
    db: Session,
    user: User,
    data: JobProfileCreate,
) -> JobProfile:
    _require_permission(user, "profile:write")

    request = _get_request(
        db,
        data.recruitment_request_id,
        lock=True,
    )

    if request.status != RecruitmentRequestStatus.APPROVED:
        raise RecruitmentRequestNotApproved(
            "A job profile can only be created from an approved request."
        )

    existing_profile = db.scalar(
        select(JobProfile.id)
        .where(
            JobProfile.recruitment_request_id == request.id
        )
        .limit(1)
    )

    if existing_profile is not None:
        raise InvalidJobProfileState(
            "A profile already exists for this recruitment request."
        )

    profile = JobProfile(
        **data.model_dump(exclude={"recruitment_request_id"}),
        recruitment_request_id=request.id,
        created_by_id=user.id,
        version_number=1,
        root_profile_id=None,
        status=JobProfileStatus.DRAFT,
    )

    db.add(profile)
    db.flush()

    audit_service.record(
        db,
        **audit_service.by(user),
        action="recruitment.job_profile_created",
        entity_type="job_profile",
        entity_id=profile.id,
        after=_snapshot(profile),
    )

    return profile


def update_profile(
    db: Session,
    user: User,
    profile_id: int,
    data: JobProfileUpdate,
) -> JobProfile:
    _require_permission(user, "profile:write")

    profile = _get_profile(db, profile_id, lock=True)
    _require_owner(profile, user)

    if profile.status != JobProfileStatus.DRAFT:
        raise InvalidJobProfileState(
            "Only draft profiles can be edited."
        )

    changes = data.model_dump(exclude_unset=True)

    if not changes:
        raise InvalidJobProfileState("No changes provided.")

    if any(value is None for value in changes.values()):
        raise InvalidJobProfileState(
            "Fields cannot be explicitly set to null."
        )

    before = _snapshot(profile)

    for field, value in changes.items():
        setattr(profile, field, value)

    db.flush()

    audit_service.record(
        db,
        **audit_service.by(user),
        action="recruitment.job_profile_updated",
        entity_type="job_profile",
        entity_id=profile.id,
        before=before,
        after=_snapshot(profile),
    )

    return profile


def submit_profile(
    db: Session,
    user: User,
    profile_id: int,
) -> JobProfile:
    _require_permission(user, "profile:write")

    profile = _get_profile(db, profile_id, lock=True)
    _require_owner(profile, user)

    if profile.status != JobProfileStatus.DRAFT:
        raise InvalidJobProfileState(
            "Only draft profiles can be submitted."
        )

    before = _snapshot(profile)

    profile.status = JobProfileStatus.PENDING

    db.flush()

    audit_service.record(
        db,
        **audit_service.by(user),
        action="recruitment.job_profile_submitted",
        entity_type="job_profile",
        entity_id=profile.id,
        before=before,
        after=_snapshot(profile),
    )

    outbox_service.enqueue(
        db,
        event_type="recruitment.job_profile_submitted",
        aggregate_type="job_profile",
        aggregate_id=profile.id,
        payload={
            "profile_id": profile.id,
            "recruitment_request_id": profile.recruitment_request_id,
            "created_by_id": profile.created_by_id,
        },
        idempotency_key=(
            f"job_profile_submitted:{profile.id}"
        ),
    )

    return profile


def review_profile(
    db: Session,
    user: User,
    profile_id: int,
    data: JobProfileReview,
) -> JobProfile:
    _require_permission(user, "profile:approve")

    profile = _get_profile(db, profile_id, lock=True)

    if profile.status != JobProfileStatus.PENDING:
        raise InvalidJobProfileState(
            "Only pending profiles can be reviewed."
        )

    if (
        data.decision == JobProfileDecision.RETURN
        and not (data.review_notes and data.review_notes.strip())
    ):
        raise InvalidJobProfileState(
            "HR must provide a comment when returning a profile."
        )

    before = _snapshot(profile)

    now = datetime.now(timezone.utc)

    profile.status = (
        JobProfileStatus.APPROVED
        if data.decision == JobProfileDecision.APPROVE
        else JobProfileStatus.RETURNED
    )

    profile.reviewed_by_id = user.id
    profile.review_notes = (
        data.review_notes.strip()
        if data.review_notes
        else None
    )
    profile.approved_at = (
        now
        if data.decision == JobProfileDecision.APPROVE
        else None
    )

    db.flush()

    audit_service.record(
        db,
        **audit_service.by(user),
        action="recruitment.job_profile_reviewed",
        entity_type="job_profile",
        entity_id=profile.id,
        before=before,
        after=_snapshot(profile),
    )

    outbox_service.enqueue(
        db,
        event_type="recruitment.job_profile_reviewed",
        aggregate_type="job_profile",
        aggregate_id=profile.id,
        payload={
            "profile_id": profile.id,
            "decision": profile.status.value,
            "reviewed_by_id": user.id,
            "created_by_id": profile.created_by_id,
        },
        idempotency_key=(
            f"job_profile_reviewed:{profile.id}:{now.isoformat()}"
        ),
    )

    return profile


def revise_profile(
    db: Session,
    user: User,
    profile_id: int,
    data: JobProfileUpdate,
) -> JobProfile:
    _require_permission(user, "profile:write")

    # Get the request ID before locking, then lock the request first.
    original = _get_profile(db, profile_id)
    _require_owner(original, user)

    request = _get_request(
        db,
        original.recruitment_request_id,
        lock=True,
    )

    # Reload the profile under lock after locking its request.
    original = _get_profile(db, profile_id, lock=True)

    if original.status != JobProfileStatus.RETURNED:
        raise InvalidJobProfileState(
            "Only returned profiles can be revised."
        )

    # Only the latest version can be revised.
    latest = db.scalar(
        select(JobProfile)
        .where(
            JobProfile.recruitment_request_id == request.id
        )
        .order_by(JobProfile.version_number.desc())
        .limit(1)
    )

    if latest is None or latest.id != original.id:
        raise InvalidJobProfileState(
            "Only the latest profile version can be revised."
        )

    changes = data.model_dump(exclude_unset=True)

    if not changes:
        raise InvalidJobProfileState(
            "Provide at least one change for the new version."
        )

    if any(value is None for value in changes.values()):
        raise InvalidJobProfileState(
            "Fields cannot be explicitly set to null."
        )

    new_values = {
        "title": original.title,
        "responsibilities": original.responsibilities,
        "qualifications": original.qualifications,
        "location": original.location,
        "terms": original.terms,
        "must_have_skills": original.must_have_skills,
        "learnable_skills": original.learnable_skills,
    }

    new_values.update(changes)

    root_id = original.root_profile_id or original.id

    current_max_version = db.scalar(
        select(func.max(JobProfile.version_number))
        .where(
            JobProfile.recruitment_request_id == request.id
        )
    )

    new_profile = JobProfile(
        **new_values,
        recruitment_request_id=request.id,
        root_profile_id=root_id,
        version_number=(current_max_version or 0) + 1,
        created_by_id=user.id,
        status=JobProfileStatus.DRAFT,
    )

    db.add(new_profile)
    db.flush()

    audit_service.record(
        db,
        **audit_service.by(user),
        action="recruitment.job_profile_revised",
        entity_type="job_profile",
        entity_id=new_profile.id,
        before=_snapshot(original),
        after=_snapshot(new_profile),
    )

    return new_profile


def get_profile(
    db: Session,
    user: User,
    profile_id: int,
) -> JobProfile:
    profile = _get_profile(db, profile_id)

    if _can_read_all(user):
        return profile

    _require_permission(user, "profile:write")
    _require_owner(profile, user)

    return profile


def list_profiles(
    db: Session,
    user: User,
    *,
    offset: int = 0,
    limit: int = 50,
) -> list[JobProfile]:
    if offset < 0 or not 1 <= limit <= 100:
        raise ValueError("Invalid pagination parameters.")

    stmt = select(JobProfile)

    if not _can_read_all(user):
        _require_permission(user, "profile:write")
        stmt = stmt.where(JobProfile.created_by_id == user.id)

    stmt = (
        stmt
        .order_by(
            JobProfile.created_at.desc(),
            JobProfile.id.desc(),
        )
        .offset(offset)
        .limit(limit)
    )

    return list(db.scalars(stmt).all())
