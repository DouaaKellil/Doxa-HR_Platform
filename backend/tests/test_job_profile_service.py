
import pytest
from sqlalchemy import select

from app.models.audit_log import AuditLog
from app.models.job_profile import JobProfile, JobProfileStatus
from app.models.outbox_event import OutboxEvent
from app.models.recruitment_request import RecruitmentRequestStatus
from app.models.user import Role
from app.schemas.recruitment_request import (
    RecruitmentRequestCreate,
    RecruitmentRequestDecision,
    RecruitmentRequestReview,
)
from app.schemas.job_profile import (
    JobProfileCreate,
    JobProfileDecision,
    JobProfileReview,
    JobProfileUpdate,
)
from app.services import job_profile_service as service
from app.services import recruitment_request_service as request_service


def request_data():
    return RecruitmentRequestCreate(
        position_title="Backend Developer",
        reason="The engineering team needs additional backend capacity.",
        number_of_positions=2,
        locations=["Algiers"],
        responsibilities=(
            "Design, implement, test, document, and maintain backend "
            "services and APIs. Collaborate with the frontend team, "
            "review code, and improve application reliability."
        ),
        must_have_skills=["Python", "SQL"],
        learnable_skills=["Docker"],
    )


def profile_data(request_id):
    return JobProfileCreate(
        recruitment_request_id=request_id,
        title="Backend Developer",
        responsibilities="Build and maintain backend services and APIs.",
        qualifications="Knowledge of Python, SQL, and REST APIs.",
        location="Algiers",
        terms="Full-time",
        must_have_skills=["Python", "SQL"],
        learnable_skills=["Docker"],
    )


def create_approved_request(db, make_user, email="manager@doxa-test.com"):
    manager = make_user(email, roles=[Role.MANAGER])
    hr = make_user(
        f"hr-{email}",
        roles=[Role.HR],
    )

    request = request_service.create_request(
        db, manager, request_data()
    )
    request_service.submit_request(db, manager, request.id)

    approved = request_service.review_request(
        db,
        hr,
        request.id,
        RecruitmentRequestReview(
            status=RecruitmentRequestDecision.APPROVED,
            review_notes="Approved.",
        ),
    )

    assert approved.status == RecruitmentRequestStatus.APPROVED

    return manager, hr, approved


def test_complete_job_profile_lifecycle(make_user, db):
    manager, hr, request = create_approved_request(
        db, make_user
    )
    recruiter = make_user(
        "recruiter@doxa-test.com",
        roles=[Role.RECRUITER],
    )

    # 1. Recruiter creates a draft profile.
    profile = service.create_profile(
        db,
        recruiter,
        profile_data(request.id),
    )

    assert profile.status == JobProfileStatus.DRAFT
    assert profile.version_number == 1
    assert profile.created_by_id == recruiter.id

    # 2. Recruiter edits the draft.
    updated = service.update_profile(
        db,
        recruiter,
        profile.id,
        JobProfileUpdate(title="Senior Backend Developer"),
    )

    assert updated.title == "Senior Backend Developer"

    # 3. Recruiter submits the profile.
    submitted = service.submit_profile(
        db, recruiter, profile.id
    )

    assert submitted.status == JobProfileStatus.PENDING

    # 4. HR returns it with feedback.
    returned = service.review_profile(
        db,
        hr,
        profile.id,
        JobProfileReview(
            decision=JobProfileDecision.RETURN,
            review_notes="Please clarify the required experience.",
        ),
    )

    assert returned.status == JobProfileStatus.RETURNED
    assert returned.reviewed_by_id == hr.id
    assert returned.approved_at is None

    # 5. Recruiter creates a new version.
    revised = service.revise_profile(
        db,
        recruiter,
        profile.id,
        JobProfileUpdate(
            qualifications="Knowledge of Python, SQL, and REST APIs. "
            "At least two years of experience.",
        ),
    )

    assert revised.id != returned.id
    assert revised.version_number == 2
    assert revised.root_profile_id == returned.id
    assert revised.status == JobProfileStatus.DRAFT

    # The previous version must remain unchanged.
    db.refresh(returned)
    assert returned.status == JobProfileStatus.RETURNED
    assert returned.version_number == 1

    # 6. Submit and approve the new version.
    service.submit_profile(db, recruiter, revised.id)

    approved = service.review_profile(
        db,
        hr,
        revised.id,
        JobProfileReview(
            decision=JobProfileDecision.APPROVE,
            review_notes="Approved.",
        ),
    )

    assert approved.status == JobProfileStatus.APPROVED
    assert approved.approved_at is not None

    # 7. Verify approved profiles cannot be edited.
    with pytest.raises(service.InvalidJobProfileState):
        service.update_profile(
            db,
            recruiter,
            revised.id,
            JobProfileUpdate(title="Unauthorized change"),
        )

    # 8. Verify audit records.
    actions = set(
        db.scalars(
            select(AuditLog.action).where(
                AuditLog.entity_type == "job_profile"
            )
        )
    )

    assert {
        "recruitment.job_profile_created",
        "recruitment.job_profile_updated",
        "recruitment.job_profile_submitted",
        "recruitment.job_profile_reviewed",
        "recruitment.job_profile_revised",
    } <= actions

    # 9. Verify outbox events.
    events = list(
        db.scalars(
            select(OutboxEvent).where(
                OutboxEvent.aggregate_type == "job_profile"
            )
        )
    )

    assert len(events) == 4
    assert {
        event.event_type for event in events
    } == {
        "recruitment.job_profile_submitted",
        "recruitment.job_profile_reviewed",
    }

    db.commit()


def test_profile_requires_approved_request(make_user, db):
    manager = make_user(
        "manager-draft@doxa-test.com",
        roles=[Role.MANAGER],
    )
    recruiter = make_user(
        "recruiter-draft@doxa-test.com",
        roles=[Role.RECRUITER],
    )

    request = request_service.create_request(
        db, manager, request_data()
    )

    with pytest.raises(service.RecruitmentRequestNotApproved):
        service.create_profile(
            db,
            recruiter,
            profile_data(request.id),
        )

    db.rollback()


def test_recruiter_cannot_access_another_recruiters_profile(
    make_user, db
):
    manager, hr, request = create_approved_request(
        db, make_user, "manager-owner@doxa-test.com"
    )

    recruiter_one = make_user(
        "recruiter-one@doxa-test.com",
        roles=[Role.RECRUITER],
    )
    recruiter_two = make_user(
        "recruiter-two@doxa-test.com",
        roles=[Role.RECRUITER],
    )

    profile = service.create_profile(
        db,
        recruiter_one,
        profile_data(request.id),
    )

    with pytest.raises(service.JobProfileForbidden):
        service.get_profile(db, recruiter_two, profile.id)

    with pytest.raises(service.JobProfileForbidden):
        service.update_profile(
            db,
            recruiter_two,
            profile.id,
            JobProfileUpdate(title="Unauthorized"),
        )

    db.rollback()


def test_invalid_profile_transitions_are_rejected(make_user, db):
    manager, hr, request = create_approved_request(
        db, make_user, "manager-transitions@doxa-test.com"
    )
    recruiter = make_user(
        "recruiter-transitions@doxa-test.com",
        roles=[Role.RECRUITER],
    )

    profile = service.create_profile(
        db,
        recruiter,
        profile_data(request.id),
    )

    # HR cannot review a draft.
    with pytest.raises(service.InvalidJobProfileState):
        service.review_profile(
            db,
            hr,
            profile.id,
            JobProfileReview(
                decision=JobProfileDecision.APPROVE,
            ),
        )

    # Recruiter cannot submit the same profile twice.
    service.submit_profile(db, recruiter, profile.id)

    with pytest.raises(service.InvalidJobProfileState):
        service.submit_profile(db, recruiter, profile.id)

    # Returning a profile requires a comment.
    with pytest.raises(service.InvalidJobProfileState):
        service.review_profile(
            db,
            hr,
            profile.id,
            JobProfileReview(
                decision=JobProfileDecision.RETURN,
                review_notes="   ",
            ),
        )

    db.rollback()


def test_hr_can_read_all_profiles(make_user, db):
    manager, hr, request = create_approved_request(
        db, make_user, "manager-visibility@doxa-test.com"
    )

    recruiter_one = make_user(
        "recruiter-visible-one@doxa-test.com",
        roles=[Role.RECRUITER],
    )
    recruiter_two = make_user(
        "recruiter-visible-two@doxa-test.com",
        roles=[Role.RECRUITER],
    )

    first = service.create_profile(
        db, recruiter_one, profile_data(request.id)
    )

    # Create a second approved request for the second recruiter.
    manager_two, hr_two, request_two = create_approved_request(
        db, make_user, "manager-visibility-two@doxa-test.com"
    )

    second = service.create_profile(
        db, recruiter_two, profile_data(request_two.id)
    )

    assert {p.id for p in service.list_profiles(db, hr)} == {
        first.id,
        second.id,
    }

    assert [p.id for p in service.list_profiles(db, recruiter_one)] == [
        first.id
    ]

    db.rollback()
