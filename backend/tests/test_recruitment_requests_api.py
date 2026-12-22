
from app.models.user import Role


def test_manager_can_create_and_submit_request(client, make_user, auth_headers):
    manager = make_user(email="manager@doxa-test.com")
    headers = auth_headers(manager.email)

    response = client.post(
        "/api/recruitment-requests",
        headers=headers,
        json={
            "position_title": "Backend Developer",
            "reason": "Our engineering team needs another backend developer.",
            "number_of_positions": 2,
            "locations": ["Algiers"],
            "responsibilities": (
                "Build and maintain backend services, design REST APIs, "
                "write automated tests, and collaborate with frontend developers."
            ),
            "must_have_skills": ["Python", "SQL"],
            "learnable_skills": ["Docker", "AWS"],
        },
    )

    assert response.status_code == 201, response.text
    request_id = response.json()["id"]
    assert response.json()["status"] == "draft"

    response = client.post(
        f"/api/recruitment-requests/{request_id}/submit",
        headers=headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "submitted"


def test_hr_can_approve_submitted_request(client, make_user, auth_headers):
    manager = make_user(email="manager@doxa-test.com")
    hr = make_user(
        email="hr@doxa-test.com",
        roles=(Role.HR,),
    )

    manager_headers = auth_headers(manager.email)
    hr_headers = auth_headers(hr.email)

    response = client.post(
        "/api/recruitment-requests",
        headers=manager_headers,
        json={
            "position_title": "Frontend Developer",
            "reason": "We need additional frontend development capacity.",
            "number_of_positions": 1,
            "locations": ["Algiers"],
            "responsibilities": (
                "Develop accessible frontend interfaces, integrate backend APIs, "
                "maintain components, and improve application performance."
            ),
            "must_have_skills": ["JavaScript", "React"],
            "learnable_skills": ["TypeScript"],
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
            "review_notes": "Approved. The hiring need is justified.",
        },
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "approved"
    assert response.json()["reviewed_by_id"] == hr.id


def test_manager_cannot_access_another_managers_request(
    client, make_user, auth_headers
):
    manager_one = make_user(email="manager1@doxa-test.com")
    manager_two = make_user(email="manager2@doxa-test.com")

    headers_one = auth_headers(manager_one.email)
    headers_two = auth_headers(manager_two.email)

    response = client.post(
        "/api/recruitment-requests",
        headers=headers_one,
        json={
            "position_title": "Security Engineer",
            "reason": "We need someone to improve application security.",
            "number_of_positions": 1,
            "locations": ["Algiers"],
            "responsibilities": (
                "Review application security, identify vulnerabilities, "
                "recommend mitigations, and support secure development practices."
            ),
            "must_have_skills": ["Security"],
            "learnable_skills": [],
        },
    )
    assert response.status_code == 201, response.text
    request_id = response.json()["id"]

    response = client.get(
        f"/api/recruitment-requests/{request_id}",
        headers=headers_two,
    )

    assert response.status_code == 403


def test_recruitment_endpoints_require_authentication(client):
    response = client.get("/api/recruitment-requests")
    assert response.status_code == 401

    response = client.post("/api/recruitment-requests", json={})
    assert response.status_code == 401
