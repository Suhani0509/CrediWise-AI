"""
app/nodes/classify_task.py — Node 3: classify the incoming financial request.

Routing is deterministic — keyword matching on request_text + profile state.
No LLM is called here so latency and cost are zero for classification.
"""
from __future__ import annotations

import logging
from typing import Any, Dict

from app.services.audit_log import append_audit_event
from app.state import AgentState, TaskType

logger = logging.getLogger("node.classify_task")

# Keyword sets for classification
_OBLIGATION_KEYWORDS = {
    "emi", "due date", "payment due", "obligation", "loan payment",
    "credit card bill", "upcoming payment", "minimum due",
}
_GOAL_KEYWORDS = {
    "goal", "target", "save", "invest", "dream", "plan", "future",
    "retirement", "home loan", "car loan", "education loan",
}
_CASH_FLOW_KEYWORDS = {
    "income", "salary", "cash flow", "expense", "budget", "spend",
    "spending", "afford", "can i buy",
}
_APPROVAL_KEYWORDS = {
    "approve", "confirm", "execute", "proceed", "go ahead", "allow",
}


def _classify_from_text(text: str) -> TaskType:
    lower = text.lower()
    if any(k in lower for k in _APPROVAL_KEYWORDS):
        return TaskType.APPROVAL_CHECK
    if any(k in lower for k in _OBLIGATION_KEYWORDS):
        return TaskType.OBLIGATIONS
    if any(k in lower for k in _GOAL_KEYWORDS):
        return TaskType.GOAL_PLANNING
    if any(k in lower for k in _CASH_FLOW_KEYWORDS):
        return TaskType.CASH_FLOW
    return TaskType.CREDIT_ANALYSIS


def node_classify_task(state: AgentState) -> Dict[str, Any]:
    """
    Node 3 — classifies the task type from request_text (if provided)
    or defaults to CREDIT_ANALYSIS.
    """
    user_id = state.get("user_id", "")
    thread_id = state.get("thread_id", "")
    request_text = state.get("request_text") or ""

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_start",
        node_name="classify_task",
        message="Classifying financial task.",
    )

    task_type = (
        _classify_from_text(request_text)
        if request_text.strip()
        else TaskType.CREDIT_ANALYSIS
    )

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_end",
        node_name="classify_task",
        message=f"Task classified as: {task_type.value}.",
    )

    return {"task_type": task_type}
