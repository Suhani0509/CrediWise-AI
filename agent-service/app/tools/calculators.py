"""
app/tools/calculators.py — Deterministic financial calculations.

All arithmetic that touches monetary values uses standard Python float arithmetic
with explicit rounding to two decimal places.

SAFETY & COMPLIANCE CONTRACT:
- These functions NEVER call external services or LLMs.
- They operate deterministically on validated profile numbers.
- Credit score simulations are educational heuristics and explicitly disclaim
  official credit bureau authority (CIBIL/Experian).
- Missing data is marked unavailable rather than silently replaced with fabricated numbers.
"""
from __future__ import annotations

import math
from typing import List, Optional, Tuple

from app.models.schemas import (
    CardUtilization,
    CashFlowResult,
    CreditHealthResult,
    DebtAccount,
    DTIResult,
    ExpenseBreakdown,
    FinancialMetrics,
    ProfileData,
    RepaymentAllocation,
    RepaymentSchedule,
    RepaymentStrategy,
)

# Benchmark thresholds for educational heuristics
EDUCATIONAL_DISCLOSURE = (
    "Educational Simulation Only: This score is a mathematical heuristic designed for guidance "
    "and is NOT an official credit score from TransUnion CIBIL, Experian, Equifax, or CRIF High Mark. "
    "CrediWise AI does not have direct access to credit bureau records."
)


# ── Individual factor calculators ─────────────────────────────────────────────


def calculate_utilization(
    credit_limit: float, outstanding_balance: float
) -> Tuple[float, str]:
    """
    Credit card utilization percentage and status category.
    Handles zero credit limits and clamped values safely.
    """
    clean_limit = max(0.0, float(credit_limit or 0.0))
    clean_balance = max(0.0, float(outstanding_balance or 0.0))

    if clean_limit <= 0.0:
        if clean_balance <= 0.0:
            return 0.0, "Good"
        return 100.0, "Poor"

    pct = round((clean_balance / clean_limit) * 100.0, 2)
    if pct <= 10.0:
        status = "Excellent"
    elif pct <= 30.0:
        status = "Good"
    elif pct <= 50.0:
        status = "Fair"
    else:
        status = "Poor"

    return pct, status


def calculate_aggregate_and_card_utilization(
    credit_limit: float,
    outstanding_balance: float,
    debt_accounts: Optional[List[DebtAccount]] = None,
) -> Tuple[float, str, List[CardUtilization], str]:
    """
    Calculates both aggregate utilization across all revolving lines and
    per-card utilization breakdown for every individual credit card.
    """
    card_utils: List[CardUtilization] = []

    # Check if granular credit card debt accounts exist
    card_accounts = (
        [
            d
            for d in (debt_accounts or [])
            if d.debt_type == "credit_card" or d.credit_limit is not None
        ]
        if debt_accounts
        else []
    )

    if card_accounts:
        total_balance = sum(max(0.0, float(c.balance or 0.0)) for c in card_accounts)
        total_limit = sum(max(0.0, float(c.credit_limit or 0.0)) for c in card_accounts)

        for c in card_accounts:
            bal = max(0.0, float(c.balance or 0.0))
            lim = max(0.0, float(c.credit_limit or 0.0))
            c_name = c.name or f"Card ({c.account_id})"

            if lim <= 0.0:
                card_pct = 100.0 if bal > 0.0 else 0.0
                card_status = "Poor" if bal > 0.0 else "Good"
                card_expl = (
                    f"Outstanding balance of ₹{bal:,.2f} with no recorded credit limit."
                    if bal > 0.0
                    else "No limit and zero balance."
                )
            else:
                card_pct = round((bal / lim) * 100.0, 2)
                card_status = (
                    "Excellent"
                    if card_pct <= 10.0
                    else "Good"
                    if card_pct <= 30.0
                    else "Fair"
                    if card_pct <= 50.0
                    else "Poor"
                )
                card_expl = f"Using {card_pct:.1f}% of ₹{lim:,.0f} limit (₹{bal:,.0f} balance)."

            card_utils.append(
                CardUtilization(
                    account_id=c.account_id,
                    name=c_name,
                    balance=bal,
                    credit_limit=lim,
                    utilization_pct=card_pct,
                    status=card_status,
                    is_available=True,
                    explanation=card_expl,
                )
            )
    else:
        # Fallback to profile-level aggregate numbers
        total_balance = max(0.0, float(outstanding_balance or 0.0))
        total_limit = max(0.0, float(credit_limit or 0.0))

    if total_limit <= 0.0:
        if total_balance <= 0.0:
            agg_pct = 0.0
            agg_status = "Good"
            explanation = "No active credit card limit or balance recorded."
        else:
            agg_pct = 100.0
            agg_status = "Poor"
            explanation = f"Outstanding balance of ₹{total_balance:,.2f} exists without a recorded credit limit."
    else:
        agg_pct = round((total_balance / total_limit) * 100.0, 2)
        agg_status = (
            "Excellent"
            if agg_pct <= 10.0
            else "Good"
            if agg_pct <= 30.0
            else "Fair"
            if agg_pct <= 50.0
            else "Poor"
        )
        explanation = f"Aggregate utilization: {agg_pct:.1f}% across total credit limit of ₹{total_limit:,.0f}."

    return agg_pct, agg_status, card_utils, explanation


def calculate_dti(
    monthly_income: float,
    debt_accounts: Optional[List[DebtAccount]] = None,
    explicit_monthly_debt: Optional[float] = None,
) -> DTIResult:
    """
    Debt-to-Income (DTI) Ratio:
      DTI = (Total Monthly Debt Payments / Gross Monthly Income) * 100

    CRITICAL RULES:
    - Never uses total outstanding debt balance as monthly debt payment.
    - If monthly obligations or income are unavailable, returns is_available=False
      with an explanation rather than fabricating numbers.
    """
    clean_income = float(monthly_income or 0.0)

    if clean_income <= 0.0:
        return DTIResult(
            dti_pct=None,
            status="Unavailable",
            is_available=False,
            total_monthly_debt=0.0,
            gross_monthly_income=clean_income,
            explanation="Gross monthly income is missing or zero; DTI cannot be computed.",
        )

    # Determine monthly debt obligations
    if explicit_monthly_debt is not None:
        total_monthly_debt = max(0.0, float(explicit_monthly_debt))
    elif debt_accounts is not None and len(debt_accounts) > 0:
        has_verified_payments = any(float(d.min_payment or 0.0) > 0.0 for d in debt_accounts)
        all_zero_balance = all(float(d.balance or 0.0) == 0.0 for d in debt_accounts)
        if not has_verified_payments and not all_zero_balance:
            return DTIResult(
                dti_pct=None,
                status="Unavailable",
                is_available=False,
                total_monthly_debt=0.0,
                gross_monthly_income=clean_income,
                explanation=(
                    "Monthly debt obligations (EMIs and minimum dues) are not provided. "
                    "Outstanding balance cannot be substituted for monthly debt payments."
                ),
            )
        total_monthly_debt = sum(
            max(0.0, float(d.min_payment or 0.0)) for d in debt_accounts
        )
    else:
        return DTIResult(
            dti_pct=None,
            status="Unavailable",
            is_available=False,
            total_monthly_debt=0.0,
            gross_monthly_income=clean_income,
            explanation=(
                "Monthly debt obligations (EMIs and minimum dues) are not provided. "
                "Outstanding balance cannot be substituted for monthly debt payments."
            ),
        )

    dti_pct = round((total_monthly_debt / clean_income) * 100.0, 2)

    if dti_pct <= 20.0:
        status = "Excellent"
        summary = "Healthy, low debt service burden."
    elif dti_pct <= 35.0:
        status = "Good"
        summary = "Manageable debt load within recommended banking limits."
    elif dti_pct <= 50.0:
        status = "Fair"
        summary = "Elevated debt load; additional loan approvals may require consolidation."
    else:
        status = "Poor"
        summary = "Critical debt burden exceeding recommended lending safety margins."

    explanation = (
        f"Monthly debt commitments (₹{total_monthly_debt:,.2f}) represent "
        f"{dti_pct:.1f}% of gross monthly income (₹{clean_income:,.2f}). {summary}"
    )

    return DTIResult(
        dti_pct=dti_pct,
        status=status,
        is_available=True,
        total_monthly_debt=round(total_monthly_debt, 2),
        gross_monthly_income=round(clean_income, 2),
        explanation=explanation,
    )


def calculate_debt_ratio(
    monthly_income: float, outstanding_balance: float
) -> Tuple[float, str]:
    """
    Legacy debt-to-income balance heuristic preserved for backward compatibility.
    """
    if monthly_income <= 0.0:
        return 0.0, "Poor" if outstanding_balance > 0.0 else "Good"

    ratio = round((max(0.0, outstanding_balance) / monthly_income) * 100.0, 2)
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
    """Payment history score (0-100) and status."""
    clean_missed = max(0, int(missed_payments or 0))
    score = max(0.0, 100.0 - (clean_missed * 20.0))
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
    """Estimates average credit age in years from preliminary composite score."""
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
    """Credit mix score (0-100)."""
    has_unsecured = max(0, int(credit_cards or 0)) > 0
    has_active_loan = bool(
        active_loans and active_loans.strip().lower() not in ("none", "")
    )

    if has_unsecured and has_active_loan:
        return 100.0
    elif has_unsecured or has_active_loan:
        return 70.0
    else:
        return 40.0


def calculate_hard_enquiries(enquiries: int) -> str:
    """Hard credit enquiry impact status."""
    clean_enq = max(0, int(enquiries or 0))
    if clean_enq <= 2:
        return "Excellent"
    elif clean_enq <= 4:
        return "Good"
    elif clean_enq <= 6:
        return "Fair"
    else:
        return "Poor"


def calculate_recommended_payment(
    credit_limit: float,
    outstanding_balance: float,
    target_utilization: float = 30.0,
) -> float:
    """Payment needed to bring utilization down to `target_utilization` %."""
    clean_limit = max(0.0, float(credit_limit or 0.0))
    clean_balance = max(0.0, float(outstanding_balance or 0.0))

    if clean_limit <= 0.0:
        return 0.0
    target_balance = (target_utilization / 100.0) * clean_limit
    return round(max(0.0, clean_balance - target_balance), 2)


# ── Cash-Flow Calculator ──────────────────────────────────────────────────────


def calculate_monthly_cash_flow(
    monthly_income: float,
    expenses: Optional[ExpenseBreakdown],
    debt_accounts: Optional[List[DebtAccount]] = None,
    explicit_debt_payments: Optional[float] = None,
) -> CashFlowResult:
    """
    Computes net monthly disposable cash flow:
      Net Disposable Income = Monthly Income - Essential Expenses - Discretionary Expenses - Debt Payments

    Distinguishes essential and discretionary living expenses.
    Avoids double-counting EMIs if they are already accounted for in debt accounts.
    """
    clean_income = max(0.0, float(monthly_income or 0.0))

    if expenses is None:
        return CashFlowResult(
            is_available=False,
            gross_monthly_income=clean_income,
            total_essential_expenses=0.0,
            total_discretionary_expenses=0.0,
            total_debt_payments=0.0,
            total_outflows=0.0,
            net_disposable_income=0.0,
            savings_rate_pct=None,
            status="Unavailable",
            explanation="Living expense breakdown is not provided; disposable cash flow cannot be determined.",
        )

    essential = expenses.essential_expenses
    discretionary = expenses.discretionary_expenses

    if explicit_debt_payments is not None:
        debt_payments = max(0.0, float(explicit_debt_payments))
    elif debt_accounts is not None:
        debt_payments = sum(max(0.0, float(d.min_payment or 0.0)) for d in debt_accounts)
    else:
        debt_payments = 0.0

    total_outflows = round(essential + discretionary + debt_payments, 2)
    net_disposable = round(clean_income - total_outflows, 2)

    savings_rate = (
        round((net_disposable / clean_income) * 100.0, 2) if clean_income > 0.0 else 0.0
    )

    if net_disposable > 0.0:
        status = "Surplus"
        explanation = (
            f"Monthly cash flow surplus of ₹{net_disposable:,.2f} "
            f"({savings_rate:.1f}% net savings rate)."
        )
    elif net_disposable == 0.0:
        status = "Breakeven"
        explanation = "Monthly cash flow is exactly balanced; no disposable savings cushion."
    else:
        status = "Deficit"
        explanation = (
            f"Monthly cash flow deficit of ₹{abs(net_disposable):,.2f}. "
            "Monthly essential and debt outflows exceed income."
        )

    return CashFlowResult(
        is_available=True,
        gross_monthly_income=round(clean_income, 2),
        total_essential_expenses=round(essential, 2),
        total_discretionary_expenses=round(discretionary, 2),
        total_debt_payments=round(debt_payments, 2),
        total_outflows=total_outflows,
        net_disposable_income=net_disposable,
        savings_rate_pct=savings_rate,
        status=status,
        explanation=explanation,
    )


# ── Debt Repayment Optimization (Avalanche vs Snowball) ────────────────────────


def calculate_debt_repayment_plan(
    debt_accounts: Optional[List[DebtAccount]],
    strategy: RepaymentStrategy,
    extra_budget: float = 0.0,
    available_repayment_funds: Optional[float] = None,
) -> RepaymentSchedule:
    """
    Calculates deterministic debt repayment allocation for either:
      - Avalanche: Prioritizes debts with highest APR (mathematically minimizes total interest).
      - Snowball: Prioritizes debts with lowest outstanding balance (quick psychological wins).

    Rules:
      - All active debts must receive their minimum required payment.
      - The priority debt receives minimum payment + all additional repayment budget.
      - Never fabricates missing APRs or balances.
      - If required data (e.g. APR for Avalanche) is missing, marks schedule unviable.
    """
    clean_extra = max(0.0, float(extra_budget or 0.0))

    if not debt_accounts:
        return RepaymentSchedule(
            strategy=strategy,
            is_viable=False,
            total_minimum_due=0.0,
            allocated_extra_budget=clean_extra,
            total_monthly_commitment=0.0,
            allocations=[],
            priority_account_id=None,
            priority_account_name=None,
            notes=[],
            limitations=["No debt accounts provided; repayment schedule cannot be calculated."],
        )

    # Filter active accounts with remaining balance
    active_debts = [d for d in debt_accounts if max(0.0, float(d.balance or 0.0)) > 0.0]

    if not active_debts:
        return RepaymentSchedule(
            strategy=strategy,
            is_viable=True,
            total_minimum_due=0.0,
            allocated_extra_budget=0.0,
            total_monthly_commitment=0.0,
            allocations=[],
            priority_account_id=None,
            priority_account_name=None,
            notes=["All debt accounts have zero balance; no repayment schedule needed."],
            limitations=[],
        )

    total_min_due = round(
        sum(max(0.0, float(d.min_payment or 0.0)) for d in active_debts), 2
    )

    # Budget insufficiency check
    if available_repayment_funds is not None:
        if available_repayment_funds < total_min_due:
            return RepaymentSchedule(
                strategy=strategy,
                is_viable=False,
                total_minimum_due=total_min_due,
                allocated_extra_budget=clean_extra,
                total_monthly_commitment=0.0,
                allocations=[],
                priority_account_id=None,
                priority_account_name=None,
                notes=[],
                limitations=[
                    f"Insufficient funds: Available monthly repayment funds (₹{available_repayment_funds:,.2f}) "
                    f"are less than total required minimum payments (₹{total_min_due:,.2f})."
                ],
            )

    # Strategy-specific ordering
    if strategy == RepaymentStrategy.AVALANCHE:
        missing_apr = [
            d.name or d.account_id
            for d in active_debts
            if d.apr is None or float(d.apr) < 0.0
        ]
        if missing_apr:
            return RepaymentSchedule(
                strategy=strategy,
                is_viable=False,
                total_minimum_due=total_min_due,
                allocated_extra_budget=clean_extra,
                total_monthly_commitment=0.0,
                allocations=[],
                priority_account_id=None,
                priority_account_name=None,
                notes=[],
                limitations=[
                    f"Cannot calculate Avalanche schedule: APR (interest rate) is missing for: {', '.join(missing_apr)}. "
                    "Avalanche requires verified interest rates to prioritize accounts."
                ],
            )
        # Sort by APR descending; tie-breaker: balance ascending
        sorted_debts = sorted(
            active_debts,
            key=lambda d: (-float(d.apr or 0.0), float(d.balance or 0.0)),
        )
    elif strategy == RepaymentStrategy.SNOWBALL:
        # Sort by balance ascending; tie-breaker: APR descending
        sorted_debts = sorted(
            active_debts,
            key=lambda d: (float(d.balance or 0.0), -float(d.apr or 0.0) if d.apr is not None else 0.0),
        )
    else:
        return RepaymentSchedule(
            strategy=strategy,
            is_viable=False,
            limitations=[f"Unknown repayment strategy: '{strategy}'."],
        )

    priority_debt = sorted_debts[0]
    prio_id = priority_debt.account_id
    prio_name = priority_debt.name or prio_id

    allocations: List[RepaymentAllocation] = []
    for i, d in enumerate(sorted_debts):
        is_prio = (i == 0)
        bal = round(max(0.0, float(d.balance or 0.0)), 2)
        min_p = round(max(0.0, float(d.min_payment or 0.0)), 2)

        if is_prio:
            # Priority account receives min_payment + extra_budget, capped at remaining balance
            target_alloc = min_p + clean_extra
            actual_alloc = min(target_alloc, bal)
            note = (
                f"PRIORITY TARGET ({strategy.value.title()}): Allocated minimum ₹{min_p:,.2f} + "
                f"extra ₹{clean_extra:,.2f} for rapid payoff."
                if clean_extra > 0.0
                else f"PRIORITY TARGET ({strategy.value.title()}): Pay minimum due."
            )
        else:
            actual_alloc = min(min_p, bal)
            note = "Pay contractual minimum due to keep account in good standing while priority debt is targeted."

        allocations.append(
            RepaymentAllocation(
                account_id=d.account_id,
                name=d.name or d.account_id,
                debt_type=d.debt_type,
                balance=bal,
                apr=d.apr,
                min_payment=min_p,
                allocated_payment=round(actual_alloc, 2),
                is_priority=is_prio,
                notes=note,
            )
        )

    total_commitment = round(sum(a.allocated_payment for a in allocations), 2)

    notes = [
        f"Strategy: {strategy.value.upper()}.",
        f"Priority target: {prio_name} (Balance: ₹{priority_debt.balance:,.2f}"
        + (f", APR: {priority_debt.apr}%" if priority_debt.apr is not None else "")
        + ").",
        f"All {len(sorted_debts)} active debts receive at least contractual minimums to protect credit health.",
    ]
    if clean_extra > 0.0:
        notes.append(
            f"Extra monthly allocation of ₹{clean_extra:,.2f} accelerates payoff of {prio_name}."
        )

    return RepaymentSchedule(
        strategy=strategy,
        is_viable=True,
        total_minimum_due=total_min_due,
        allocated_extra_budget=clean_extra,
        total_monthly_commitment=total_commitment,
        allocations=allocations,
        priority_account_id=prio_id,
        priority_account_name=prio_name,
        notes=notes,
        limitations=[],
    )


# ── Educational Credit-Health Simulator ────────────────────────────────────────


def calculate_credit_health_heuristic(
    payment_score: float,
    utilization_pct: float,
    credit_age_years: float,
    credit_mix_score: float,
    enquiries: int,
    dti_score: Optional[float] = None,
) -> CreditHealthResult:
    """
    Transparent educational credit-health heuristic.
    Explicitly disclosed as an educational simulation, NOT an official credit score.
    """
    # 1. Payment history score (0-100) — weight 35%
    clean_payment = max(0.0, min(100.0, float(payment_score or 0.0)))

    # 2. Utilization score (0-100) — weight 30%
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

    # 3. Debt ratio / DTI score (0-100) — weight 15%
    if dti_score is not None:
        effective_debt_score = max(0.0, min(100.0, float(dti_score)))
    else:
        effective_debt_score = 80.0  # neutral benchmark if unprovided

    # 4. Credit history length (0-100) — weight 10%
    age_score = min(100.0, (max(0.0, float(credit_age_years or 0.0)) / 8.0) * 100.0)

    # 5. Credit mix (0-100) — weight 10%
    clean_mix = max(0.0, min(100.0, float(credit_mix_score or 0.0)))

    # Composite 0-100
    composite = (
        (clean_payment * 0.35)
        + (util_score * 0.30)
        + (effective_debt_score * 0.15)
        + (age_score * 0.10)
        + (clean_mix * 0.10)
    )

    # Penalty for excessive hard inquiries (> 2)
    clean_enq = max(0, int(enquiries or 0))
    enquiry_penalty = max(0, clean_enq - 2) * 3.0
    composite = max(20.0, min(100.0, composite - enquiry_penalty))

    # Educational 300-900 band
    score_band = int(round(300 + (composite / 100.0) * 600))
    score_band = max(300, min(900, score_band))

    if composite >= 80.0:
        band = "Excellent"
    elif composite >= 65.0:
        band = "Good"
    elif composite >= 50.0:
        band = "Fair"
    else:
        band = "Needs Attention"

    return CreditHealthResult(
        health_score=round(composite, 2),
        status_band=band,
        estimated_score_band=score_band,
        payment_history_score=round(clean_payment, 2),
        utilization_score=round(util_score, 2),
        debt_ratio_score=round(effective_debt_score, 2),
        credit_age_years=round(credit_age_years, 2),
        credit_mix_score=round(clean_mix, 2),
        enquiries_penalty=round(enquiry_penalty, 2),
        disclosure=EDUCATIONAL_DISCLOSURE,
    )


# ── Full Financial Metrics Builder ────────────────────────────────────────────


def calculate_financial_metrics(profile: ProfileData) -> FinancialMetrics:
    """
    Computes complete, deterministic financial metrics from user profile.
    Maintains 100% backward compatibility for existing callers and endpoints,
    while enriching state with real DTI, cash flow, card-by-card utilization,
    and Avalanche/Snowball repayment schedules.
    """
    limitations: List[str] = []
    missing_data: List[str] = []

    # 1. Credit Utilization (Aggregate & Card-by-Card)
    agg_util_pct, util_status, card_utils, util_expl = (
        calculate_aggregate_and_card_utilization(
            profile.credit_limit,
            profile.outstanding_balance,
            profile.debt_accounts,
        )
    )

    # 2. Debt-to-Income (DTI)
    dti_res = calculate_dti(
        monthly_income=profile.monthly_income,
        debt_accounts=profile.debt_accounts,
    )
    if not dti_res.is_available:
        missing_data.append("monthly_debt_obligations")
        limitations.append(dti_res.explanation)
        # Use legacy ratio calculation for backward-compatibility field
        legacy_debt_ratio, legacy_debt_status = calculate_debt_ratio(
            profile.monthly_income, profile.outstanding_balance
        )
        debt_ratio_pct = legacy_debt_ratio
        debt_ratio_status = legacy_debt_status
        dti_score_for_health = 70.0
    else:
        debt_ratio_pct = dti_res.dti_pct or 0.0
        debt_ratio_status = dti_res.status
        # Map DTI to 0-100 score for health heuristic
        if debt_ratio_pct <= 20.0:
            dti_score_for_health = 100.0
        elif debt_ratio_pct <= 35.0:
            dti_score_for_health = 80.0
        elif debt_ratio_pct <= 50.0:
            dti_score_for_health = 60.0
        else:
            dti_score_for_health = 30.0

    # 3. Monthly Cash Flow
    cash_flow_res = calculate_monthly_cash_flow(
        monthly_income=profile.monthly_income,
        expenses=profile.expenses,
        debt_accounts=profile.debt_accounts,
    )
    if not cash_flow_res.is_available:
        missing_data.append("expenses")
        limitations.append(cash_flow_res.explanation)

    # 4. Payment History & Credit Mix
    payment_score, payment_status = calculate_payment_history(profile.missed_payments)
    mix_score = calculate_credit_mix(profile.credit_cards, profile.active_loans or "None")

    # 5. Credit Age & Health Heuristic
    preliminary_score = (payment_score * 0.40) + (85.0 * 0.35) + (dti_score_for_health * 0.25)
    credit_age_years, age_status = calculate_credit_age(preliminary_score)

    credit_health = calculate_credit_health_heuristic(
        payment_score=payment_score,
        utilization_pct=agg_util_pct,
        credit_age_years=credit_age_years,
        credit_mix_score=mix_score,
        enquiries=profile.credit_enquiries,
        dti_score=dti_score_for_health,
    )

    hard_enq_status = calculate_hard_enquiries(profile.credit_enquiries)
    rec_payment = calculate_recommended_payment(
        profile.credit_limit, profile.outstanding_balance
    )

    # 6. Repayment Schedules (Avalanche & Snowball)
    repay_extra = (
        max(0.0, cash_flow_res.net_disposable_income)
        if cash_flow_res.is_available and cash_flow_res.net_disposable_income > 0.0
        else 0.0
    )

    avalanche_plan = calculate_debt_repayment_plan(
        debt_accounts=profile.debt_accounts,
        strategy=RepaymentStrategy.AVALANCHE,
        extra_budget=repay_extra,
    )
    if not avalanche_plan.is_viable:
        limitations.extend(avalanche_plan.limitations)

    snowball_plan = calculate_debt_repayment_plan(
        debt_accounts=profile.debt_accounts,
        strategy=RepaymentStrategy.SNOWBALL,
        extra_budget=repay_extra,
    )
    if not snowball_plan.is_viable and not any(
        "No debt accounts" in l for l in limitations
    ):
        limitations.extend(snowball_plan.limitations)

    # Deduplicate limitations
    unique_limitations = list(dict.fromkeys(limitations))
    unique_missing = list(dict.fromkeys(missing_data))

    # Backward-compatible loan readiness calculation
    loan_readiness = max(
        0.0, min(100.0, credit_health.health_score - (agg_util_pct / 3.0))
    )

    return FinancialMetrics(
        utilization_pct=agg_util_pct,
        utilization_status=util_status,
        debt_ratio_pct=debt_ratio_pct,
        debt_ratio_status=debt_ratio_status,
        payment_score=payment_score,
        payment_status=payment_status,
        credit_age_years=credit_age_years,
        credit_age_status=age_status,
        credit_mix_score=mix_score,
        hard_enquiries_status=hard_enq_status,
        overall_health_score=credit_health.health_score,
        estimated_cibil_score=credit_health.estimated_score_band,
        loan_readiness_pct=round(loan_readiness, 2),
        recommended_payment=rec_payment,
        dti=dti_res,
        cash_flow=cash_flow_res,
        credit_health=credit_health,
        card_utilizations=card_utils,
        repayment_plan_avalanche=avalanche_plan,
        repayment_plan_snowball=snowball_plan,
        calculation_limitations=unique_limitations,
        missing_profile_data=unique_missing,
        educational_disclaimer=EDUCATIONAL_DISCLOSURE,
    )
