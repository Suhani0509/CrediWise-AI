"""
app/nodes/load_profile.py — Node 1: load and normalise the user's financial profile,
loans, and credit cards from Supabase (or profile_override in dev/tests).
"""
from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

from app.models.schemas import DebtAccount, DebtType, ProfileData
from app.services.audit_log import append_audit_event
from app.services.data_access import (
    fetch_credit_cards_for_user,
    fetch_loans_for_user,
    fetch_profile,
)
from app.state import AgentState, DataFreshness

logger = logging.getLogger("node.load_profile")

STALE_HOURS = 24
VERY_STALE_HOURS = 168  # 7 days


def _assess_freshness(updated_at: Any) -> DataFreshness:
    """Determines how fresh the profile data is."""
    if updated_at is None:
        return DataFreshness.MISSING
    try:
        if isinstance(updated_at, str):
            updated_at = datetime.fromisoformat(updated_at.replace("Z", "+00:00"))
        age = datetime.now(timezone.utc) - updated_at
        if age < timedelta(hours=STALE_HOURS):
            return DataFreshness.FRESH
        elif age < timedelta(hours=VERY_STALE_HOURS):
            return DataFreshness.STALE
        else:
            return DataFreshness.VERY_STALE
    except Exception:
        return DataFreshness.MISSING


def _map_loan_type(raw_type: Any) -> str:
    val = str(raw_type or "").lower()
    if "home" in val:
        return DebtType.HOME_LOAN.value
    if "car" in val or "vehicle" in val or "auto" in val:
        return DebtType.AUTO_LOAN.value
    if "education" in val:
        return DebtType.EDUCATION_LOAN.value
    if "personal" in val:
        return DebtType.PERSONAL_LOAN.value
    if "credit card" in val:
        return DebtType.CREDIT_CARD.value
    return DebtType.OTHER.value


def _build_debt_accounts(
    cards: List[Dict[str, Any]],
    loans: List[Dict[str, Any]],
) -> List[DebtAccount]:
    accounts: List[DebtAccount] = []
    for c in cards:
        accounts.append(
            DebtAccount(
                account_id=str(c.get("id") or f"card-{len(accounts)+1}"),
                debt_type=DebtType.CREDIT_CARD.value,
                name=c.get("bank_name") or "Credit Card",
                balance=float(c.get("outstanding_balance") or 0.0),
                min_payment=0.0,  # Minimum due is not stored in credit_cards table
                apr=float(c["interest_rate"]) if c.get("interest_rate") is not None else None,
                credit_limit=float(c.get("credit_limit") or 0.0),
            )
        )
    for l in loans:
        rem = l.get("remaining_amount")
        prin = l.get("principal")
        bal = float(rem if rem is not None else (prin if prin is not None else 0.0))
        accounts.append(
            DebtAccount(
                account_id=str(l.get("id") or f"loan-{len(accounts)+1}"),
                debt_type=_map_loan_type(l.get("loan_type")),
                name=l.get("lender_name") or l.get("loan_type") or "Loan",
                balance=bal,
                min_payment=float(l.get("emi") or 0.0),
                apr=float(l["interest_rate"]) if l.get("interest_rate") is not None else None,
                due_date=str(l["due_date"]) if l.get("due_date") else None,
            )
        )
    return accounts


def node_load_profile(state: AgentState) -> Dict[str, Any]:
    """
    Node 1 — fetches the user profile, credit cards, and loans from Supabase
    (or uses profile_override in dev/tests).

    SAFETY:
      - user_id is taken from state (set by auth middleware from JWT).
      - profile_override is only allowed in development for testing.
      - Never fabricates missing expenses or debt obligations.
    """
    user_id = state.get("user_id", "")
    thread_id = state.get("thread_id", "")
    override = state.get("profile_override")

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_start",
        node_name="load_profile",
        message="Loading user financial profile, credit cards, and loans.",
    )

    profile: ProfileData | None = None
    cards: List[Dict[str, Any]] = []
    loans: List[Dict[str, Any]] = []

    if override:
        try:
            profile = ProfileData(
                id=user_id,
                full_name=override.get("full_name") or override.get("name"),
                email=override.get("email"),
                monthly_income=float(
                    override.get("monthly_income") or override.get("monthlyIncome") or 0.0
                ),
                employment_type=override.get("employment_type") or override.get("employment"),
                credit_cards=int(
                    override.get("credit_cards") or override.get("creditCards") or 0
                ),
                credit_limit=float(
                    override.get("credit_limit") or override.get("creditLimit") or 0.0
                ),
                outstanding_balance=float(
                    override.get("outstanding_balance")
                    or override.get("outstandingBalance")
                    or 0.0
                ),
                active_loans=override.get("active_loans")
                or override.get("existingLoans")
                or "None",
                missed_payments=int(
                    override.get("missed_payments") or override.get("missedPayments") or 0
                ),
                credit_enquiries=int(
                    override.get("credit_enquiries") or override.get("hardEnquiries") or 0
                ),
                onboarding_completed=bool(override.get("onboarding_completed", True)),
                expenses=override.get("expenses"),
                debt_accounts=override.get("debt_accounts"),
            )
            loans = override.get("loans") or []
            cards = override.get("credit_cards_records") or []
        except Exception as exc:
            logger.warning("Failed to parse profile_override: %s", exc)

    if not profile and user_id:
        profile = fetch_profile(user_id)
        cards = fetch_credit_cards_for_user(user_id)
        loans = fetch_loans_for_user(user_id)

        if profile:
            if cards:
                profile.credit_cards = len(cards)
                profile.credit_limit = sum(float(c.get("credit_limit") or 0.0) for c in cards)
                profile.outstanding_balance = sum(
                    float(c.get("outstanding_balance") or 0.0) for c in cards
                )
            if loans and (not profile.active_loans or profile.active_loans.lower() == "none"):
                profile.active_loans = ", ".join(
                    str(l.get("lender_name") or l.get("loan_type") or "Loan")
                    for l in loans
                )
            if not profile.debt_accounts and (cards or loans):
                profile.debt_accounts = _build_debt_accounts(cards, loans)

    freshness = DataFreshness.MISSING
    if profile:
        freshness = _assess_freshness(profile.updated_at)
    else:
        profile = ProfileData(
            id=user_id or "anonymous",
            full_name="User",
            monthly_income=0.0,
            credit_limit=0.0,
            outstanding_balance=0.0,
        )
        freshness = DataFreshness.MISSING

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_end",
        node_name="load_profile",
        message=(
            f"Profile loaded (Freshness: {freshness.value}, "
            f"Cards: {len(cards)}, Loans: {len(loans)})."
        ),
    )

    return {
        "profile": profile,
        "loans": loans,
        "credit_cards": cards,
        "data_freshness": freshness,
    }
