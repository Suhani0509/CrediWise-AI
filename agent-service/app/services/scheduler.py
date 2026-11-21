"""
app/services/scheduler.py — Follow-up job scheduling stub.

In Phase 1 this records the intent to schedule a follow-up in the audit log
and in the agent_sessions metadata. In Phase 2 this can be wired to
APScheduler, Celery, or a Supabase Edge Function cron.
"""
from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

logger = logging.getLogger("scheduler")


def schedule_follow_up(
    user_id: str,
    thread_id: str,
    days_from_now: int = 7,
    reason: str = "Periodic credit health re-check",
) -> Optional[str]:
    """
    Records a follow-up intent.

    Returns the ISO-8601 target datetime string, or None on failure.
    Does NOT currently dispatch an actual job (Phase 1 stub).
    """
    try:
        target = datetime.now(timezone.utc) + timedelta(days=days_from_now)
        target_iso = target.isoformat()
        logger.info(
            "Follow-up scheduled for user %s at %s — reason: %s",
            user_id,
            target_iso,
            reason,
        )
        return target_iso
    except Exception as exc:
        logger.warning("Could not schedule follow-up: %s", exc)
        return None
