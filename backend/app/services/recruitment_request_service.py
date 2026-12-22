from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.permissions import has_permission
from app.models.recruitment_request import (
    RecruitmentRequest,
    RecruitmentRequestStatus,
)
from app.models.user import User
from app.schemas.recruitment_request import (
    RecruitmentRequestCreate,
    RecruitmentRequestDecision,
    RecruitmentRequestReview,
    RecruitmentRequestUpdate,
)
from app.services import audit_service, outbox_service
from app.services.user_service import roles_of


class RequestNotFound(Exception):
    pass


class RequestForbidden(Exception):
    pass


class InvalidRequestState(Exception):
    pass


def _require_permission(user: User, permission: str) -> None:
    if not has_permission(roles_of(user), permission):
        raise RequestForbidden()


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
        raise RequestNotFound()

    return request


def _require_owner(request: RecruitmentRequest, user: User) -> None:
    if request.created_by_id != user.id:
        raise RequestForbidden()


def _snapshot(request: RecruitmentRequest) -> dict:
    return {
        "position_title": request.position_title,
        "reason": request.reason,
        "number_of_positions": request.number_of_positions,
        "locations": request.locations,
        "responsibilities": request.responsibilities,
        "must_have_skills": request.must_have_skills,
        "learnable_skills": request.learnable_skills,
        "status": request.status.value,
    }


def create_request(
    db: Session,
    user: User,
    data: RecruitmentRequestCreate,
) -> RecruitmentRequest:
    _require_permission(user, "request:create")

    request = RecruitmentRequest(
        **data.model_dump(),
        created_by_id=user.id,
        status=RecruitmentRequestStatus.DRAFT,
    )

    db.add(request)
    db.flush()

    audit_service.record(
        db,
        **audit_service.by(user),
        action="recruitment.request_created",
        entity_type="recruitment_request",
        entity_id=request.id,
        after=_snapshot(request),
    )

    return request


def update_request(
    db: Session,
    user: User,
    request_id: int,
    data: RecruitmentRequestUpdate,
) -> RecruitmentRequest:
    _require_permission(user, "request:edit_own")

    request = _get_request(db, request_id, lock=True)
    _require_owner(request, user)

    if request.status not in {
        RecruitmentRequestStatus.DRAFT,
        RecruitmentRequestStatus.NEEDS_INFO,
    }:
        raise InvalidRequestState(
            "Only draft or requests needing information can be edited."
        )

    changes = data.model_dump(exclude_unset=True)

    if not changes:
        raise InvalidRequestState("No changes provided.")

    if any(value is None for value in changes.values()):
        raise InvalidRequestState("Fields cannot be explicitly set to null.")

    before = _snapshot(request)

    for field, value in changes.items():
        setattr(request, field, value)

    db.flush()

    audit_service.record(
        db,
        **audit_service.by(user),
        action="recruitment.request_updated",
        entity_type="recruitment_request",
        entity_id=request.id,
        before=before,
        after=_snapshot(request),
    )

    return request


def submit_request(
    db: Session,
    user: User,
    request_id: int,
) -> RecruitmentRequest:
    _require_permission(user, "request:submit")

    request = _get_request(db, request_id, lock=True)
    _require_owner(request, user)

    if request.status not in {
        RecruitmentRequestStatus.DRAFT,
        RecruitmentRequestStatus.NEEDS_INFO,
    }:
        raise InvalidRequestState("This request cannot be submitted.")

    before = _snapshot(request)

    request.status = RecruitmentRequestStatus.SUBMITTED
    request.submitted_at = datetime.now(timezone.utc)

    # Clear the previous HR review when resubmitting.
    request.reviewed_by_id = None
    request.reviewed_at = None
    request.review_notes = None

    db.flush()

    audit_service.record(
        db,
        **audit_service.by(user),
        action="recruitment.request_submitted",
        entity_type="recruitment_request",
        entity_id=request.id,
        before=before,
        after=_snapshot(request),
    )

    outbox_service.enqueue(
        db,
        event_type="recruitment.request_submitted",
        aggregate_type="recruitment_request",
        aggregate_id=request.id,
        payload={
            "request_id": request.id,
            "position_title": request.position_title,
            "created_by_id": user.id,
        },
        idempotency_key=(
            f"request_submitted:{request.id}:"
            f"{request.submitted_at.isoformat()}"
        ),
    )

    return request


def review_request(
    db: Session,
    user: User,
    request_id: int,
    data: RecruitmentRequestReview,
) -> RecruitmentRequest:
    _require_permission(user, "request:decide")

    request = _get_request(db, request_id, lock=True)

    if request.status != RecruitmentRequestStatus.SUBMITTED:
        raise InvalidRequestState("Only submitted requests can be reviewed.")

    if (
        data.status in {
            RecruitmentRequestDecision.DENIED,
            RecruitmentRequestDecision.NEEDS_INFO,
        }
        and not (data.review_notes and data.review_notes.strip())
    ):
        raise InvalidRequestState(
            "HR must provide a comment when denying or requesting information."
        )

    before = _snapshot(request)

    request.status = RecruitmentRequestStatus(data.status.value)
    request.reviewed_by_id = user.id
    request.reviewed_at = datetime.now(timezone.utc)
    request.review_notes = (
        data.review_notes.strip() if data.review_notes else None
    )

    db.flush()

    audit_service.record(
        db,
        **audit_service.by(user),
        action="recruitment.request_reviewed",
        entity_type="recruitment_request",
        entity_id=request.id,
        before=before,
        after={
            **_snapshot(request),
            "review_notes": request.review_notes,
            "reviewed_by_id": user.id,
        },
    )

    outbox_service.enqueue(
        db,
        event_type="recruitment.request_reviewed",
        aggregate_type="recruitment_request",
        aggregate_id=request.id,
        payload={
            "request_id": request.id,
            "decision": request.status.value,
            "reviewed_by_id": user.id,
            "created_by_id": request.created_by_id,
        },
        idempotency_key=(
            f"request_reviewed:{request.id}:"
            f"{request.reviewed_at.isoformat()}"
        ),
    )

    return request


def get_request(
    db: Session,
    user: User,
    request_id: int,
) -> RecruitmentRequest:
    request = _get_request(db, request_id)

    if has_permission(roles_of(user), "request:read_all"):
        return request

    _require_permission(user, "request:read_own")
    _require_owner(request, user)

    return request


def list_requests(
    db: Session,
    user: User,
    *,
    offset: int = 0,
    limit: int = 50,
) -> list[RecruitmentRequest]:
    if offset < 0 or not 1 <= limit <= 100:
        raise ValueError("Invalid pagination parameters.")

    roles = roles_of(user)

    stmt = select(RecruitmentRequest)

    if has_permission(roles, "request:read_all"):
        pass
    else:
        if not has_permission(roles, "request:read_own"):
            raise RequestForbidden()

        stmt = stmt.where(
            RecruitmentRequest.created_by_id == user.id
        )

    stmt = (
        stmt
        .order_by(RecruitmentRequest.created_at.desc())
        .offset(offset)
        .limit(limit)
    )

    return list(db.scalars(stmt).all())
