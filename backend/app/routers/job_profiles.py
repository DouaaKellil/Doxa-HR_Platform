
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.job_profile import (
    JobProfileCreate,
    JobProfileRead,
    JobProfileReview,
    JobProfileUpdate,
)
from app.services import job_profile_service as service

router = APIRouter()


def handle_service_error(db: Session, exc: Exception):
    db.rollback()

    if isinstance(
        exc,
        (service.JobProfileNotFound, service.RecruitmentRequestNotFound),
    ):
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            "Job profile or recruitment request not found",
        ) from exc

    if isinstance(exc, service.JobProfileForbidden):
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "You do not have permission to perform this action",
        ) from exc

    if isinstance(
        exc,
        (
            service.InvalidJobProfileState,
            service.RecruitmentRequestNotApproved,
        ),
    ):
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            str(exc),
        ) from exc

    raise exc


def handle_integrity_error(db: Session, exc: IntegrityError):
    db.rollback()
    raise HTTPException(
        status.HTTP_422_UNPROCESSABLE_ENTITY,
        "The job profile violates a database constraint",
    ) from exc


@router.post(
    "",
    response_model=JobProfileRead,
    status_code=status.HTTP_201_CREATED,
)
def create_profile(
    body: JobProfileCreate,
    actor: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        profile = service.create_profile(db, actor, body)
        db.commit()
        db.refresh(profile)
        return profile
    except (
        service.JobProfileForbidden,
        service.JobProfileNotFound,
        service.RecruitmentRequestNotFound,
        service.RecruitmentRequestNotApproved,
        service.InvalidJobProfileState,
    ) as exc:
        handle_service_error(db, exc)
    except IntegrityError as exc:
        handle_integrity_error(db, exc)


@router.get("", response_model=list[JobProfileRead])
def list_profiles(
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    actor: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return service.list_profiles(
            db,
            actor,
            offset=offset,
            limit=limit,
        )
    except service.JobProfileForbidden as exc:
        handle_service_error(db, exc)


@router.get("/{profile_id}", response_model=JobProfileRead)
def get_profile(
    profile_id: int,
    actor: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return service.get_profile(db, actor, profile_id)
    except (
        service.JobProfileNotFound,
        service.JobProfileForbidden,
    ) as exc:
        handle_service_error(db, exc)


@router.patch(
    "/{profile_id}",
    response_model=JobProfileRead,
)
def update_profile(
    profile_id: int,
    body: JobProfileUpdate,
    actor: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        profile = service.update_profile(
            db,
            actor,
            profile_id,
            body,
        )
        db.commit()
        db.refresh(profile)
        return profile
    except (
        service.JobProfileNotFound,
        service.JobProfileForbidden,
        service.InvalidJobProfileState,
    ) as exc:
        handle_service_error(db, exc)
    except IntegrityError as exc:
        handle_integrity_error(db, exc)


@router.post(
    "/{profile_id}/submit",
    response_model=JobProfileRead,
)
def submit_profile(
    profile_id: int,
    actor: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        profile = service.submit_profile(db, actor, profile_id)
        db.commit()
        db.refresh(profile)
        return profile
    except (
        service.JobProfileNotFound,
        service.JobProfileForbidden,
        service.InvalidJobProfileState,
    ) as exc:
        handle_service_error(db, exc)
    except IntegrityError as exc:
        handle_integrity_error(db, exc)


@router.post(
    "/{profile_id}/review",
    response_model=JobProfileRead,
)
def review_profile(
    profile_id: int,
    body: JobProfileReview,
    actor: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        profile = service.review_profile(
            db,
            actor,
            profile_id,
            body,
        )
        db.commit()
        db.refresh(profile)
        return profile
    except (
        service.JobProfileNotFound,
        service.JobProfileForbidden,
        service.InvalidJobProfileState,
    ) as exc:
        handle_service_error(db, exc)
    except IntegrityError as exc:
        handle_integrity_error(db, exc)


@router.post(
    "/{profile_id}/revise",
    response_model=JobProfileRead,
    status_code=status.HTTP_201_CREATED,
)
def revise_profile(
    profile_id: int,
    body: JobProfileUpdate,
    actor: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        profile = service.revise_profile(
            db,
            actor,
            profile_id,
            body,
        )
        db.commit()
        db.refresh(profile)
        return profile
    except (
        service.JobProfileNotFound,
        service.JobProfileForbidden,
        service.InvalidJobProfileState,
        service.RecruitmentRequestNotFound,
    ) as exc:
        handle_service_error(db, exc)
    except IntegrityError as exc:
        handle_integrity_error(db, exc)
