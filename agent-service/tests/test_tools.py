import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import pytest
from schemas import ProfileData
from tools import (
    calculate_utilization,
    calculate_debt_ratio,
    calculate_payment_history,
    calculate_credit_age,
    calculate_credit_mix,
    calculate_hard_enquiries,
    calculate_recommended_payment,
    calculate_financial_metrics,
)


def test_calculate_utilization():
    pct, status = calculate_utilization(credit_limit=100000, outstanding_balance=25000)
    assert pct == 25.0
    assert status == "Good"

    pct_zero, status_zero = calculate_utilization(credit_limit=0, outstanding_balance=0)
    assert pct_zero == 0.0
    assert status_zero == "Good"

    pct_high, status_high = calculate_utilization(credit_limit=50000, outstanding_balance=40000)
    assert pct_high == 80.0
    assert status_high == "Poor"


def test_calculate_debt_ratio():
    ratio, status = calculate_debt_ratio(monthly_income=100000, outstanding_balance=15000)
    assert ratio == 15.0
    assert status == "Excellent"

    ratio_zero, _ = calculate_debt_ratio(monthly_income=0, outstanding_balance=5000)
    assert ratio_zero == 0.0


def test_calculate_payment_history():
    score, status = calculate_payment_history(missed_payments=0)
    assert score == 100.0
    assert status == "Excellent"

    score_1, status_1 = calculate_payment_history(missed_payments=1)
    assert score_1 == 80.0
    assert status_1 == "Good"

    score_many, status_many = calculate_payment_history(missed_payments=6)
    assert score_many == 0.0
    assert status_many == "Poor"


def test_calculate_recommended_payment():
    rec = calculate_recommended_payment(credit_limit=100000, outstanding_balance=50000, target_utilization=30.0)
    # Target balance is 30,000. Outstanding is 50,000. Rec payment = 20,000.
    assert rec == 20000.0

    rec_low = calculate_recommended_payment(credit_limit=100000, outstanding_balance=20000, target_utilization=30.0)
    assert rec_low == 0.0


def test_calculate_financial_metrics_healthy():
    profile = ProfileData(
        id="test-user-1",
        full_name="Rajesh Sharma",
        monthly_income=120000,
        credit_limit=200000,
        outstanding_balance=20000,  # 10% utilization
        credit_cards=2,
        active_loans="Home Loan",
        missed_payments=0,
        credit_enquiries=1,
    )
    metrics = calculate_financial_metrics(profile)
    assert metrics.utilization_pct == 10.0
    assert metrics.payment_score == 100.0
    assert metrics.overall_health_score >= 80.0
    assert 750 <= metrics.estimated_cibil_score <= 900
    assert metrics.loan_readiness_pct >= 70.0


def test_calculate_financial_metrics_distressed():
    profile = ProfileData(
        id="test-user-2",
        full_name="Distressed User",
        monthly_income=30000,
        credit_limit=50000,
        outstanding_balance=45000,  # 90% utilization
        credit_cards=1,
        active_loans="Personal Loan",
        missed_payments=3,
        credit_enquiries=6,
    )
    metrics = calculate_financial_metrics(profile)
    assert metrics.utilization_pct == 90.0
    assert metrics.payment_score == 40.0
    assert metrics.overall_health_score < 60.0
    assert metrics.estimated_cibil_score < 650
    assert metrics.hard_enquiries_status == "Fair" or metrics.hard_enquiries_status == "Poor"
