import os
import pathlib

import pytest
from dotenv import load_dotenv
from sqlalchemy import text
from sqlalchemy.engine import make_url

ROOT = pathlib.Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env")

# --- Safety: tests only ever touch a database whose name ends in "_test" -------------
_test_url = os.environ.get("TEST_DATABASE_URL")
if not _test_url:
    pytest.exit("Set TEST_DATABASE_URL in .env (a database named *_test).", returncode=2)
if not (make_url(_test_url).database or "").endswith("_test"):
    pytest.exit("TEST_DATABASE_URL must point to a database whose name ends with '_test'.", returncode=2)

# Must happen BEFORE the app is imported: the app builds its engine from DATABASE_URL.
os.environ["DATABASE_URL"] = _test_url
os.environ["SECRET_KEY"] = "test-only-secret-key-" + "x" * 32

from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.database import SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models.user import Role  # noqa: E402
from app.services import user_service  # noqa: E402

PASSWORD = "correct-horse-battery"


@pytest.fixture(scope="session", autouse=True)
def _schema():
    """Build the test database with the REAL migrations, so migrations are tested too."""
    with engine.begin() as conn:
        conn.execute(text("DROP SCHEMA public CASCADE"))
        conn.execute(text("CREATE SCHEMA public"))
    cfg = Config(str(ROOT / "alembic.ini"))
    cfg.set_main_option("script_location", str(ROOT / "alembic"))
    command.upgrade(cfg, "head")
    yield


@pytest.fixture(autouse=True)
def _clean_tables():
    yield
    with engine.begin() as conn:
        conn.execute(
            text("TRUNCATE users, user_roles, audit_logs, outbox_events RESTART IDENTITY CASCADE")
        )


@pytest.fixture
def db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def make_user(db):
    def _make(email="user@doxa-test.com", roles=(Role.MANAGER,), password=PASSWORD, **kw):
        user = user_service.create_user(
            db, full_name=kw.pop("full_name", "Test User"), email=email,
            password=password, roles=list(roles), **kw,
        )
        db.commit()
        return user
    return _make


@pytest.fixture
def login(client):
    def _login(email, password=PASSWORD):
        return client.post("/api/auth/login", data={"username": email, "password": password})

    return _login


@pytest.fixture
def auth_headers(login):
    def _headers(email, password=PASSWORD):
        resp = login(email, password)
        assert resp.status_code == 200, resp.text
        return {"Authorization": f"Bearer {resp.json()['access_token']}"}

    return _headers
