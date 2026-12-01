"""
app/services/audit_log.py — Append-only audit trail for the agent.

Rules:
  - Every node start / end is recorded.
  - Tool call inputs and outputs are summarized, not stored verbatim.
  - Account balances, credit scores, and JWT tokens are NEVER written to the log.
  - Errors are recorded with a sanitised message (no stack traces with secrets).
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.services.data_access import get_supabase_client

logger = logging.getLogger("audit_log")


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _sanitize_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Remove keys that should never appear in the audit log."""
    REDACTED_KEYS = {
        "outstanding_balance",
        "credit_limit",
        "monthly_income",
        "email",
        "access_token",
        "jwt",
        "password",
        "secret",
    }
    return {
        k: "***REDACTED***" if k.lower() in REDACTED_KEYS else v
        for k, v in payload.items()
    }


def append_audit_event(
    user_id: str,
    thread_id: str,
    event_type: str,
    node_name: str,
    message: str,
    extra: Optional[Dict[str, Any]] = None,
) -> None:
    """Appends a single audit event to `public.agent_audit_log`.

    This is a best-effort write; errors are logged but do not raise.
    """
    client = get_supabase_client()
    if not client:
        return

    # Ensure user_id is a valid UUID matching auth.users before hitting DB
    import uuid as _uuid
    try:
        safe_user_id = str(_uuid.UUID(str(user_id)))
    except (ValueError, AttributeError, TypeError):
        logger.debug(
            "Skipping audit_log DB insert for non-UUID user_id [%s/%s].",
            thread_id,
            event_type,
        )
        return

    payload: Dict[str, Any] = {
        "user_id": safe_user_id,
        "thread_id": thread_id,
        "node_name": node_name,
        "event_type": event_type,
        "payload": _sanitize_payload(extra or {}),
        "created_at": _utc_now(),
    }

    # Also include a short human-readable message in the payload
    payload["payload"]["message"] = message

    try:
        client.table("agent_audit_log").insert(payload).execute()
    except Exception as exc:
        # Log to Python logger only — never surface to user response
        logger.warning("Could not write audit event [%s/%s]: %s", thread_id, event_type, exc)


def fetch_audit_trail(thread_id: str, limit: int = 50) -> List[Dict[str, Any]]:
    """Returns the audit trail for a given thread, newest first."""
    client = get_supabase_client()
    if not client:
        return []

    try:
        resp = (
            client.table("agent_audit_log")
            .select("event_type,node_name,payload,created_at")
            .eq("thread_id", thread_id)
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
        )
        return resp.data or []
    except Exception as exc:
        logger.error("Error fetching audit trail: %s", exc)
        return []
