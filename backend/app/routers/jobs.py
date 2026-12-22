from fastapi import APIRouter

router = APIRouter()

jobs = [
    {
        "id": 1,
        "title": "Backend Developer",
        "department": "IT",
        "status": "Open"
    },
    {
        "id": 2,
        "title": "Marketing Specialist",
        "department": "Marketing",
        "status": "Open"
    }
]


@router.get("/")
def get_jobs():
    return {"jobs": jobs}