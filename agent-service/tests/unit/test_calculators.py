"""
tests/unit/test_calculators.py — Comprehensive unit tests for deterministic financial calculators.

Validates:
  - Correct Debt-to-Income (DTI) using monthly debt obligations (not total balance).
  - DTI handling when monthly debt obligations or income are missing.
  - Aggregate and individual credit card utilization.
  - Zero credit limit, zero balance, and over-limit edge cases.
  - Monthly cash flow and net disposable income.
  - Avalanche (highest APR first) and Snowball (lowest balance first) repayment schedules.
  - Missing APR handling in Avalanche (marks unviable, does not invent APR).
  - Insufficient repayment budget handling.
  - Transparency and non-official credit bureau disclosures.
  - Robust handling of negative numbers without crashing.
  - Realistic Indian financial profiles (INR currency amounts).
"""
import sys, os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

import pytest
from app.models.schemas import (
    DebtAccount,
    DebtType,
    ExpenseBreakdown,
    ProfileData,
    RepaymentStrategy,
)
from app.tools.calculators import (
    calculate_aggregate_and_card_utilization,
    calculate_credit_age,
    calculate_credit_health_heuristic,
    calculate_credit_mix,
    calculate_debt_ratio,
    calculate_debt_repayment_plan,
    calculate_dti,
    calculate_financial_metrics,
    calculate_hard_enquiries,
    calculate_monthly_cash_flow,
    calculate_payment_history,
    calculate_recommended_payment,
    calculate_utilization,
)


# ── 1. Legacy & Backward Compatibility Tests ──────────────────────────────────


class TestUtilizationLegacy:
    def test_normal(self):
        pct, status = calculate_utilization(100_000, 25_000)
        assert pct == 25.0
        assert status == "Good"

    def test_zero_limit(self):
        pct, status = calculate_utilization(0, 0)
        assert pct == 0.0
        assert status == "Good"

    def test_excellent(self):
        pct, status = calculate_utilization(100_000, 5_000)
        assert pct == 5.0
        assert status == "Excellent"

    def test_poor(self):
        pct, status = calculate_utilization(50_000, 40_000)
        assert pct == 80.0
        assert status == "Poor"

    def test_negative_balance_treated_as_zero(self):
        pct, _ = calculate_utilization(100_000, -500)
        assert pct == 0.0


class TestDebtRatioLegacy:
    def test_excellent(self):
        ratio, status = calculate_debt_ratio(100_000, 15_000)
        assert ratio == 15.0
        assert status == "Excellent"

    def test_zero_income_with_debt(self):
        ratio, status = calculate_debt_ratio(0, 5_000)
        assert ratio == 0.0
        assert status == "Poor"

    def test_zero_income_no_debt(self):
        ratio, status = calculate_debt_ratio(0, 0)
        assert ratio == 0.0
        assert status == "Good"


# ── 2. New True Debt-to-Income (DTI) Tests ────────────────────────────────────


class TestDTI:
    def test_correct_dti_calculation(self):
        """
        Gross Income = ₹1,00,000 / month.
        HDFC Credit Card Min Due: ₹5,000.
        SBI Car Loan EMI: ₹15,000.
        Total Monthly Debt = ₹20,000.
        Expected DTI = 20.0% (Excellent).
        """
        debts = [
            DebtAccount(account_id="cc-1", debt_type="credit_card", balance=50_000, min_payment=5_000),
            DebtAccount(account_id="loan-1", debt_type="auto_loan", balance=6_00_000, min_payment=15_000),
        ]
        res = calculate_dti(monthly_income=100_000, debt_accounts=debts)
        assert res.is_available is True
        assert res.dti_pct == 20.0
        assert res.status == "Excellent"
        assert res.total_monthly_debt == 20_000.0
        assert res.gross_monthly_income == 100_000.0

    def test_dti_high_debt_burden(self):
        """
        Gross Income = ₹60,000.
        Total Monthly Debt = ₹33,000.
        DTI = 55.0% (Poor / Critical).
        """
        debts = [
            DebtAccount(account_id="l1", debt_type="personal_loan", balance=300_000, min_payment=25_000),
            DebtAccount(account_id="c1", debt_type="credit_card", balance=80_000, min_payment=8_000),
        ]
        res = calculate_dti(monthly_income=60_000, debt_accounts=debts)
        assert res.is_available is True
        assert res.dti_pct == 55.0
        assert res.status == "Poor"

    def test_dti_missing_monthly_obligations(self):
        """
        When debt_accounts are not provided, DTI must NOT invent numbers or use balance.
        It must return is_available=False with clear explanation.
        """
        res = calculate_dti(monthly_income=75_000, debt_accounts=None)
        assert res.is_available is False
        assert res.dti_pct is None
        assert res.status == "Unavailable"
        assert "not provided" in res.explanation
        assert "Outstanding balance cannot be substituted" in res.explanation

    def test_dti_zero_income(self):
        """When income is 0, DTI cannot be computed."""
        debts = [DebtAccount(account_id="l1", min_payment=10_000)]
        res = calculate_dti(monthly_income=0, debt_accounts=debts)
        assert res.is_available is False
        assert res.dti_pct is None
        assert "missing or zero" in res.explanation

    def test_dti_negative_income_handled(self):
        debts = [DebtAccount(account_id="l1", min_payment=5_000)]
        res = calculate_dti(monthly_income=-50_000, debt_accounts=debts)
        assert res.is_available is False
        assert res.dti_pct is None


# ── 3. Aggregate & Card-by-Card Utilization Tests ─────────────────────────────


class TestCardAndAggregateUtilization:
    def test_aggregate_and_individual_cards(self):
        """
        Card 1: HDFC Regalia, Limit ₹2,00_000, Balance ₹30,000 (15% - Good)
        Card 2: ICICI Amazon, Limit ₹50,000, Balance ₹40,000 (80% - Poor spike)
        Total Limit: ₹2,50,000, Total Balance: ₹70,000.
        Aggregate Utilization = 28.0% (Good overall, but card 2 is spiked).
        """
        cards = [
            DebtAccount(account_id="c-hdfc", name="HDFC Regalia", debt_type="credit_card", balance=30_000, credit_limit=200_000),
            DebtAccount(account_id="c-icici", name="ICICI Amazon", debt_type="credit_card", balance=40_000, credit_limit=50_000),
        ]
        agg_pct, agg_status, card_utils, expl = calculate_aggregate_and_card_utilization(
            credit_limit=0, outstanding_balance=0, debt_accounts=cards
        )
        assert agg_pct == 28.0
        assert agg_status == "Good"
        assert len(card_utils) == 2

        assert card_utils[0].account_id == "c-hdfc"
        assert card_utils[0].utilization_pct == 15.0
        assert card_utils[0].status == "Good"

        assert card_utils[1].account_id == "c-icici"
        assert card_utils[1].utilization_pct == 80.0
        assert card_utils[1].status == "Poor"

    def test_zero_credit_limit_zero_balance(self):
        agg_pct, status, cards, expl = calculate_aggregate_and_card_utilization(0, 0)
        assert agg_pct == 0.0
        assert status == "Good"

    def test_zero_credit_limit_with_balance(self):
        """Balance exists but limit is 0 -> 100% utilization / Poor status."""
        agg_pct, status, cards, expl = calculate_aggregate_and_card_utilization(0, 15_000)
        assert agg_pct == 100.0
        assert status == "Poor"
        assert "without a recorded credit limit" in expl


# ── 4. Monthly Cash Flow Tests ────────────────────────────────────────────────


class TestCashFlow:
    def test_monthly_cash_flow_surplus(self):
        """
        Monthly Income: ₹80,000.
        Essential Expenses: Rent ₹20,000 + Food ₹10,000 + Transport ₹5,000 + Utilities ₹3,000 = ₹38,000.
        Discretionary: ₹7,000.
        Debt payments: ₹15,000 EMI.
        Total Outflows = ₹60,000.
        Net Disposable Income = ₹20,000 (Surplus, 25.0% savings rate).
        """
        expenses = ExpenseBreakdown(
            housing=20_000,
            food=10_000,
            transportation=5_000,
            utilities=3_000,
            healthcare=0,
            other=7_000,
        )
        debts = [DebtAccount(account_id="d1", min_payment=15_000, balance=200_000)]
        res = calculate_monthly_cash_flow(
            monthly_income=80_000,
            expenses=expenses,
            debt_accounts=debts,
        )
        assert res.is_available is True
        assert res.total_essential_expenses == 38_000.0
        assert res.total_discretionary_expenses == 7_000.0
        assert res.total_debt_payments == 15_000.0
        assert res.total_outflows == 60_000.0
        assert res.net_disposable_income == 20_000.0
        assert res.savings_rate_pct == 25.0
        assert res.status == "Surplus"

    def test_monthly_cash_flow_deficit(self):
        """Outflows exceed income -> Deficit."""
        expenses = ExpenseBreakdown(housing=30_000, food=15_000, utilities=5_000, other=5_000)
        debts = [DebtAccount(account_id="d1", min_payment=10_000, balance=100_000)]
        res = calculate_monthly_cash_flow(monthly_income=50_000, expenses=expenses, debt_accounts=debts)
        assert res.is_available is True
        assert res.total_outflows == 65_000.0
        assert res.net_disposable_income == -15_000.0
        assert res.status == "Deficit"

    def test_missing_expenses_returns_unavailable(self):
        res = calculate_monthly_cash_flow(monthly_income=60_000, expenses=None)
        assert res.is_available is False
        assert res.status == "Unavailable"
        assert "not provided" in res.explanation


# ── 5. Debt Repayment (Avalanche vs Snowball) Tests ────────────────────────────


class TestDebtRepayment:
    def setup_method(self):
        self.debts = [
            DebtAccount(account_id="card-1", name="HDFC CC", debt_type="credit_card", balance=40_000, min_payment=2_000, apr=42.0),
            DebtAccount(account_id="loan-1", name="SBI Personal Loan", debt_type="personal_loan", balance=150_000, min_payment=6_000, apr=13.5),
            DebtAccount(account_id="loan-2", name="Bike Loan", debt_type="auto_loan", balance=25_000, min_payment=3_000, apr=18.0),
        ]

    def test_avalanche_ordering(self):
        """
        Avalanche prioritizes highest APR first:
        1. HDFC CC (42.0% APR) -> PRIORITY
        2. Bike Loan (18.0% APR)
        3. SBI Personal Loan (13.5% APR)
        Extra budget of ₹5,000 must go entirely to HDFC CC.
        """
        plan = calculate_debt_repayment_plan(
            debt_accounts=self.debts,
            strategy=RepaymentStrategy.AVALANCHE,
            extra_budget=5_000,
        )
        assert plan.is_viable is True
        assert plan.priority_account_id == "card-1"
        assert plan.priority_account_name == "HDFC CC"
        assert plan.total_minimum_due == 11_000.0
        assert plan.total_monthly_commitment == 16_000.0

        # Allocation checks
        alloc_map = {a.account_id: a for a in plan.allocations}
        # HDFC CC receives min (2,000) + extra (5,000) = 7,000
        assert alloc_map["card-1"].allocated_payment == 7_000.0
        assert alloc_map["card-1"].is_priority is True

        # Non-priority accounts receive only minimums
        assert alloc_map["loan-1"].allocated_payment == 6_000.0
        assert alloc_map["loan-1"].is_priority is False
        assert alloc_map["loan-2"].allocated_payment == 3_000.0
        assert alloc_map["loan-2"].is_priority is False

    def test_snowball_ordering(self):
        """
        Snowball prioritizes lowest balance first:
        1. Bike Loan (₹25,000) -> PRIORITY
        2. HDFC CC (₹40,000)
        3. SBI Personal Loan (₹1,50,000)
        Extra budget of ₹5,000 must go entirely to Bike Loan.
        """
        plan = calculate_debt_repayment_plan(
            debt_accounts=self.debts,
            strategy=RepaymentStrategy.SNOWBALL,
            extra_budget=5_000,
        )
        assert plan.is_viable is True
        assert plan.priority_account_id == "loan-2"
        assert plan.priority_account_name == "Bike Loan"

        alloc_map = {a.account_id: a for a in plan.allocations}
        # Bike loan receives min (3,000) + extra (5,000) = 8,000
        assert alloc_map["loan-2"].allocated_payment == 8_000.0
        assert alloc_map["loan-2"].is_priority is True

        # Others receive minimums
        assert alloc_map["card-1"].allocated_payment == 2_000.0
        assert alloc_map["loan-1"].allocated_payment == 6_000.0

    def test_avalanche_fails_when_apr_missing(self):
        """Avalanche cannot fabricate missing APRs and must report unviable."""
        incomplete_debts = [
            DebtAccount(account_id="d1", name="Card A", balance=20_000, min_payment=1_000, apr=None),
            DebtAccount(account_id="d2", name="Loan B", balance=50_000, min_payment=3_000, apr=15.0),
        ]
        plan = calculate_debt_repayment_plan(
            debt_accounts=incomplete_debts,
            strategy=RepaymentStrategy.AVALANCHE,
            extra_budget=2_000,
        )
        assert plan.is_viable is False
        assert any("APR (interest rate) is missing" in lim for lim in plan.limitations)

    def test_insufficient_repayment_budget(self):
        """When available funds are less than required contractual minimums, report unviable."""
        plan = calculate_debt_repayment_plan(
            debt_accounts=self.debts,
            strategy=RepaymentStrategy.AVALANCHE,
            available_repayment_funds=8_000,  # Required is 11,000
        )
        assert plan.is_viable is False
        assert any("Insufficient funds" in lim for lim in plan.limitations)


# ── 6. Educational Credit-Health Transparency Tests ───────────────────────────


class TestCreditHealthHeuristic:
    def test_transparency_and_disclaimer(self):
        res = calculate_credit_health_heuristic(
            payment_score=90.0,
            utilization_pct=15.0,
            credit_age_years=5.0,
            credit_mix_score=70.0,
            enquiries=1,
            dti_score=85.0,
        )
        assert 70.0 <= res.health_score <= 100.0
        assert 650 <= res.estimated_score_band <= 900
        assert "Educational Simulation Only" in res.disclosure
        assert "NOT an official credit score from TransUnion CIBIL" in res.disclosure
        assert "CrediWise AI does not have direct access" in res.disclosure


# ── 7. Enriched Financial Metrics (Full Integration) ──────────────────────────


class TestFullFinancialMetricsEnriched:
    def test_realistic_indian_profile_with_expenses_and_debts(self):
        p = ProfileData(
            id="user-full-test",
            full_name="Pooja Verma",
            monthly_income=90_000,
            credit_cards=2,
            credit_limit=250_000,
            outstanding_balance=45_000,
            missed_payments=0,
            credit_enquiries=1,
            expenses=ExpenseBreakdown(
                housing=22_000,
                food=12_000,
                transportation=4_000,
                utilities=3_000,
                healthcare=1_000,
                other=6_000,
            ),
            debt_accounts=[
                DebtAccount(
                    account_id="hdfc-card",
                    name="HDFC Millennia",
                    debt_type="credit_card",
                    balance=45_000,
                    credit_limit=250_000,
                    min_payment=2_500,
                    apr=40.0,
                ),
                DebtAccount(
                    account_id="sbi-loan",
                    name="SBI Personal Loan",
                    debt_type="personal_loan",
                    balance=200_000,
                    min_payment=8_500,
                    apr=14.0,
                ),
            ],
        )

        metrics = calculate_financial_metrics(p)

        # 1. Utilization
        assert metrics.utilization_pct == 18.0
        assert metrics.utilization_status == "Good"
        assert len(metrics.card_utilizations) == 1
        assert metrics.card_utilizations[0].utilization_pct == 18.0

        # 2. DTI: Total monthly debt = 2,500 + 8,500 = 11,000. Income = 90,000. DTI = 12.22%
        assert metrics.dti is not None
        assert metrics.dti.is_available is True
        assert metrics.dti.dti_pct == 12.22
        assert metrics.dti.status == "Excellent"

        # 3. Cash Flow: Essential = 42,000, Other = 6,000, Debt = 11,000. Outflows = 59,000. Surplus = 31,000
        assert metrics.cash_flow is not None
        assert metrics.cash_flow.is_available is True
        assert metrics.cash_flow.net_disposable_income == 31_000.0
        assert metrics.cash_flow.status == "Surplus"

        # 4. Repayment Plans: Avalanche should target HDFC Millennia (40% APR)
        assert metrics.repayment_plan_avalanche is not None
        assert metrics.repayment_plan_avalanche.is_viable is True
        assert metrics.repayment_plan_avalanche.priority_account_id == "hdfc-card"

        # 5. Educational Disclosure
        assert "Educational Simulation Only" in metrics.educational_disclaimer
