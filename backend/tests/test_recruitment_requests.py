
import pytest
from sqlalchemy import select

from app.models.audit_log import AuditLog
from app.models.outbox_event import OutboxEvent
from app.models.recruitment_request import RecruitmentRequestStatus
from app.models.user import Role
from app.schemas.recruitment_request import (
    RecruitmentRequestCreate,
    RecruitmentRequestDecision,
    RecruitmentRequestReview,
    RecruitmentRequestUpdate,
)
from app.services import recruitment_request_service as service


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


def test_complete_recruitment_request_lifecycle(make_user, db):
    manager = make_user(
        "manager@doxa-test.com",
        roles=[Role.MANAGER],
    )
    hr = make_user(
        "hr-recruitment@doxa-test.com",
        roles=[Role.HR],
    )

    # 1. Manager creates a draft.
    request = service.create_request(db, manager, request_data())

    assert request.status == RecruitmentRequestStatus.DRAFT
    assert request.created_by_id == manager.id

    # 2. Manager edits the draft.
    updated = service.update_request(
        db,
        manager,
        request.id,
        RecruitmentRequestUpdate(position_title="Senior Backend Developer"),
    )
    assert updated.position_title == "Senior Backend Developer"

    # 3. Manager submits it.
    submitted = service.submit_request(db, manager, request.id)
    assert submitted.status == RecruitmentRequestStatus.SUBMITTED
    assert submitted.submitted_at is not None

    # 4. HR requests clarification.
    needs_info = service.review_request(
        db,
        hr,
        request.id,
        RecruitmentRequestReview(
            status=RecruitmentRequestDecision.NEEDS_INFO,
            review_notes="Please clarify the expected responsibilities.",
        ),
    )
    assert needs_info.status == RecruitmentRequestStatus.NEEDS_INFO
    assert needs_info.reviewed_by_id == hr.id

    # 5. Manager edits and resubmits.
    service.update_request(
        db,
        manager,
        request.id,
        RecruitmentRequestUpdate(
            reason="Additional backend capacity is needed for the new project."
        ),
    )
    resubmitted = service.submit_request(db, manager, request.id)

    assert resubmitted.status == RecruitmentRequestStatus.SUBMITTED
    assert resubmitted.reviewed_by_id is None
    assert resubmitted.reviewed_at is None
    assert resubmitted.review_notes is None

    # 6. HR approves.
    approved = service.review_request(
        db,
        hr,
        request.id,
        RecruitmentRequestReview(
            status=RecruitmentRequestDecision.APPROVED,
            review_notes="Approved.",
        ),
    )
    assert approved.status == RecruitmentRequestStatus.APPROVED
    assert approved.reviewed_by_id == hr.id

    # 7. Verify audit and outbox records.
    audit_actions = set(
        db.scalars(
            select(AuditLog.action).where(
                AuditLog.entity_type == "recruitment_request",
                AuditLog.entity_id == request.id,
            )
        )
    )

    assert {
        "recruitment.request_created",
        "recruitment.request_updated",
        "recruitment.request_submitted",
        "recruitment.request_reviewed",
    } <= audit_actions

    events = list(
        db.scalars(
            select(OutboxEvent).where(
                OutboxEvent.aggregate_type == "recruitment_request",
                OutboxEvent.aggregate_id == request.id,
            )
        )
    )

    assert len(events) == 4
    assert {event.event_type for event in events} == {
        "recruitment.request_submitted",
        "recruitment.request_reviewed",
    }

    db.commit()


def test_manager_cannot_access_another_managers_request(make_user, db):
    manager_one = make_user(
        "manager-one@doxa-test.com",
        roles=[Role.MANAGER],
    )
    manager_two = make_user(
        "manager-two@doxa-test.com",
        roles=[Role.MANAGER],
    )

    request = service.create_request(db, manager_one, request_data())

    with pytest.raises(service.RequestForbidden):
        service.get_request(db, manager_two, request.id)

    with pytest.raises(service.RequestForbidden):
        service.update_request(
            db,
            manager_two,
            request.id,
            RecruitmentRequestUpdate(position_title="Unauthorized edit"),
        )

    db.rollback()


def test_invalid_request_transitions_are_rejected(make_user, db):
    manager = make_user(
        "manager-state@doxa-test.com",
        roles=[Role.MANAGER],
    )
    hr = make_user(
        "hr-state@doxa-test.com",
        roles=[Role.HR],
    )

    request = service.create_request(db, manager, request_data())

    # A draft cannot be reviewed by HR.
    with pytest.raises(service.InvalidRequestState):
        service.review_request(
            db,
            hr,
            request.id,
            RecruitmentRequestReview(
                status=RecruitmentRequestDecision.APPROVED,
            ),
        )

    service.submit_request(db, manager, request.id)

    # A submitted request cannot be edited by its manager.
    with pytest.raises(service.InvalidRequestState):
        service.update_request(
            db,
            manager,
            request.id,
            RecruitmentRequestUpdate(position_title="Too late"),
        )

    # A submitted request cannot be submitted twice.
    with pytest.raises(service.InvalidRequestState):
        service.submit_request(db, manager, request.id)

    db.rollback()


def test_hr_must_comment_when_requesting_information_or_denying(
    make_user, db
):
    manager = make_user(
        "manager-comments@doxa-test.com",
        roles=[Role.MANAGER],
    )
    hr = make_user(
        "hr-comments@doxa-test.com",
        roles=[Role.HR],
    )

    request = service.create_request(db, manager, request_data())
    service.submit_request(db, manager, request.id)

    with pytest.raises(service.InvalidRequestState):
        service.review_request(
            db,
            hr,
            request.id,
            RecruitmentRequestReview(
                status=RecruitmentRequestDecision.NEEDS_INFO,
                review_notes="   ",
            ),
        )

    with pytest.raises(service.InvalidRequestState):
        service.review_request(
            db,
            hr,
            request.id,
            RecruitmentRequestReview(
                status=RecruitmentRequestDecision.DENIED,
            ),
        )

    db.rollback()


def test_hr_sees_all_requests_but_manager_sees_only_own(make_user, db):
    manager_one = make_user(
        "manager-list-one@doxa-test.com",
        roles=[Role.MANAGER],
    )
    manager_two = make_user(
        "manager-list-two@doxa-test.com",
        roles=[Role.MANAGER],
    )
    hr = make_user(
        "hr-list@doxa-test.com",
        roles=[Role.HR],
    )

    first = service.create_request(db, manager_one, request_data())
    second = service.create_request(db, manager_two, request_data())

    assert [r.id for r in service.list_requests(db, manager_one)] == [
        first.id
    ]
    assert {r.id for r in service.list_requests(db, hr)} == {
        first.id,
        second.id,
    }

    db.rollback()
