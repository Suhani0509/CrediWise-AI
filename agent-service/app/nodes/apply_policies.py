"""
app/nodes/apply_policies.py — Node 7: apply permission and safety policies to the action plan.

Filters the suggested_actions list into:
  - Immediately executable (SAFE)
  - Requires user approval (REQUIRES_APPROVAL)
  - Drops prohibited actions entirely (logs them to audit trail)

Generates a unique action_id (UUID4) for every pending action to ensure idempotency.
"""
from __future__ import annotations

import logging
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List

from app.policies.permissions import PermissionLevel, get_permission_level
from app.services.audit_log import append_audit_event
from app.state import ActionStatus, AgentState, PendingAction

logger = logging.getLogger("node.apply_policies")


def node_apply_policies(state: AgentState) -> Dict[str, Any]:
    """
    Node 7 — categorises suggested actions by permission level.

    SAFE actions are added to `approved_action_ids` immediately.
    REQUIRES_APPROVAL actions are added to `pending_actions` awaiting user confirmation.
    PROHIBITED actions are dropped and logged.
    """
    user_id = state.get("user_id", "")
    thread_id = state.get("thread_id", "")
    action_plan = state.get("action_plan") or {}

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_start",
        node_name="apply_policies",
        message="Applying permission and safety policies to the action plan.",
    )

    suggested_actions: List[Dict[str, Any]] = action_plan.get("suggested_actions", [])
    pending_actions: List[PendingAction] = []
    auto_approved_ids: List[str] = []

    for suggestion in suggested_actions:
        action_type = suggestion.get("action_type", "unknown")
        description = suggestion.get("description", "")
        payload = suggestion.get("payload", {})
        level = get_permission_level(action_type)

        action_id = str(uuid.uuid4())

        if level == PermissionLevel.PROHIBITED:
            append_audit_event(
                user_id=user_id,
                thread_id=thread_id,
                event_type="policy_block",
                node_name="apply_policies",
                message=f"Action '{action_type}' is PROHIBITED — dropped.",
                extra={"action_type": action_type},
            )
            continue

        pending: Dict[str, Any] = {
            "action_id": action_id,
            "action_type": action_type,
            "title": suggestion.get("title") or description,
            "description": description,
            "classification": suggestion.get("classification") or ("financial_recommendation" if "recommendation" in action_type else "application_action"),
            "is_blocked": bool(suggestion.get("is_blocked")),
            "missing_requirement": suggestion.get("missing_requirement"),
            "payload": payload,
            "status": ActionStatus.PENDING,
            "requested_at": datetime.now(timezone.utc).isoformat(),
        }

        if level == PermissionLevel.SAFE:
            pending["status"] = ActionStatus.APPROVED
            auto_approved_ids.append(action_id)
        else:
            # REQUIRES_APPROVAL — stays pending until user explicitly approves
            pending["status"] = ActionStatus.PENDING

        pending_actions.append(pending)

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_end",
        node_name="apply_policies",
        message=(
            f"{len(auto_approved_ids)} auto-approved, "
            f"{len(pending_actions) - len(auto_approved_ids)} awaiting user approval."
        ),
    )

    return {
        "pending_actions": pending_actions,
        "approved_action_ids": auto_approved_ids,
        "rejected_action_ids": [],
    }
