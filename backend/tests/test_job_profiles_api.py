
from app.models.user import Role


def create_approved_request(client, manager_headers, hr_headers):
    """Create a recruitment request and get it approved by HR."""

    response = client.post(
        "/api/recruitment-requests",
        headers=manager_headers,
        json={
            "position_title": "Backend Developer",
            "reason": "The engineering team needs another backend developer.",
            "number_of_positions": 1,
            "locations": ["Algiers"],
            "responsibilities": (
    "Build and maintain backend services, design and document REST APIs, "
    "write automated tests, troubleshoot production issues, optimize "
    "database queries, and collaborate with frontend developers."             ),
            "must_have_skills": ["Python", "SQL"],
            "learnable_skills": ["Docker"],
        },
    )
    assert response.status_code == 201, response.text
    request_id = response.json()["id"]

    response = client.post(
        f"/api/recruitment-requests/{request_id}/submit",
        headers=manager_headers,
    )
    assert response.status_code == 200, response.text

    response = client.post(
        f"/api/recruitment-requests/{request_id}/review",
        headers=hr_headers,
        json={
            "status": "approved",
            "review_notes": "Approved.",
        },
    )
    assert response.status_code == 200, response.text

    return request_id


def profile_payload(request_id):
    return {
        "recruitment_request_id": request_id,
        "title": "Backend Developer",
        "responsibilities": "Build and maintain backend services.",
        "qualifications": "Computer science degree or equivalent experience.",
        "location": "Algiers",
        "terms": "Full-time",
        "must_have_skills": ["Python", "SQL"],
        "learnable_skills": ["Docker", "AWS"],
    }


def test_recruiter_can_create_and_submit_profile(
    client, make_user, auth_headers
):
    recruiter = make_user(
        email="recruiter@doxa-test.com",
        roles=(Role.RECRUITER,),
    )
    manager = make_user(email="manager@doxa-test.com")
    hr = make_user(
        email="hr@doxa-test.com",
        roles=(Role.HR,),
    )

    recruiter_headers = auth_headers(recruiter.email)
    manager_headers = auth_headers(manager.email)
    hr_headers = auth_headers(hr.email)

    request_id = create_approved_request(
        client,
        manager_headers,
        hr_headers,
    )

    response = client.post(
        "/api/job-profiles",
        headers=recruiter_headers,
        json=profile_payload(request_id),
    )

    assert response.status_code == 201, response.text
    profile = response.json()

    assert profile["status"] == "draft"
    assert profile["version_number"] == 1
    assert profile["recruitment_request_id"] == request_id

    profile_id = profile["id"]

    response = client.post(
        f"/api/job-profiles/{profile_id}/submit",
        headers=recruiter_headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "pending"


def test_hr_can_approve_profile(
    client, make_user, auth_headers
):
    recruiter = make_user(
        email="recruiter@doxa-test.com",
        roles=(Role.RECRUITER,),
    )
    manager = make_user(email="manager@doxa-test.com")
    hr = make_user(
        email="hr@doxa-test.com",
        roles=(Role.HR,),
    )

    recruiter_headers = auth_headers(recruiter.email)
    manager_headers = auth_headers(manager.email)
    hr_headers = auth_headers(hr.email)

    request_id = create_approved_request(
        client,
        manager_headers,
        hr_headers,
    )

    response = client.post(
        "/api/job-profiles",
        headers=recruiter_headers,
        json=profile_payload(request_id),
    )
    assert response.status_code == 201, response.text
    profile_id = response.json()["id"]

    response = client.post(
        f"/api/job-profiles/{profile_id}/submit",
        headers=recruiter_headers,
    )
    assert response.status_code == 200, response.text

    response = client.post(
        f"/api/job-profiles/{profile_id}/review",
        headers=hr_headers,
        json={
            "decision": "approve",
            "review_notes": "Profile approved.",
        },
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "approved"
    assert response.json()["reviewed_by_id"] == hr.id
    assert response.json()["approved_at"] is not None


def test_hr_can_return_profile_and_recruiter_can_revise(
    client, make_user, auth_headers
):
    recruiter = make_user(
        email="recruiter@doxa-test.com",
        roles=(Role.RECRUITER,),
    )
    manager = make_user(email="manager@doxa-test.com")
    hr = make_user(
        email="hr@doxa-test.com",
        roles=(Role.HR,),
    )

    recruiter_headers = auth_headers(recruiter.email)
    manager_headers = auth_headers(manager.email)
    hr_headers = auth_headers(hr.email)

    request_id = create_approved_request(
        client,
        manager_headers,
        hr_headers,
    )

    response = client.post(
        "/api/job-profiles",
        headers=recruiter_headers,
        json=profile_payload(request_id),
    )
    assert response.status_code == 201, response.text

    profile_v1 = response.json()
    profile_id = profile_v1["id"]

    response = client.post(
        f"/api/job-profiles/{profile_id}/submit",
        headers=recruiter_headers,
    )
    assert response.status_code == 200, response.text

    response = client.post(
        f"/api/job-profiles/{profile_id}/review",
        headers=hr_headers,
        json={
            "decision": "return",
            "review_notes": "Please clarify the required experience.",
        },
    )
    assert response.status_code == 200, response.text
    assert response.json()["status"] == "returned"

    response = client.post(
        f"/api/job-profiles/{profile_id}/revise",
        headers=recruiter_headers,
        json={
            "qualifications": (
                "Computer science degree and two years of experience."
            ),
        },
    )

    assert response.status_code == 201, response.text
    profile_v2 = response.json()

    assert profile_v2["id"] != profile_v1["id"]
    assert profile_v2["version_number"] == 2
    assert profile_v2["root_profile_id"] == profile_v1["id"]
    assert profile_v2["status"] == "draft"

    # The original returned version must remain unchanged.
    response = client.get(
        f"/api/job-profiles/{profile_id}",
        headers=hr_headers,
    )
    assert response.status_code == 200
    assert response.json()["status"] == "returned"
    assert response.json()["version_number"] == 1


def test_returning_profile_requires_comment(
    client, make_user, auth_headers
):
    recruiter = make_user(
        email="recruiter@doxa-test.com",
        roles=(Role.RECRUITER,),
    )
    manager = make_user(email="manager@doxa-test.com")
    hr = make_user(
        email="hr@doxa-test.com",
        roles=(Role.HR,),
    )

    recruiter_headers = auth_headers(recruiter.email)
    manager_headers = auth_headers(manager.email)
    hr_headers = auth_headers(hr.email)

    request_id = create_approved_request(
        client,
        manager_headers,
        hr_headers,
    )

    response = client.post(
        "/api/job-profiles",
        headers=recruiter_headers,
        json=profile_payload(request_id),
    )
    profile_id = response.json()["id"]

    client.post(
        f"/api/job-profiles/{profile_id}/submit",
        headers=recruiter_headers,
    )

    response = client.post(
        f"/api/job-profiles/{profile_id}/review",
        headers=hr_headers,
        json={
            "decision": "return",
            "review_notes": "   ",
        },
    )

    assert response.status_code == 409
    assert "comment" in response.json()["detail"].lower()


def test_job_profile_endpoints_require_authentication(client):
    response = client.get("/api/job-profiles")
    assert response.status_code == 401

    response = client.post("/api/job-profiles", json={})
    assert response.status_code == 401


def test_recruiter_cannot_read_another_recruiters_profile(
    client, make_user, auth_headers
):
    recruiter_one = make_user(
        email="recruiter1@doxa-test.com",
        roles=(Role.RECRUITER,),
    )
    recruiter_two = make_user(
        email="recruiter2@doxa-test.com",
        roles=(Role.RECRUITER,),
    )
    manager = make_user(email="manager@doxa-test.com")
    hr = make_user(
        email="hr@doxa-test.com",
        roles=(Role.HR,),
    )

    recruiter_one_headers = auth_headers(recruiter_one.email)
    recruiter_two_headers = auth_headers(recruiter_two.email)

    request_id = create_approved_request(
        client,
        auth_headers(manager.email),
        auth_headers(hr.email),
    )

    response = client.post(
        "/api/job-profiles",
        headers=recruiter_one_headers,
        json=profile_payload(request_id),
    )
    assert response.status_code == 201, response.text

    profile_id = response.json()["id"]

    response = client.get(
        f"/api/job-profiles/{profile_id}",
        headers=recruiter_two_headers,
    )

    assert response.status_code == 403


def test_missing_job_profile_returns_404(
    client, make_user, auth_headers
):
    recruiter = make_user(
        email="recruiter@doxa-test.com",
        roles=(Role.RECRUITER,),
    )

    response = client.get(
        "/api/job-profiles/999999",
        headers=auth_headers(recruiter.email),
    )

    assert response.status_code == 404
def test_recruiter_can_list_own_profiles(
    client, make_user, auth_headers
):
    recruiter = make_user(
        email="recruiter@doxa-test.com",
        roles=(Role.RECRUITER,),
    )
    manager = make_user(email="manager@doxa-test.com")
    hr = make_user(
        email="hr@doxa-test.com",
        roles=(Role.HR,),
    )

    recruiter_headers = auth_headers(recruiter.email)

    request_id = create_approved_request(
        client,
        auth_headers(manager.email),
        auth_headers(hr.email),
    )

    response = client.post(
        "/api/job-profiles",
        headers=recruiter_headers,
        json=profile_payload(request_id),
    )
    assert response.status_code == 201, response.text

    response = client.get(
        "/api/job-profiles",
        headers=recruiter_headers,
    )

    assert response.status_code == 200, response.text
    profiles = response.json()

    assert len(profiles) == 1
    assert profiles[0]["title"] == "Backend Developer"
    assert profiles[0]["created_by_id"] == recruiter.id



def test_recruiter_can_update_draft_profile(
    client, make_user, auth_headers
):
    recruiter = make_user(
        email="recruiter@doxa-test.com",
        roles=(Role.RECRUITER,),
    )
    manager = make_user(email="manager@doxa-test.com")
    hr = make_user(
        email="hr@doxa-test.com",
        roles=(Role.HR,),
    )

    recruiter_headers = auth_headers(recruiter.email)

    request_id = create_approved_request(
        client,
        auth_headers(manager.email),
        auth_headers(hr.email),
    )

    response = client.post(
        "/api/job-profiles",
        headers=recruiter_headers,
        json=profile_payload(request_id),
    )
    assert response.status_code == 201, response.text

    profile_id = response.json()["id"]

    response = client.patch(
        f"/api/job-profiles/{profile_id}",
        headers=recruiter_headers,
        json={
            "title": "Senior Backend Developer",
            "location": "Algiers, Algeria",
        },
    )

    assert response.status_code == 200, response.text

    updated_profile = response.json()

    assert updated_profile["title"] == "Senior Backend Developer"
    assert updated_profile["location"] == "Algiers, Algeria"
    assert updated_profile["status"] == "draft"
    assert updated_profile["version_number"] == 1

def test_recruiter_cannot_update_submitted_profile(
    client, make_user, auth_headers
):
    recruiter = make_user(
        email="recruiter@doxa-test.com",
        roles=(Role.RECRUITER,),
    )
    manager = make_user(email="manager@doxa-test.com")
    hr = make_user(
        email="hr@doxa-test.com",
        roles=(Role.HR,),
    )

    recruiter_headers = auth_headers(recruiter.email)

    request_id = create_approved_request(
        client,
        auth_headers(manager.email),
        auth_headers(hr.email),
    )

    response = client.post(
        "/api/job-profiles",
        headers=recruiter_headers,
        json=profile_payload(request_id),
    )
    assert response.status_code == 201, response.text

    profile_id = response.json()["id"]

    response = client.post(
        f"/api/job-profiles/{profile_id}/submit",
        headers=recruiter_headers,
    )
    assert response.status_code == 200, response.text

    response = client.patch(
        f"/api/job-profiles/{profile_id}",
        headers=recruiter_headers,
        json={"title": "Changed After Submission"},
    )

    assert response.status_code == 409, response.text