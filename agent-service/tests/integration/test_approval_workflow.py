"""
tests/integration/test_approval_workflow.py — End-to-end integration tests for LangGraph checkpoint approval and rejection workflows.

Tests:
  - Approval with checkpoint resumption
  - Rejection with checkpoint resumption
  - Wrong-user access (HTTP 403)
  - Invalid action IDs (empty, duplicate, unknown)
  - Repeated approval / already-decided action IDs (HTTP 400)
  - Execution idempotency (never execute twice)
  - Conflicting decision rejection
"""
import sys
import os
import uuid

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

import pytest
from fastapi.testclient import TestClient
from jose import jwt

import app.graph as agent_graph_module
from app.graph import resume_agent, run_agent
from app.main import app
from app.services.data_access import fetch_agent_session, save_agent_session
from app.state import ActionStatus

client = TestClient(app)


def _make_token(user_id: str) -> str:
    """Creates a mock JWT valid in development mode."""
    return jwt.encode({"sub": user_id}, "mock-dev-secret", algorithm="HS256")


PAUSED_OVERRIDE = {
    "full_name": "Test User",
    "monthly_income": 60000,
    "credit_limit": 100000,
    "outstanding_balance": 45000,
    "credit_cards": 1,
}


def _setup_paused_workflow(user_id: str, thread_id: str) -> str:
    """
    Invokes run_agent to produce a real graph execution paused at `interrupt_before=["request_approval"]`.
    Returns the generated action_id.
    """
    state = run_agent(
        user_id=user_id,
        profile_override=PAUSED_OVERRIDE,
        thread_id=thread_id,
    )
    pending_actions = state.get("pending_actions", [])
    assert len(pending_actions) > 0, "Expected at least one pending action from run_agent"
    action_id = pending_actions[0]["action_id"]

    # Persist session to session storage as /agent/analyze does
    save_agent_session(
        thread_id=thread_id,
        user_id=user_id,
        checkpoint={"state": dict(state)},
        status="awaiting_approval",
        metadata={"pending_actions": pending_actions},
    )

    return action_id


class TestApprovalFlow:
    def test_approve_resumes_workflow_and_completes_session(self):
        user_id = "test-user-approve-01"
        thread_id = f"{user_id}:{uuid.uuid4()}"
        action_id = _setup_paused_workflow(user_id, thread_id)

        token = _make_token(user_id)
        resp = client.post(
            f"/agent/approve/{thread_id}",
            headers={"Authorization": f"Bearer {token}"},
            json={"action_ids": [action_id]},
        )

        assert resp.status_code == 200, resp.text
        data = resp.json()
        assert data["thread_id"] == thread_id
        assert data["approved_action_ids"] == [action_id]
        assert "approved" in data["message"].lower()

        # Check session updated to complete
        session = fetch_agent_session(thread_id)
        assert session is not None
        assert session["status"] == "complete"

        # Check checkpoint execution results
        config = {"configurable": {"thread_id": thread_id}}
        snapshot = agent_graph_module.agent_graph.get_state(config)
        assert snapshot is not None
        exec_results = snapshot.values.get("execution_results", [])
        assert any(e.get("action_id") == action_id and e.get("status") == "success" for e in exec_results)

    def test_repeated_approval_rejected_with_400(self):
        user_id = "test-user-retry-01"
        thread_id = f"{user_id}:{uuid.uuid4()}"
        action_id = _setup_paused_workflow(user_id, thread_id)

        token = _make_token(user_id)
        # First approval succeeds
        resp1 = client.post(
            f"/agent/approve/{thread_id}",
            headers={"Authorization": f"Bearer {token}"},
            json={"action_ids": [action_id]},
        )
        assert resp1.status_code == 200

        # Repeated approval must be rejected (not awaiting approval / already decided)
        resp2 = client.post(
            f"/agent/approve/{thread_id}",
            headers={"Authorization": f"Bearer {token}"},
            json={"action_ids": [action_id]},
        )
        assert resp2.status_code == 400
        detail = resp2.json()["detail"].lower()
        assert "awaiting approval" in detail or "already decided" in detail


class TestRejectionFlow:
    def test_reject_resumes_workflow_and_marks_rejected(self):
        user_id = "test-user-reject-01"
        thread_id = f"{user_id}:{uuid.uuid4()}"
        action_id = _setup_paused_workflow(user_id, thread_id)

        token = _make_token(user_id)
        resp = client.post(
            f"/agent/reject/{thread_id}",
            headers={"Authorization": f"Bearer {token}"},
            json={"action_ids": [action_id]},
        )

        assert resp.status_code == 200, resp.text
        data = resp.json()
        assert data["thread_id"] == thread_id
        assert data["rejected_action_ids"] == [action_id]

        # Check session status
        session = fetch_agent_session(thread_id)
        assert session is not None
        assert session["status"] in ("rejected", "complete")

        # Check checkpoint execution results recorded rejection
        config = {"configurable": {"thread_id": thread_id}}
        snapshot = agent_graph_module.agent_graph.get_state(config)
        assert snapshot is not None
        exec_results = snapshot.values.get("execution_results", [])
        assert any(e.get("action_id") == action_id and e.get("status") == "rejected" for e in exec_results)


class TestSecurityAndIsolation:
    def test_wrong_user_cannot_approve(self):
        owner_id = "owner-user-01"
        attacker_id = "attacker-user-02"
        thread_id = f"{owner_id}:{uuid.uuid4()}"
        action_id = _setup_paused_workflow(owner_id, thread_id)

        attacker_token = _make_token(attacker_id)
        resp = client.post(
            f"/agent/approve/{thread_id}",
            headers={"Authorization": f"Bearer {attacker_token}"},
            json={"action_ids": [action_id]},
        )
        assert resp.status_code == 403
        assert "access denied" in resp.json()["detail"].lower()

    def test_wrong_user_cannot_reject(self):
        owner_id = "owner-user-02"
        attacker_id = "attacker-user-03"
        thread_id = f"{owner_id}:{uuid.uuid4()}"
        action_id = _setup_paused_workflow(owner_id, thread_id)

        attacker_token = _make_token(attacker_id)
        resp = client.post(
            f"/agent/reject/{thread_id}",
            headers={"Authorization": f"Bearer {attacker_token}"},
            json={"action_ids": [action_id]},
        )
        assert resp.status_code == 403
        assert "access denied" in resp.json()["detail"].lower()


class TestInputValidation:
    def test_empty_action_ids_returns_400(self):
        user_id = "test-user-validation"
        thread_id = f"{user_id}:{uuid.uuid4()}"
        _setup_paused_workflow(user_id, thread_id)

        token = _make_token(user_id)
        resp = client.post(
            f"/agent/approve/{thread_id}",
            headers={"Authorization": f"Bearer {token}"},
            json={"action_ids": []},
        )
        assert resp.status_code == 400
        assert "no action ids provided" in resp.json()["detail"].lower()

    def test_duplicate_action_ids_returns_400(self):
        user_id = "test-user-validation"
        thread_id = f"{user_id}:{uuid.uuid4()}"
        action_id = _setup_paused_workflow(user_id, thread_id)

        token = _make_token(user_id)
        resp = client.post(
            f"/agent/approve/{thread_id}",
            headers={"Authorization": f"Bearer {token}"},
            json={"action_ids": [action_id, action_id]},
        )
        assert resp.status_code == 400
        assert "duplicate" in resp.json()["detail"].lower()

    def test_unknown_action_id_returns_400(self):
        user_id = "test-user-validation"
        thread_id = f"{user_id}:{uuid.uuid4()}"
        _setup_paused_workflow(user_id, thread_id)

        fake_id = str(uuid.uuid4())
        token = _make_token(user_id)
        resp = client.post(
            f"/agent/approve/{thread_id}",
            headers={"Authorization": f"Bearer {token}"},
            json={"action_ids": [fake_id]},
        )
        assert resp.status_code == 400
        assert "unknown" in resp.json()["detail"].lower()


class TestGraphResumeHelper:
    def test_conflicting_decisions_rejected(self):
        user_id = "test-user-conflict"
        thread_id = f"{user_id}:{uuid.uuid4()}"
        action_id = _setup_paused_workflow(user_id, thread_id)

        with pytest.raises(ValueError, match="both approved and rejected"):
            resume_agent(
                user_id=user_id,
                thread_id=thread_id,
                approved_action_ids=[action_id],
                rejected_action_ids=[action_id],
            )
