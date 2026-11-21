"""
tests/unit/test_modular_nodes.py — Unit tests for the modular LangGraph nodes:
  - node_load_profile
  - node_validate_data
  - node_run_analysis
  - node_detect_risks
"""
import os
import sys
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

import pytest
from app.models.schemas import DebtAccount, ExpenseBreakdown, ProfileData
from app.nodes.detect_risks import node_detect_risks
from app.nodes.load_profile import node_load_profile
from app.nodes.run_analysis import node_run_analysis
from app.nodes.validate_data import node_validate_data
from app.state import AgentState


def test_node_load_profile_with_enriched_override():
    state: AgentState = {
        "user_id": "test-user-001",
        "profile_override": {
            "name": "Aakash Patel",
            "monthlyIncome": 120_000,
            "creditLimit": 300_000,
            "outstandingBalance": 45_000,
            "expenses": {
                "housing": 25_000,
                "food": 15_000,
                "transportation": 5_000,
                "utilities": 4_000,
                "healthcare": 2_000,
                "other": 8_000,
            },
            "debt_accounts": [
                {
                    "account_id": "card-1",
                    "name": "HDFC Infinia",
                    "debt_type": "credit_card",
                    "balance": 45_000,
                    "min_payment": 2_500,
                    "apr": 42.0,
                    "credit_limit": 300_000,
                }
            ],
        },
    }
    loaded = node_load_profile(state)
    assert loaded["profile"] is not None
    p = loaded["profile"]
    assert p.full_name == "Aakash Patel"
    assert p.monthly_income == 120_000.0
    assert p.expenses is not None
    assert p.expenses.housing == 25_000.0
    assert p.debt_accounts is not None
    assert len(p.debt_accounts) == 1
    assert p.debt_accounts[0].apr == 42.0


def test_node_validate_data_sanitization_and_warnings():
    profile = ProfileData(
        id="user-invalid",
        monthly_income=-10_000,
        credit_limit=-50_000,
        outstanding_balance=-10_000,
        expenses=ExpenseBreakdown(housing=-5_000, food=10_000),
        debt_accounts=[
            DebtAccount(account_id="d1", balance=-2_000, min_payment=-500, apr=150.0),  # invalid APR > 100
        ],
    )
    res = node_validate_data({"profile": profile})
    assert res["profile"].monthly_income == 0.0
    assert res["profile"].credit_limit == 0.0
    assert res["profile"].outstanding_balance == 0.0
    # Expense negative housing clamped
    assert res["profile"].expenses.housing == 0.0
    # Invalid APR > 100 cleared to None
    assert res["profile"].debt_accounts[0].apr is None
    assert any("invalid APR" in w for w in res["validation_warnings"])


def test_node_run_analysis_with_structured_profile():
    profile = ProfileData(
        id="user-analysis",
        monthly_income=100_000,
        credit_limit=200_000,
        outstanding_balance=30_000,
        expenses=ExpenseBreakdown(
            housing=25_000,
            food=15_000,
            transportation=5_000,
            utilities=3_000,
            other=7_000,
        ),
        debt_accounts=[
            DebtAccount(
                account_id="cc-1",
                name="Axis Ace",
                debt_type="credit_card",
                balance=30_000,
                min_payment=2_000,
                apr=38.0,
                credit_limit=200_000,
            ),
            DebtAccount(
                account_id="car-1",
                name="SBI Car Loan",
                debt_type="auto_loan",
                balance=400_000,
                min_payment=12_000,
                apr=9.5,
            ),
        ],
    )
    state: AgentState = {
        "user_id": "user-analysis",
        "thread_id": "user-analysis:test-thread",
        "profile": profile,
    }
    analysis_res = node_run_analysis(state)
    assert "metrics" in analysis_res
    m = analysis_res["metrics"]
    assert m.dti is not None
    assert m.dti.is_available is True
    # 2,000 + 12,000 = 14,000 / 100,000 = 14.0%
    assert m.dti.dti_pct == 14.0
    assert m.dti.status == "Excellent"

    # Cash flow: 100k - (48k essential + 7k other + 14k debt) = 31k surplus
    assert m.cash_flow is not None
    assert m.cash_flow.is_available is True
    assert m.cash_flow.net_disposable_income == 31_000.0
    assert m.cash_flow.status == "Surplus"

    # Repayment schedule: Avalanche prioritizes Axis Ace (38% APR) over Car Loan (9.5%)
    assert m.repayment_plan_avalanche is not None
    assert m.repayment_plan_avalanche.priority_account_id == "cc-1"

    # Node detect risks check
    state["metrics"] = m
    risk_res = node_detect_risks(state)
    assert "risks_detected" in risk_res
