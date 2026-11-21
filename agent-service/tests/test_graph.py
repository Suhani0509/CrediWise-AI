import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import pytest
from graph import run_credit_coach_agent


def test_full_graph_execution_with_override():
    user_id = "test-agent-flow-user"
    override = {
        "full_name": "Priya Nair",
        "monthly_income": 95000,
        "credit_limit": 180000,
        "outstanding_balance": 36000,  # 20% utilization
        "credit_cards": 2,
        "active_loans": "Car Loan",
        "missed_payments": 0,
        "credit_enquiries": 1,
    }

    final_state = run_credit_coach_agent(user_id=user_id, profile_override=override)

    assert final_state is not None
    assert final_state["profile"].full_name == "Priya Nair"
    assert final_state["metrics"] is not None
    assert final_state["metrics"].utilization_pct == 20.0
    assert final_state["metrics"].estimated_cibil_score >= 700

    # Ensure coaching output generated (either via LLM or fallback)
    assert final_state["llm_output"] is not None
    assert len(final_state["llm_output"].recommendations) > 0
    assert len(final_state["llm_output"].weekly_plan) > 0
    assert len(final_state["llm_output"].summary) > 0
