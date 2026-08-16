"""API smoke tests — verify endpoints exist and respond (with auth where required)."""
import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture
def client():
    return TestClient(app)


def test_root(client):
    r = client.get("/")
    assert r.status_code == 200
    assert r.json()["name"] == "BizzNova API"


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "healthy"


def test_openapi_lists_new_modules(client):
    """Confirm all day-5/6/7 endpoints are registered."""
    r = client.get("/api/openapi.json")
    assert r.status_code == 200
    paths = r.json()["paths"].keys()
    # Day 5
    assert any("/api/growth/" in p for p in paths)
    assert any("/api/failure/" in p for p in paths)
    assert any("/api/radar/" in p for p in paths)
    # Day 6
    assert any("/api/funding/" in p for p in paths)
    assert any("/api/legal/" in p for p in paths)
    assert any("/api/team/" in p for p in paths)
    # Day 7
    assert any("/competitions" in p for p in paths)
    assert any("/notifications" in p for p in paths)
    assert any("/admin/" in p for p in paths)


def test_unauthenticated_endpoints_require_token(client):
    """Critical endpoints must reject anonymous traffic."""
    assert client.get("/api/dashboard/overview?startup_id=1").status_code == 401
    assert client.get("/api/team/mentors").status_code == 401
    assert client.get("/api/competitions").status_code == 401
    assert client.get("/api/admin/stats").status_code == 401
