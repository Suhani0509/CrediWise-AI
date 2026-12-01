"""
app/nodes/verify_persist.py — Node 10: verify results, persist to DB, schedule follow-up.

This is the final node in the graph. It:
  1. Validates that metrics and llm_output are present and consistent.
  2. Persists the analysis to `public.financial_analysis` (matching live columns).
  3. Updates the agent session status to 'complete' while preserving full checkpoint state.
  4. Schedules a follow-up intent.
"""
from __future__ import annotations

import logging
from typing import Any, Dict

from app.services.audit_log import append_audit_event
from app.services.data_access import save_agent_session, save_financial_analysis
from app.services.scheduler import schedule_follow_up
from app.state import ActionStatus, AgentState

logger = logging.getLogger("node.verify_persist")


def node_verify_persist(state: AgentState) -> Dict[str, Any]:
    """
    Node 10 — verify, persist, and schedule follow-up.
    """
    user_id = state.get("user_id", "")
    thread_id = state.get("thread_id", "")
    metrics = state.get("metrics")
    llm_output = state.get("llm_output")
    action_plan = state.get("action_plan") or {}
    pending_actions = state.get("pending_actions", [])
    execution_results = state.get("execution_results", [])

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_start",
        node_name="verify_persist",
        message="Verifying results and persisting analysis.",
    )

    # Verification: ensure minimum required outputs exist
    if not metrics:
        return {
            "saved_to_db": False,
            "follow_up_scheduled": False,
            "error": "Verification failed — metrics missing.",
        }

    if not llm_output or not llm_output.recommendations:
        logger.warning(
            "llm_output missing or empty for thread %s — persisting metrics only.", thread_id
        )

    # Persist financial analysis using actual live schema columns
    analysis_payload = {
        "credit_health": metrics.overall_health_score,
        "credit_score": metrics.estimated_cibil_score,
        "utilization": metrics.utilization_pct,
        "loan_readiness": metrics.loan_readiness_pct,
        "health": llm_output.health_evaluation if llm_output else "Unknown",
        "recommendations": llm_output.recommendations if llm_output else [],
        "recommendations_source": action_plan.get("recommendations_source", "deterministic_fallback"),
    }
    saved = save_financial_analysis(user_id, analysis_payload)

    # Determine final session status without wiping checkpoint["state"]
    if state.get("error"):
        session_status = "failed"
    elif pending_actions and all(a.get("status") == ActionStatus.REJECTED for a in pending_actions):
        session_status = "rejected"
    else:
        session_status = "complete"

    persisted_state = dict(state)
    persisted_state["saved_to_db"] = saved

    save_agent_session(
        thread_id=thread_id,
        user_id=user_id,
        checkpoint={"state": persisted_state},
        status=session_status,
        metadata={
            "pending_actions": pending_actions,
            "execution_results": execution_results,
        },
    )

    # Schedule follow-up (7 days for healthy, 3 days for at-risk)
    follow_up_days = 3 if metrics.overall_health_score < 60 else 7
    follow_up_time = schedule_follow_up(
        user_id=user_id,
        thread_id=thread_id,
        days_from_now=follow_up_days,
        reason="Periodic credit health re-assessment",
    )

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_end",
        node_name="verify_persist",
        message=f"Analysis persisted ({saved}). Follow-up: {follow_up_time}.",
    )

    return {
        "saved_to_db": saved,
        "follow_up_scheduled": follow_up_time is not None,
    }
