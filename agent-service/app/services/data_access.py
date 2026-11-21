"""
app/services/data_access.py — Supabase data access for the agent service.

All reads use the service-role key (server-side only).
Profile reads are scoped to the verified user_id from the JWT.
No secrets or PII are logged.
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from supabase import Client, create_client

from app.models.schemas import ProfileData
from config import settings

logger = logging.getLogger("data_access")

_client: Optional[Client] = None


def get_supabase_client() -> Optional[Client]:
    """Returns a cached Supabase client (service-role key)."""
    global _client
    if _client is not None:
        return _client

    url = settings.SUPABASE_URL
    key = settings.SUPABASE_SERVICE_ROLE_KEY

    if not url or not key:
        logger.warning("SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not configured.")
        return None

    try:
        _client = create_client(url, key)
        return _client
    except Exception as exc:
        logger.error("Failed to initialise Supabase client: %s", exc)
        return None


def fetch_profile(user_id: str) -> Optional[ProfileData]:
    """Fetches the profile row for `user_id` from `public.profiles`.

    Returns None if Supabase is unavailable or row does not exist.
    """
    client = get_supabase_client()
    if not client:
        logger.warning("Supabase unavailable — cannot fetch profile for %s", user_id)
        return None

    try:
        resp = (
            client.table("profiles")
            .select("*")
            .eq("id", user_id)
            .limit(1)
            .execute()
        )
        if resp.data:
            row = resp.data[0]
            return ProfileData(
                id=str(row["id"]),
                full_name=row.get("full_name"),
                email=row.get("email"),
                monthly_income=float(row.get("monthly_income") or 0.0),
                employment_type=row.get("employment_type"),
                credit_cards=int(row.get("credit_cards") or 0),
                credit_limit=float(row.get("credit_limit") or 0.0),
                outstanding_balance=float(row.get("outstanding_balance") or 0.0),
                active_loans=row.get("active_loans") or "None",
                missed_payments=int(row.get("missed_payments") or 0),
                credit_enquiries=int(row.get("credit_enquiries") or 0),
                onboarding_completed=bool(row.get("onboarding_completed") or False),
                updated_at=row.get("updated_at"),
                expenses=row.get("expenses"),
                debt_accounts=row.get("debt_accounts"),
            )
        return None
    except Exception as exc:
        logger.error("Error fetching profile: %s", exc)
        return None


def save_financial_analysis(user_id: str, data: Dict[str, Any]) -> bool:
    """Upserts the analysis result row in `public.financial_analysis`."""
    client = get_supabase_client()
    if not client:
        return False

    try:
        payload: Dict[str, Any] = {
            "user_id": user_id,
            "credit_score": data.get("credit_score"),
            "utilization": data.get("utilization"),
            "loan_readiness": data.get("loan_readiness"),
            "health": data.get("health"),
            "recommendations": data.get("recommendations", []),
        }
        client.table("financial_analysis").upsert(payload).execute()
        return True
    except Exception as exc:
        logger.error("Error saving financial analysis: %s", exc)
        return False


_session_store: Dict[str, Dict[str, Any]] = {}


def save_agent_session(
    thread_id: str,
    user_id: str,
    checkpoint: Dict[str, Any],
    status: str = "running",
    metadata: Optional[Dict[str, Any]] = None,
) -> bool:
    """Upserts a checkpoint row in `public.agent_sessions`."""
    now_iso = datetime.now(timezone.utc).isoformat()
    existing = _session_store.get(thread_id, {})
    payload = {
        "thread_id": thread_id,
        "user_id": user_id,
        "checkpoint": checkpoint,
        "metadata": metadata or {},
        "status": status,
        "created_at": existing.get("created_at", now_iso),
        "updated_at": now_iso,
    }
    _session_store[thread_id] = payload

    client = get_supabase_client()
    if not client:
        return True

    try:
        client.table("agent_sessions").upsert(payload).execute()
        return True
    except Exception as exc:
        logger.error("Error saving agent session: %s", exc)
        return False


def fetch_agent_session(thread_id: str) -> Optional[Dict[str, Any]]:
    """Retrieves a session row from `public.agent_sessions`."""
    client = get_supabase_client()
    if client:
        try:
            resp = (
                client.table("agent_sessions")
                .select("*")
                .eq("thread_id", thread_id)
                .limit(1)
                .execute()
            )
            if resp.data:
                return resp.data[0]
        except Exception as exc:
            logger.error("Error fetching agent session from DB: %s", exc)

    return _session_store.get(thread_id)


def fetch_pending_sessions_for_user(user_id: str) -> List[Dict[str, Any]]:
    """Returns all sessions awaiting approval for a user."""
    client = get_supabase_client()
    if client:
        try:
            resp = (
                client.table("agent_sessions")
                .select("*")
                .eq("user_id", user_id)
                .eq("status", "awaiting_approval")
                .execute()
            )
            if resp.data:
                return resp.data
        except Exception as exc:
            logger.error("Error fetching pending sessions from DB: %s", exc)

    return [
        s for s in _session_store.values()
        if s.get("user_id") == user_id and s.get("status") == "awaiting_approval"
    ]
