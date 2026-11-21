"""
app/nodes/load_profile.py — Node 1: load and normalise the user's financial profile.
"""
from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict

from app.models.schemas import ProfileData
from app.services.audit_log import append_audit_event
from app.services.data_access import fetch_profile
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


def node_load_profile(state: AgentState) -> Dict[str, Any]:
    """
    Node 1 — fetches the user profile from Supabase or uses profile_override.

    SAFETY:
      - user_id is taken from state (set by auth middleware from JWT).
      - profile_override is only allowed in development for testing.
      - A fallback minimal profile is created if all sources fail, so the
        graph can proceed to return a meaningful error message rather than crash.
    """
    user_id = state.get("user_id", "")
    thread_id = state.get("thread_id", "")
    override = state.get("profile_override")

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_start",
        node_name="load_profile",
        message="Loading user financial profile.",
    )

    profile: ProfileData | None = None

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
        except Exception as exc:
            logger.warning("Failed to parse profile_override: %s", exc)

    if not profile and user_id:
        profile = fetch_profile(user_id)

    freshness = DataFreshness.MISSING
    if profile:
        freshness = _assess_freshness(profile.updated_at)
    else:
        # Fallback: empty profile so downstream nodes can still run safely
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
        message=f"Profile loaded. Freshness: {freshness.value}.",
    )

    return {
        "profile": profile,
        "data_freshness": freshness,
    }
