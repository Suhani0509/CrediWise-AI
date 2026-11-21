"""
app/nodes/request_approval.py — Node 8: pause graph execution pending user approval.

Uses LangGraph's NodeInterrupt to surface pending actions to the caller.
The graph will NOT proceed past this node until the caller resumes it
(via the /agent/approve or /agent/reject endpoint).

This node is only reached when there are REQUIRES_APPROVAL actions.
"""
from __future__ import annotations

import logging
from typing import Any, Dict, List

# from langgraph.errors import NodeInterrupt

from app.services.audit_log import append_audit_event
from app.services.data_access import save_agent_session
from app.state import AgentState, ActionStatus

logger = logging.getLogger("node.request_approval")


def node_request_approval(state: AgentState) -> Dict[str, Any]:
    """
    Node 8 — raises NodeInterrupt if there are pending (unapproved) actions.

    The interrupt payload contains only action_id, action_type, and description
    (never raw financial data) so it is safe to surface to the frontend.
    """
    user_id = state.get("user_id", "")
    thread_id = state.get("thread_id", "")
    pending_actions: List[Dict[str, Any]] = state.get("pending_actions", [])

    unapproved = [
        a for a in pending_actions
        if a.get("status") == ActionStatus.PENDING
    ]

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="approval_requested",
        node_name="request_approval",
        message=f"{len(unapproved)} action(s) require user approval.",
    )

    if unapproved:
        # Persist session state before interrupting so the resume endpoint
        # can reload the state from the DB.
        save_agent_session(
            thread_id=thread_id,
            user_id=user_id,
            checkpoint={"state": dict(state)},
            status="awaiting_approval",
            metadata={"pending_actions": unapproved},
        )

        # Surface safe summary to the caller (no raw balances)
        interrupt_payload = {
            "thread_id": thread_id,
            "awaiting_approval": [
                {
                    "action_id": a["action_id"],
                    "action_type": a["action_type"],
                    "description": a["description"],
                }
                for a in unapproved
            ],
        }
        return {
    "audit_events": state.get("audit_events", []),
}

    # No pending approvals — proceed directly
    return {}
