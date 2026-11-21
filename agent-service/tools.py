import math
from typing import Dict, Any, Tuple
from schemas import ProfileData, FinancialMetrics


def calculate_utilization(credit_limit: float, outstanding_balance: float) -> Tuple[float, str]:
    """Calculates credit card utilization percentage and status category."""
    if credit_limit <= 0:
        return 0.0, "Good"

    pct = round((outstanding_balance / credit_limit) * 100.0, 2)
    if pct <= 10.0:
        status = "Excellent"
    elif pct <= 30.0:
        status = "Good"
    elif pct <= 50.0:
        status = "Fair"
    else:
        status = "Poor"

    return pct, status


def calculate_debt_ratio(monthly_income: float, outstanding_balance: float) -> Tuple[float, str]:
    """Calculates debt-to-income ratio and status category."""
    if monthly_income <= 0:
        return 0.0, "Poor" if outstanding_balance > 0 else "Good"

    ratio = round((outstanding_balance / monthly_income) * 100.0, 2)
    if ratio <= 20.0:
        status = "Excellent"
    elif ratio <= 35.0:
        status = "Good"
    elif ratio <= 50.0:
        status = "Fair"
    else:
        status = "Poor"

    return ratio, status


def calculate_payment_history(missed_payments: int) -> Tuple[float, str]:
    """Calculates payment history score (0-100) and status."""
    score = max(0.0, 100.0 - (missed_payments * 20.0))
    if score >= 95.0:
        status = "Excellent"
    elif score >= 80.0:
        status = "Good"
    elif score >= 60.0:
        status = "Fair"
    else:
        status = "Poor"
    return score, status


def calculate_credit_age(estimated_score: float) -> Tuple[float, str]:
    """Estimates average credit age in years based on overall credit behavior."""
    if estimated_score >= 85.0:
        age = 8.0
    elif estimated_score >= 70.0:
        age = 6.0
    elif estimated_score >= 55.0:
        age = 4.0
    else:
        age = 2.0

    if age >= 8.0:
        status = "Excellent"
    elif age >= 5.0:
        status = "Good"
    elif age >= 2.0:
        status = "Fair"
    else:
        status = "Poor"

    return age, status


def calculate_credit_mix(credit_cards: int, active_loans: str) -> float:
    """Calculates credit mix score (0-100)."""
    has_unsecured = credit_cards > 0
    has_active_loan = bool(active_loans and active_loans.strip().lower() != "none")

    if has_unsecured and has_active_loan:
        return 100.0
    elif has_unsecured or has_active_loan:
        return 70.0
    else:
        return 40.0


def calculate_hard_enquiries(enquiries: int) -> str:
    """Evaluates hard credit enquiries impact."""
    if enquiries <= 2:
        return "Excellent"
    elif enquiries <= 4:
        return "Good"
    elif enquiries <= 6:
        return "Fair"
    else:
        return "Poor"


def calculate_recommended_payment(credit_limit: float, outstanding_balance: float, target_utilization: float = 30.0) -> float:
    """Calculates payment needed to bring utilization down to target_utilization%."""
    if credit_limit <= 0:
        return 0.0
    target_balance = (target_utilization / 100.0) * credit_limit
    return round(max(0.0, outstanding_balance - target_balance), 2)


def calculate_financial_metrics(profile: ProfileData) -> FinancialMetrics:
    """
    Computes all financial metrics and composite scores using the 6-factor model:
    - Payment History: 35%
    - Credit Utilization: 30%
    - Debt Ratio: 15%
    - Credit Age: 10%
    - Credit Mix: 10%
    With penalties for hard inquiries.
    """
    utilization_pct, util_status = calculate_utilization(
        profile.credit_limit, profile.outstanding_balance
    )
    debt_ratio_pct, debt_status = calculate_debt_ratio(
        profile.monthly_income, profile.outstanding_balance
    )
    payment_score, payment_status = calculate_payment_history(
        profile.missed_payments
    )

    # Utilization component score (0-100)
    if utilization_pct <= 10.0:
        util_score = 100.0
    elif utilization_pct <= 30.0:
        util_score = 90.0
    elif utilization_pct <= 50.0:
        util_score = 65.0
    elif utilization_pct <= 75.0:
        util_score = 40.0
    else:
        util_score = 20.0

    # Debt ratio score (0-100)
    if debt_ratio_pct <= 20.0:
        debt_score = 100.0
    elif debt_ratio_pct <= 35.0:
        debt_score = 80.0
    elif debt_ratio_pct <= 50.0:
        debt_score = 60.0
    else:
        debt_score = 30.0

    mix_score = calculate_credit_mix(profile.credit_cards, profile.active_loans or "None")

    # Preliminary health score before age adjustment
    preliminary_score = (payment_score * 0.40) + (util_score * 0.35) + (debt_score * 0.25)
    credit_age_years, age_status = calculate_credit_age(preliminary_score)

    age_score = min(100.0, (credit_age_years / 8.0) * 100.0)

    # Full weighted composite score (0-100)
    composite = (
        (payment_score * 0.35)
        + (util_score * 0.30)
        + (debt_score * 0.15)
        + (age_score * 0.10)
        + (mix_score * 0.10)
    )

    # Penalty for excessive enquiries (> 2)
    enquiry_penalty = max(0, profile.credit_enquiries - 2) * 3.0
    composite = max(20.0, min(100.0, composite - enquiry_penalty))

    # CIBIL Score range is 300 to 900 (span of 600)
    estimated_cibil = int(round(300 + (composite / 100.0) * 600))
    estimated_cibil = max(300, min(900, estimated_cibil))

    # Loan readiness
    loan_readiness = max(0.0, min(100.0, composite - (utilization_pct / 3.0)))

    hard_enq_status = calculate_hard_enquiries(profile.credit_enquiries)
    rec_payment = calculate_recommended_payment(profile.credit_limit, profile.outstanding_balance)

    return FinancialMetrics(
        utilization_pct=utilization_pct,
        utilization_status=util_status,
        debt_ratio_pct=debt_ratio_pct,
        debt_ratio_status=debt_status,
        payment_score=payment_score,
        payment_status=payment_status,
        credit_age_years=credit_age_years,
        credit_age_status=age_status,
        credit_mix_score=mix_score,
        hard_enquiries_status=hard_enq_status,
        overall_health_score=round(composite, 2),
        estimated_cibil_score=estimated_cibil,
        loan_readiness_pct=round(loan_readiness, 2),
        recommended_payment=rec_payment,
    )
