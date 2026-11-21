"""
app/nodes/detect_risks.py — Node 5: evaluate metrics to flag high-risk patterns.
"""
from __future__ import annotations

import logging
from typing import Any, Dict, List

from app.services.audit_log import append_audit_event
from app.state import AgentState

logger = logging.getLogger("node.detect_risks")


def node_detect_risks(state: AgentState) -> Dict[str, Any]:
    """
    Node 5 — rule-based risk detection. Returns a list of human-readable
    risk strings that are safe to include in audit logs (no raw financials).
    """
    user_id = state.get("user_id", "")
    thread_id = state.get("thread_id", "")
    profile = state.get("profile")
    metrics = state.get("metrics")

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_start",
        node_name="detect_risks",
        message="Evaluating risk patterns.",
    )

    risks: List[str] = []

    if metrics:
        if metrics.utilization_pct > 30.0:
            risks.append(
                f"High credit utilization: {metrics.utilization_pct:.1f}% (recommended ≤ 30%)"
            )
        if metrics.debt_ratio_pct > 40.0:
            risks.append(
                f"Elevated debt-to-income ratio: {metrics.debt_ratio_pct:.1f}%"
            )
        if metrics.loan_readiness_pct < 50.0:
            risks.append("Low loan readiness — avoid new credit applications.")
        if (
            metrics.cash_flow
            and metrics.cash_flow.is_available
            and metrics.cash_flow.status == "Deficit"
        ):
            risks.append(
                f"Negative monthly cash flow: Monthly deficit of ₹{abs(metrics.cash_flow.net_disposable_income):,.2f}."
            )

    if profile:
        if profile.missed_payments > 0:
            risks.append(
                f"Recorded missed payments: {profile.missed_payments}"
            )
        if profile.credit_enquiries > 2:
            risks.append(
                f"High enquiry volume: {profile.credit_enquiries} hard inquiries in past 6 months"
            )

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_end",
        node_name="detect_risks",
        message=f"{len(risks)} risk(s) detected.",
    )

    return {"risks_detected": risks}
