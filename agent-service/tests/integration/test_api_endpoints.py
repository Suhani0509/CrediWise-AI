"""
tests/integration/test_api_endpoints.py — FastAPI integration tests.

Tests:
  - Health endpoint
  - 401 without auth
  - 200 analyze with dev JWT
  - Obligations endpoint
  - 404 on unknown thread_id
  - 403 on cross-user thread access
"""
import sys, os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

import pytest
from fastapi.testclient import TestClient
from jose import jwt

from app.main import app

client = TestClient(app)


def _make_token(user_id: str) -> str:
    """Creates a dev-mode JWT (unverified — only valid when SUPABASE_JWT_SECRET is empty)."""
    return jwt.encode({"sub": user_id}, "mock-dev-secret", algorithm="HS256")


class TestHealthEndpoint:
    def test_returns_200(self):
        r = client.get("/health")
        assert r.status_code == 200

    def test_status_ok(self):
        r = client.get("/health")
        assert r.json()["status"] == "ok"

    def test_version_present(self):
        r = client.get("/health")
        assert "version" in r.json()


class TestAnalyzeEndpoint:
    def test_missing_auth_returns_401(self):
        r = client.post("/agent/analyze", json={})
        assert r.status_code == 401

    def test_with_dev_token_returns_200(self):
        token = _make_token("test-analyze-user")
        r = client.post(
            "/agent/analyze",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "profile_override": {
                    "full_name": "Karan Mehra",
                    "monthly_income": 75_000,
                    "credit_limit": 120_000,
                    "outstanding_balance": 24_000,
                    "credit_cards": 1,
                    "missed_payments": 0,
                    "credit_enquiries": 1,
                }
            },
        )
        assert r.status_code == 200
        data = r.json()
        assert data["success"] is True
        assert data["user_id"] == "test-analyze-user"

    def test_estimated_cibil_above_300(self):
        token = _make_token("test-cibil-check")
        r = client.post(
            "/agent/analyze",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "profile_override": {
                    "monthly_income": 50_000,
                    "credit_limit": 80_000,
                    "outstanding_balance": 10_000,
                }
            },
        )
        assert r.json()["estimated_cibil_score"] > 300

    def test_recommendations_not_empty(self):
        token = _make_token("test-recs-user")
        r = client.post(
            "/agent/analyze",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "profile_override": {
                    "monthly_income": 60_000,
                    "credit_limit": 100_000,
                    "outstanding_balance": 70_000,  # high utilization
                    "missed_payments": 1,
                }
            },
        )
        assert len(r.json().get("recommendations", [])) > 0

    def test_thread_id_returned(self):
        token = _make_token("test-thread-user")
        r = client.post(
            "/agent/analyze",
            headers={"Authorization": f"Bearer {token}"},
            json={"profile_override": {"monthly_income": 50_000, "credit_limit": 80_000}},
        )
        data = r.json()
        assert "thread_id" in data
        assert data["thread_id"].startswith("test-thread-user:")

    def test_missing_fields_listed_when_data_absent(self):
        token = _make_token("test-missing-user")
        r = client.post(
            "/agent/analyze",
            headers={"Authorization": f"Bearer {token}"},
            json={"profile_override": {"monthly_income": 0, "credit_limit": 0}},
        )
        data = r.json()
        assert "missing_fields" in data
        assert "monthly_income" in data["missing_fields"]


class TestObligationsEndpoint:
    def test_missing_auth_returns_401(self):
        r = client.get("/agent/obligations")
        assert r.status_code == 401

    def test_with_auth_returns_200(self):
        token = _make_token("test-obligations-user")
        r = client.get(
            "/agent/obligations",
            headers={"Authorization": f"Bearer {token}"},
        )
        # DB not live in test env — obligations will be empty but endpoint must 200
        assert r.status_code == 200
        data = r.json()
        assert "obligations" in data
        assert "user_id" in data


class TestPlanEndpoint:
    def test_unknown_thread_returns_404(self):
        token = _make_token("test-plan-user")
        r = client.get(
            "/agent/plan/non-existent-thread-id",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert r.status_code == 404


class TestStatusEndpoint:
    def test_unknown_thread_returns_404(self):
        token = _make_token("test-status-user")
        r = client.get(
            "/agent/status/non-existent-thread",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert r.status_code == 404
