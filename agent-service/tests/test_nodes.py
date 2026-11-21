import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import pytest
from state import AgentState
from schemas import ProfileData
from nodes import (
    node_load_profile,
    node_validate_data,
    node_run_calculators,
    node_detect_risks,
    node_validate_response,
)


def test_node_load_profile_with_override():
    state: AgentState = {
        "user_id": "user-123",
        "profile_override": {
            "name": "Ananya Verma",
            "monthlyIncome": 85000,
            "creditLimit": 150000,
            "outstandingBalance": 30000,
            "creditCards": 2,
            "missedPayments": 0,
            "hardEnquiries": 1,
        }
    }
    result = node_load_profile(state)
    assert result["profile"] is not None
    assert result["profile"].monthly_income == 85000
    assert result["profile"].full_name == "Ananya Verma"


def test_node_validate_data_sanitizes_negatives():
    profile = ProfileData(
        id="user-neg",
        monthly_income=-5000,
        credit_limit=-1000,
        outstanding_balance=-200,
    )
    result = node_validate_data({"profile": profile})
    assert result["profile"].monthly_income == 0.0
    assert result["profile"].credit_limit == 0.0
    assert result["profile"].outstanding_balance == 0.0


def test_node_detect_risks_flags_high_utilization():
    state: AgentState = {
        "user_id": "user-risk",
        "profile_override": {
            "monthlyIncome": 50000,
            "creditLimit": 100000,
            "outstandingBalance": 75000,  # 75% utilization
            "missedPayments": 2,
            "hardEnquiries": 4,
        }
    }
    state.update(node_load_profile(state))
    state.update(node_validate_data(state))
    state.update(node_run_calculators(state))
    risks_result = node_detect_risks(state)

    risks = risks_result["risks_detected"]
    assert any("utilization" in r.lower() for r in risks)
    assert any("missed payments" in r.lower() for r in risks)
    assert any("enquiry" in r.lower() for r in risks)
