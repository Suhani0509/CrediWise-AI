"""
tests/graph/test_graph_flow.py — Graph integration tests using synthetic data.

Tests:
  - Full happy-path execution with profile_override (no DB needed).
  - Correct task classification.
  - User isolation (thread_id scoped to user_id).
  - Missing profile gracefully produces error state.
  - Distressed profile produces appropriate risk flags and recommendations.
"""
import sys, os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

import pytest
from app.graph import run_agent
from app.state import TaskType


HEALTHY_OVERRIDE = {
    "full_name": "Priya Nair",
    "monthly_income": 95_000,
    "credit_limit": 180_000,
    "outstanding_balance": 36_000,  # 20% utilization
    "credit_cards": 2,
    "active_loans": "Car Loan",
    "missed_payments": 0,
    "credit_enquiries": 1,
}

DISTRESSED_OVERRIDE = {
    "full_name": "Distressed User",
    "monthly_income": 25_000,
    "credit_limit": 60_000,
    "outstanding_balance": 55_000,  # ~91.7% utilization
    "credit_cards": 1,
    "active_loans": "Personal Loan",
    "missed_payments": 3,
    "credit_enquiries": 7,
}


class TestHappyPath:
    def test_full_execution_returns_metrics(self):
        state = run_agent(
            user_id="test-user-healthy",
            profile_override=HEALTHY_OVERRIDE,
        )
        assert state is not None
        assert state.get("metrics") is not None
        assert state["metrics"].utilization_pct == 20.0
        assert state["metrics"].estimated_cibil_score >= 700

    def test_llm_output_or_fallback_present(self):
        state = run_agent(
            user_id="test-user-healthy",
            profile_override=HEALTHY_OVERRIDE,
        )
        assert state.get("llm_output") is not None
        assert len(state["llm_output"].recommendations) > 0
        assert len(state["llm_output"].weekly_plan) == 4

    def test_action_plan_contains_disclaimer(self):
        state = run_agent(
            user_id="test-user-healthy",
            profile_override=HEALTHY_OVERRIDE,
        )
        plan = state.get("action_plan") or {}
        assert "disclaimer" in plan
        assert "estimated" in plan["disclaimer"].lower()

    def test_task_type_defaults_to_credit_analysis(self):
        state = run_agent(
            user_id="test-user-cls",
            profile_override=HEALTHY_OVERRIDE,
            request_text=None,
        )
        assert state.get("task_type") == TaskType.CREDIT_ANALYSIS

    def test_task_type_obligations_on_keyword(self):
        state = run_agent(
            user_id="test-user-cls",
            profile_override=HEALTHY_OVERRIDE,
            request_text="Show me my upcoming EMI obligations",
        )
        assert state.get("task_type") == TaskType.OBLIGATIONS


class TestDistressedProfile:
    def test_high_utilization_flagged_as_risk(self):
        state = run_agent(
            user_id="test-user-distressed",
            profile_override=DISTRESSED_OVERRIDE,
        )
        risks = state.get("risks_detected", [])
        assert any("utilization" in r.lower() for r in risks)

    def test_missed_payments_flagged(self):
        state = run_agent(
            user_id="test-user-distressed",
            profile_override=DISTRESSED_OVERRIDE,
        )
        risks = state.get("risks_detected", [])
        assert any("missed" in r.lower() for r in risks)

    def test_cibil_below_600_for_distressed(self):
        state = run_agent(
            user_id="test-user-distressed",
            profile_override=DISTRESSED_OVERRIDE,
        )
        assert state["metrics"].estimated_cibil_score < 600


class TestUserIsolation:
    def test_thread_id_scoped_to_user(self):
        """run_agent with user_id A must not produce a thread_id starting with user_id B."""
        state_a = run_agent(user_id="user-A", profile_override=HEALTHY_OVERRIDE)
        assert state_a.get("thread_id", "").startswith("user-A:")

    def test_wrong_thread_id_raises(self):
        """Supplying a thread_id for a different user must raise ValueError."""
        with pytest.raises(ValueError, match="mismatch"):
            run_agent(
                user_id="user-A",
                profile_override=HEALTHY_OVERRIDE,
                thread_id="user-B:some-uuid",
            )

    def test_two_users_have_separate_thread_ids(self):
        state_a = run_agent(user_id="user-isolate-A", profile_override=HEALTHY_OVERRIDE)
        state_b = run_agent(user_id="user-isolate-B", profile_override=HEALTHY_OVERRIDE)
        assert state_a.get("thread_id") != state_b.get("thread_id")
        assert state_a.get("thread_id", "").startswith("user-isolate-A:")
        assert state_b.get("thread_id", "").startswith("user-isolate-B:")


class TestMissingData:
    def test_zero_income_produces_warning_not_crash(self):
        state = run_agent(
            user_id="test-user-nodata",
            profile_override={
                "monthly_income": 0,
                "credit_limit": 0,
                "outstanding_balance": 0,
            },
        )
        # Graph must complete even with empty profile
        assert state is not None
        assert "missing_fields" in state
        assert "monthly_income" in state["missing_fields"]

    def test_no_override_no_db_uses_fallback_profile(self):
        """Without DB connection or override, graph should not raise — uses fallback."""
        # In test environment Supabase is not live; node_load_profile will use fallback
        state = run_agent(user_id="test-user-nodb")
        # Must not crash
        assert state is not None
