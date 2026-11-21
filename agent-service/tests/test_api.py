import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import pytest
from fastapi.testclient import TestClient
from main import app
from jose import jwt

client = TestClient(app)


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "version" in data


def test_analyze_without_auth_returns_401():
    response = client.post("/agent/analyze", json={})
    assert response.status_code == 401


def test_analyze_with_dev_token():
    # In development mode, create a mock JWT with sub="test-mock-user"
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
    assert data["cibil_score"] > 300
    assert len(data["recommendations"]) > 0
