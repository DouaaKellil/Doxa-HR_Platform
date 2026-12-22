
from fastapi import FastAPI, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import settings
from app.database import engine
from app.routers import (
    audit,
    auth,
    jobs,
    users,
    recruitment_requests,
    job_profiles,
)
# Development tools must not be exposed in production.
is_development = settings.environment.lower() == "development"

app = FastAPI(
    title="Doxa Recruitment API",
    docs_url="/docs" if is_development else None,
    redoc_url="/redoc" if is_development else None,
    openapi_url="/openapi.json" if is_development else None,
)

app.include_router(auth.router, prefix="/api/auth", tags=["Auth"])
app.include_router(users.router, prefix="/api/users", tags=["Users"])
app.include_router(audit.router, prefix="/api/audit", tags=["Audit"])
app.include_router(
    recruitment_requests.router,
    prefix="/api/recruitment-requests",
    tags=["Recruitment Requests"],
)
app.include_router(
    job_profiles.router,
    prefix="/api/job-profiles",
    tags=["Job Profiles"],
)
# Placeholder from the original shell. Retire it when Phase 2/3 replaces it with real requests/profiles.
app.include_router(jobs.router, prefix="/api/jobs", tags=["Jobs"])


@app.get("/")
def home():
    return {"message": "Welcome to Doxa"}


if is_development:

    @app.get("/test-db")
    def test_db():
        try:
            with engine.connect() as connection:
                result = connection.execute(text("SELECT version()"))
                return {"database": "Connected", "version": result.scalar()}
        except SQLAlchemyError as exc:
            raise HTTPException(
                status_code=503,
                detail="Database unavailable",
            ) from exc
