import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import uuid
import pytest
from unittest.mock import MagicMock

import llm as llm_module
import supabase_client as sb_module
from config import settings
from graph import run_credit_coach_agent
from schemas import ProfileData
from tools import calculate_financial_metrics


@pytest.fixture
def isolated_root_graph(monkeypatch):
    """Isolates graph tests from external Supabase writes and OpenRouter billing."""
    monkeypatch.setattr(sb_module, "get_supabase_client", lambda: None)
    monkeypatch.setattr(settings, "OPENROUTER_API_KEY", "")
    yield


def test_full_graph_execution_with_override(isolated_root_graph):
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

    # Ensure coaching output generated with non-empty profile-specific recommendations
    llm_out = final_state["llm_output"]
    assert llm_out is not None
    assert len(llm_out.recommendations) > 0
    assert any("20.0%" in r or "Car Loan" in r for r in llm_out.recommendations)
    assert len(llm_out.weekly_plan) > 0
    assert len(llm_out.summary) > 0


def test_fallback_on_openrouter_402_error(monkeypatch):
    """When OpenRouter raises HTTP 402 / billing failure, deterministic fallback returns useful advice."""
    fake_client = MagicMock()
    fake_client.chat.completions.create.side_effect = RuntimeError("Error code: 402 - Insufficient credits")
    monkeypatch.setattr(llm_module, "get_openai_client", lambda: fake_client)

    profile = ProfileData(
        id="user-402",
        full_name="Aarav Mehta",
        monthly_income=80000,
        credit_limit=100000,
        outstanding_balance=15000,
        credit_cards=2,
        active_loans="None",
        missed_payments=0,
        credit_enquiries=0,
    )
    metrics = calculate_financial_metrics(profile)
    out = llm_module.call_llm_coach(profile, metrics)

    assert len(out.recommendations) >= 1
    assert "15.0%" in out.recommendations[0]
    assert len(out.weekly_plan) == 4


def test_financial_analysis_persistence_aligns_with_live_schema(monkeypatch):
    """Verifies payload matches live public.financial_analysis columns (no credit_score column)."""
    valid_uid = str(uuid.uuid4())
    mock_client = MagicMock()

    # Case 1: Insert when no prior row exists
    empty_resp = MagicMock()
    empty_resp.data = []
    insert_resp = MagicMock()
    insert_resp.data = [{"id": "row-1"}]
    mock_client.table.return_value.select.return_value.eq.return_value.order.return_value.limit.return_value.execute.return_value = empty_resp
    mock_client.table.return_value.insert.return_value.execute.return_value = insert_resp

    monkeypatch.setattr(sb_module, "get_supabase_client", lambda: mock_client)

    ok = sb_module.save_financial_analysis(
        valid_uid,
        {
            "credit_health": 86.0,
            "predicted_score": 816,
            "loan_readiness": 79.0,
            "utilization": 20.0,
            "health": "Strong Financial Health",
            "recommendations": ["Keep utilization under 30%."],
        },
    )
    assert ok is True
    inserted_payload = mock_client.table.return_value.insert.call_args[0][0]
    assert set(inserted_payload.keys()) == {
        "user_id",
        "credit_health",
        "predicted_score",
        "loan_readiness",
        "analysis",
    }
    assert "credit_score" not in inserted_payload
    assert inserted_payload["predicted_score"] == 816.0
    assert inserted_payload["analysis"]["recommendations"] == ["Keep utilization under 30%."]

    # Case 2: Error is NOT swallowed (returns False)
    mock_client.table.return_value.insert.return_value.execute.side_effect = RuntimeError("DB failure")
    ok_fail = sb_module.save_financial_analysis(valid_uid, {"credit_health": 80.0, "predicted_score": 780})
    assert ok_fail is False
