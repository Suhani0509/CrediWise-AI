import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import pytest
from unittest.mock import MagicMock
from fastapi.testclient import TestClient
from main import app
from jose import jwt
from config import settings
import app.nodes.generate_plan as generate_plan_module
import app.services.data_access as data_access_module
import app.services.audit_log as audit_log_module

client = TestClient(app)


@pytest.fixture
def isolated_agent_deps(monkeypatch):
    """Isolates unit/API tests from live Supabase writes and live OpenRouter billing."""
    monkeypatch.setattr(data_access_module, "get_supabase_client", lambda: None)
    monkeypatch.setattr(audit_log_module, "get_supabase_client", lambda: None)
    monkeypatch.setattr(settings, "OPENROUTER_API_KEY", "")
    yield


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "version" in data


def test_analyze_without_auth_returns_401():
    response = client.post("/agent/analyze", json={})
    assert response.status_code == 401


def test_production_auth_rejects_unverified_dev_token(monkeypatch):
    monkeypatch.setattr(settings, "PYTHON_ENV", "production")
    fake_token = jwt.encode({"sub": "test-mock-user-1234"}, "wrong-secret", algorithm="HS256")
    response = client.post(
        "/agent/analyze",
        json={},
        headers={"Authorization": f"Bearer {fake_token}"},
    )
    assert response.status_code == 401


def test_analyze_with_dev_token(isolated_agent_deps):
    fake_token = jwt.encode({"sub": "test-mock-user-1234"}, "mock-secret-or-none", algorithm="HS256")
    headers = {"Authorization": f"Bearer {fake_token}"}

    payload = {
        "profile_override": {
            "name": "Karan Mehra",
            "monthlyIncome": 75000,
            "creditLimit": 120000,
            "outstandingBalance": 24000,
            "creditCards": 1,
            "missedPayments": 0,
            "hardEnquiries": 1,
        }
    }

    response = client.post("/agent/analyze", json=payload, headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["user_id"] == "test-mock-user-1234"

    # Canonical score field (no duplicate cibil_score)
    assert "estimated_cibil_score" in data
    assert "cibil_score" not in data
    assert data["estimated_cibil_score"] > 300
    assert data["health_score"] > 0
    assert len(data["recommendations"]) > 0
    assert data["recommendations_source"] == "deterministic_fallback"


def test_non_uuid_user_id_skipped_safely_in_dev_and_rejected_in_prod(monkeypatch):
    mock_client = MagicMock()
    monkeypatch.setattr(data_access_module, "get_supabase_client", lambda: mock_client)

    monkeypatch.setattr(settings, "PYTHON_ENV", "development")
    ok = data_access_module.save_financial_analysis("test-mock-user-1234", {"credit_score": 750})
    assert ok is False
    mock_client.table.assert_not_called()

    ok_sess = data_access_module.save_agent_session(
        thread_id="test-mock-user-1234:t1",
        user_id="test-mock-user-1234",
        checkpoint={"state": {}},
    )
    assert ok_sess is False
    mock_client.table.assert_not_called()

    monkeypatch.setattr(settings, "PYTHON_ENV", "production")
    with pytest.raises(ValueError, match="UUID required"):
        data_access_module.save_financial_analysis("test-mock-user-1234", {"credit_score": 750})
