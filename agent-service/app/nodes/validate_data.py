"""
app/nodes/validate_data.py — Node 2: sanitise profile, clamp boundaries, validate financial data.

Distinguishes between:
  1. Invalid data (e.g. negative numbers, out-of-range APRs) — sanitized / clamped.
  2. Incomplete data (e.g. optional expenses or debt accounts not provided) — flagged in missing_fields.
  3. Financial inconsistencies (e.g. debt payments exceeding monthly income) — recorded in validation_warnings.
"""
from __future__ import annotations

import logging
from typing import Any, Dict, List

from app.models.schemas import DebtAccount, ExpenseBreakdown, ProfileData
from app.services.audit_log import append_audit_event
from app.state import AgentState

logger = logging.getLogger("node.validate_data")

# Core fields required for baseline analysis
CORE_REQUIRED_FIELDS = [
    "monthly_income",
]


def node_validate_data(state: AgentState) -> Dict[str, Any]:
    """
    Node 2 — sanitises the profile and validates domain invariants:
      - Clamps negative values to 0.0.
      - Sanitises granular expense breakdown and debt accounts if provided.
      - Detects invalid APR rates and clamps them.
      - Flags monthly obligations exceeding available income.
      - Distinguishes incomplete data from invalid data.
    """
    user_id = state.get("user_id", "")
    thread_id = state.get("thread_id", "")
    profile: ProfileData | None = state.get("profile")

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_start",
        node_name="validate_data",
        message="Validating and sanitising financial profile data.",
    )

    if not profile:
        return {"error": "Profile could not be loaded."}

    missing: List[str] = []
    warnings: List[str] = []

    # 1. Clamp core numeric fields
    profile.monthly_income = max(0.0, float(profile.monthly_income or 0.0))
    profile.credit_limit = max(0.0, float(profile.credit_limit or 0.0))
    profile.outstanding_balance = max(0.0, float(profile.outstanding_balance or 0.0))
    profile.credit_cards = max(0, int(profile.credit_cards or 0))
    profile.missed_payments = max(0, int(profile.missed_payments or 0))
    profile.credit_enquiries = max(0, int(profile.credit_enquiries or 0))

    if profile.monthly_income <= 0.0:
        missing.append("monthly_income")
        warnings.append("Monthly income is zero or unrecorded; cash flow and DTI metrics will be unavailable.")

    if profile.credit_limit <= 0.0 and profile.credit_cards > 0:
        missing.append("credit_limit")
        warnings.append("Credit cards are reported but total credit limit is zero or unrecorded.")

    # 2. Validate Expenses if present
    if profile.expenses is not None:
        exp = profile.expenses
        exp.housing = max(0.0, float(exp.housing or 0.0))
        exp.food = max(0.0, float(exp.food or 0.0))
        exp.transportation = max(0.0, float(exp.transportation or 0.0))
        exp.utilities = max(0.0, float(exp.utilities or 0.0))
        exp.healthcare = max(0.0, float(exp.healthcare or 0.0))
        exp.other = max(0.0, float(exp.other or 0.0))

        if profile.monthly_income > 0.0 and exp.essential_expenses > profile.monthly_income:
            warnings.append(
                f"Essential living expenses (₹{exp.essential_expenses:,.2f}) exceed gross monthly income "
                f"(₹{profile.monthly_income:,.2f})."
            )
    else:
        missing.append("expenses")

    # 3. Validate Debt Accounts if present
    if profile.debt_accounts is not None:
        total_monthly_debt = 0.0
        for acc in profile.debt_accounts:
            acc.balance = max(0.0, float(acc.balance or 0.0))
            acc.min_payment = max(0.0, float(acc.min_payment or 0.0))
            total_monthly_debt += acc.min_payment

            if acc.credit_limit is not None:
                acc.credit_limit = max(0.0, float(acc.credit_limit))

            # Validate APR range (0% to 100% APR)
            if acc.apr is not None:
                apr_val = float(acc.apr)
                if apr_val < 0.0 or apr_val > 100.0:
                    warnings.append(
                        f"Account '{acc.name or acc.account_id}' has invalid APR ({apr_val}%); "
                        "cleared to None for safety."
                    )
                    acc.apr = None

        if profile.monthly_income > 0.0 and total_monthly_debt > profile.monthly_income:
            warnings.append(
                f"Severe debt stress: Total monthly debt obligations (₹{total_monthly_debt:,.2f}) "
                f"exceed monthly gross income (₹{profile.monthly_income:,.2f})."
            )
    else:
        missing.append("debt_accounts")

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_end",
        node_name="validate_data",
        message=f"Validation complete. Missing fields: {missing or 'none'}. Warnings: {len(warnings)}.",
    )

    return {
        "profile": profile,
        "missing_fields": missing,
        "validation_warnings": warnings,
    }
