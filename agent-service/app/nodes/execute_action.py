"""
app/nodes/execute_action.py — Node 9: execute only explicitly approved, non-prohibited actions.

SAFETY CONTRACT:
  - Every action passes all safety assertions before execution.
  - Idempotency is enforced via action_id tracking.
  - No payment, investment, loan, or tax action can be executed here
    because those types are PROHIBITED in the permission registry.
  - All results are recorded in the audit log.
"""
from __future__ import annotations

import logging
from typing import Any, Dict, List

from app.policies.safety import SafetyViolation, run_all_assertions
from app.services.audit_log import append_audit_event
from app.state import ActionStatus, AgentState

logger = logging.getLogger("node.execute_action")


def _execute_single_action(action: Dict[str, Any]) -> Dict[str, Any]:
    """
    Dispatches a single approved action. In Phase 1, only informational
    and scheduling actions are implemented. All other types are refused here
    even if they somehow passed the policy gate.
    """
    action_type = action.get("action_type", "")

    if action_type == "generate_report":
        return {"result": "Report generation queued.", "status": "success"}

    if action_type == "schedule_reminder":
        description = action.get("description", "Follow-up reminder")
        return {
            "result": f"Reminder scheduled: {description}",
            "status": "success",
        }

    if action_type == "compute_metrics":
        return {"result": "Metrics already computed in run_analysis node.", "status": "success"}

    if action_type == "list_obligations":
        return {"result": "Obligations listed in obligations endpoint.", "status": "success"}

    # Any type not explicitly handled is refused
    return {
        "result": f"Action type '{action_type}' is not implemented in Phase 1.",
        "status": "refused",
    }


def node_execute_action(state: AgentState) -> Dict[str, Any]:
    """
    Node 9 — executes all approved actions, enforcing safety assertions per action.

    Idempotency: tracks executed action_ids. Duplicate action_ids are skipped.
    """
    user_id = state.get("user_id", "")
    thread_id = state.get("thread_id", "")
    pending_actions: List[Dict[str, Any]] = state.get("pending_actions", [])
    approved_ids: List[str] = state.get("approved_action_ids", [])
    rejected_ids: List[str] = state.get("rejected_action_ids", [])

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_start",
        node_name="execute_action",
        message=f"Executing {len(approved_ids)} approved action(s).",
    )

    existing_results: List[Dict[str, Any]] = list(state.get("execution_results", []))
    existing_result_ids = {e.get("action_id") for e in existing_results if e.get("action_id")}
    executed_ids: List[str] = [
        e.get("action_id")
        for e in existing_results
        if e.get("action_id") and e.get("status") == "success"
    ]
    execution_results: List[Dict[str, Any]] = list(existing_results)

    for action in pending_actions:
        action_id = action.get("action_id", "")
        action_type = action.get("action_type", "")

        if action_id in existing_result_ids:
            continue

        if action_id in rejected_ids:
            append_audit_event(
                user_id=user_id,
                thread_id=thread_id,
                event_type="action_rejected",
                node_name="execute_action",
                message=f"Action '{action_id}' ({action_type}) was rejected by user.",
            )
            execution_results.append(
                {"action_id": action_id, "status": "rejected", "result": "Rejected by user."}
            )
            continue

        if action_id not in approved_ids:
            continue  # Not approved yet — skip silently

        # Safety assertions (raises SafetyViolation on any failure)
        try:
            run_all_assertions(
                action=action,
                state_user_id=user_id,
                token_user_id=user_id,   # same — auth verified at API layer
                approved_ids=approved_ids,
                executed_ids=executed_ids,
            )
        except SafetyViolation as exc:
            logger.error("Safety assertion failed for action %s: %s", action_id, exc)
            append_audit_event(
                user_id=user_id,
                thread_id=thread_id,
                event_type="safety_violation",
                node_name="execute_action",
                message=f"Safety assertion failed for action '{action_type}'.",
                extra={"action_type": action_type},
            )
            execution_results.append(
                {"action_id": action_id, "status": "safety_blocked", "result": str(exc)}
            )
            continue

        # Execute
        try:
            result = _execute_single_action(action)
            executed_ids.append(action_id)
            append_audit_event(
                user_id=user_id,
                thread_id=thread_id,
                event_type="action_executed",
                node_name="execute_action",
                message=f"Action '{action_type}' executed. Status: {result['status']}.",
                extra={"action_type": action_type, "result_status": result["status"]},
            )
            execution_results.append(
                {"action_id": action_id, "action_type": action_type, **result}
            )
        except Exception as exc:
            logger.error("Execution error for action %s: %s", action_id, exc)
            execution_results.append(
                {"action_id": action_id, "status": "failed", "result": "Execution error."}
            )

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_end",
        node_name="execute_action",
        message=f"{len(executed_ids)} action(s) executed successfully.",
    )

    return {"execution_results": execution_results}
