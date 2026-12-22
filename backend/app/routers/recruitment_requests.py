
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.recruitment_request import (
    RecruitmentRequestCreate,
    RecruitmentRequestRead,
    RecruitmentRequestReview,
    RecruitmentRequestUpdate,
)
from app.services import recruitment_request_service as service

router = APIRouter()


def handle_service_error(db: Session, exc: Exception):
    db.rollback()

    if isinstance(exc, service.RequestNotFound):
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            "Recruitment request not found",
        ) from exc

    if isinstance(exc, service.RequestForbidden):
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "You do not have permission to perform this action",
        ) from exc

    if isinstance(exc, service.InvalidRequestState):
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            str(exc),
        ) from exc

    raise exc


@router.post(
    "",
    response_model=RecruitmentRequestRead,
    status_code=status.HTTP_201_CREATED,
)
def create_request(
    body: RecruitmentRequestCreate,
    actor: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        request = service.create_request(db, actor, body)
        db.commit()
        db.refresh(request)
        return request
    except (service.RequestForbidden, service.InvalidRequestState,
            service.RequestNotFound) as exc:
        handle_service_error(db, exc)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "The recruitment request violates a database constraint",
        ) from exc


@router.get("", response_model=list[RecruitmentRequestRead])
def list_requests(
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    actor: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return service.list_requests(
            db,
            actor,
            offset=offset,
            limit=limit,
        )
    except service.RequestForbidden as exc:
        handle_service_error(db, exc)


@router.get("/{request_id}", response_model=RecruitmentRequestRead)
def get_request(
    request_id: int,
    actor: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return service.get_request(db, actor, request_id)
    except (
        service.RequestNotFound,
        service.RequestForbidden,
    ) as exc:
        handle_service_error(db, exc)


@router.patch("/{request_id}", response_model=RecruitmentRequestRead)
def update_request(
    request_id: int,
    body: RecruitmentRequestUpdate,
    actor: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        request = service.update_request(db, actor, request_id, body)
        db.commit()
        db.refresh(request)
        return request
    except (
        service.RequestNotFound,
        service.RequestForbidden,
        service.InvalidRequestState,
    ) as exc:
        handle_service_error(db, exc)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "The recruitment request violates a database constraint",
        ) from exc


@router.post(
    "/{request_id}/submit",
    response_model=RecruitmentRequestRead,
)
def submit_request(
    request_id: int,
    actor: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        request = service.submit_request(db, actor, request_id)
        db.commit()
        db.refresh(request)
        return request
    except (
        service.RequestNotFound,
        service.RequestForbidden,
        service.InvalidRequestState,
    ) as exc:
        handle_service_error(db, exc)


@router.post(
    "/{request_id}/review",
    response_model=RecruitmentRequestRead,
)
def review_request(
    request_id: int,
    body: RecruitmentRequestReview,
    actor: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        request = service.review_request(db, actor, request_id, body)
        db.commit()
        db.refresh(request)
        return request
    except (
        service.RequestNotFound,
        service.RequestForbidden,
        service.InvalidRequestState,
    ) as exc:
        handle_service_error(db, exc)
