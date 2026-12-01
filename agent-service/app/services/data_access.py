"""
app/services/data_access.py — Supabase data access for the agent service.

All reads use the service-role key (server-side only).
Profile reads are scoped to the verified user_id from the JWT.
No secrets or PII are logged.
"""
from __future__ import annotations

import logging
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from supabase import Client, create_client

from app.models.schemas import ProfileData
from config import settings

logger = logging.getLogger("data_access")

_client: Optional[Client] = None


def _is_valid_uuid(value: Any) -> bool:
    """Returns True only if `value` is a syntactically valid UUID string."""
    if not value or not isinstance(value, str):
        return False
    try:
        uuid.UUID(value)
        return True
    except (ValueError, AttributeError, TypeError):
        return False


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
    """Persists the latest analysis snapshot in `public.financial_analysis`.

    Matches the live table columns:
      user_id, credit_health (numeric), predicted_score (numeric),
      loan_readiness (numeric), analysis (jsonb).
    Updates the existing row for `user_id` if present so repeat analysis succeeds.
    """
    if not _is_valid_uuid(user_id):
        if settings.PYTHON_ENV != "development":
            raise ValueError("Invalid user_id: UUID required for financial_analysis persistence.")
        logger.warning("Skipping financial_analysis DB write for non-UUID user_id: %s", user_id)
        return False

    client = get_supabase_client()
    if not client:
        return False

    try:
        payload: Dict[str, Any] = {
            "user_id": user_id,
            "credit_health": float(data.get("credit_health") or 0.0),
            "predicted_score": float(data.get("credit_score") or 300),
            "loan_readiness": float(data.get("loan_readiness") or 0.0),
            "analysis": {
                "health": data.get("health", "Unknown"),
                "utilization": float(data.get("utilization") or 0.0),
                "recommendations": data.get("recommendations", []),
                "recommendations_source": data.get("recommendations_source", "deterministic_fallback"),
                "updated_at": datetime.now(timezone.utc).isoformat(),
            },
        }
        existing = (
            client.table("financial_analysis")
            .select("id")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )
        if existing.data:
            row_id = existing.data[0]["id"]
            resp = client.table("financial_analysis").update(payload).eq("id", row_id).eq("user_id", user_id).execute()
        else:
            resp = client.table("financial_analysis").insert(payload).execute()
        if hasattr(resp, "data") and resp.data is not None and len(resp.data) == 0:
            logger.error("financial_analysis persistence returned empty data for user %s", user_id)
            return False
        return True
    except Exception as exc:
        logger.error("Error saving financial analysis: %s", exc)
        return False


import json
_session_store: Dict[str, Dict[str, Any]] = {}


def _json_safe(obj: Any) -> Any:
    """Recursively converts Pydantic models and non-serializable objects to raw JSON types."""
    try:
        return json.loads(json.dumps(obj, default=str))
    except Exception:
        return str(obj)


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
        "checkpoint": _json_safe(checkpoint),
        "metadata": _json_safe(metadata or {}),
        "status": status,
        "created_at": existing.get("created_at", now_iso),
        "updated_at": now_iso,
    }
    _session_store[thread_id] = payload

    client = get_supabase_client()
    if not client:
        return True

    if not _is_valid_uuid(user_id):
        if settings.PYTHON_ENV != "development":
            raise ValueError("Invalid user_id: UUID required for database session persistence.")
        logger.warning("Skipping agent_sessions DB upsert for non-UUID user_id: %s", user_id)
        return False

    try:
        client.table("agent_sessions").upsert(payload).execute()
        return True
    except Exception as exc:
        logger.error("Error saving agent session: %s", exc)
        return False


def fetch_credit_cards_for_user(user_id: str) -> List[Dict[str, Any]]:
    """Fetches all registered credit cards for `user_id` from `public.credit_cards`."""
    client = get_supabase_client()
    if not client:
        return []

    try:
        resp = (
            client.table("credit_cards")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=False)
            .execute()
        )
        return resp.data or []
    except Exception as exc:
        logger.error("Error fetching user credit cards from DB: %s", exc)
        return []


def fetch_loans_for_user(user_id: str) -> List[Dict[str, Any]]:
    """Fetches all registered loans for `user_id` from `public.loans`."""
    client = get_supabase_client()
    if not client:
        return []

    try:
        resp = (
            client.table("loans")
            .select("*")
            .eq("user_id", user_id)
            .order("due_date", desc=False)
            .execute()
        )
        return resp.data or []
    except Exception as exc:
        logger.error("Error fetching user loans from DB: %s", exc)
        return []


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


def fetch_latest_session_for_user(user_id: str) -> Optional[Dict[str, Any]]:
    """Retrieves the most recent session row for `user_id` from `public.agent_sessions`."""
    client = get_supabase_client()
    if client:
        try:
            resp = (
                client.table("agent_sessions")
                .select("*")
                .eq("user_id", user_id)
                .order("created_at", desc=True)
                .limit(1)
                .execute()
            )
            if resp.data:
                return resp.data[0]
        except Exception as exc:
            logger.error("Error fetching latest session from DB: %s", exc)

    matching = [s for s in _session_store.values() if s.get("user_id") == user_id]
    if matching:
        matching.sort(key=lambda s: s.get("created_at", ""), reverse=True)
        return matching[0]
    return None
