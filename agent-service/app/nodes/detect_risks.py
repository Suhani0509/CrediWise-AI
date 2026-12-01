"""
app/nodes/detect_risks.py — Node 5: evaluate metrics, cards, and loans to flag risk patterns.
"""
from __future__ import annotations

import logging
from datetime import date
from typing import Any, Dict, List

from app.services.audit_log import append_audit_event
from app.state import AgentState

logger = logging.getLogger("node.detect_risks")


def node_detect_risks(state: AgentState) -> Dict[str, Any]:
    """
    Node 5 — rule-based risk detection across aggregate metrics, per-card utilization,
    true DTI, and loan repayment obligations.
    """
    user_id = state.get("user_id", "")
    thread_id = state.get("thread_id", "")
    profile = state.get("profile")
    metrics = state.get("metrics")
    loans = state.get("loans", [])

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
                f"High credit utilization: {metrics.utilization_pct:.1f}% (recommended <= 30%)"
            )

        for card in getattr(metrics, "card_utilizations", []) or []:
            if card.utilization_pct > 50.0 and len(metrics.card_utilizations) > 1:
                risks.append(
                    f"Single-card spike on {card.name}: {card.utilization_pct:.1f}% utilization"
                )

        if metrics.dti and metrics.dti.is_available and metrics.dti.dti_pct is not None:
            if metrics.dti.dti_pct > 40.0:
                risks.append(
                    f"Elevated monthly Debt-to-Income ratio: {metrics.dti.dti_pct:.1f}%"
                )
        elif metrics.debt_ratio_pct > 40.0:
            risks.append(
                f"Elevated balance-to-income ratio: {metrics.debt_ratio_pct:.1f}%"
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

    # Check individual loan due dates and statuses
    today = date.today()
    for loan in loans or []:
        lender = loan.get("lender_name") or loan.get("loan_type") or "Active Loan"
        status = str(loan.get("status") or "").lower()
        due_str = loan.get("due_date")
        if status in ("overdue", "missed"):
            risks.append(f"Loan '{lender}' is marked {status} — address immediately to protect payment history.")
        elif due_str and status != "paid":
            try:
                due_dt = date.fromisoformat(str(due_str)[:10])
                days_left = (due_dt - today).days
                if days_left < 0:
                    risks.append(f"Loan '{lender}' EMI was due {abs(days_left)} day(s) ago ({due_str}).")
                elif days_left <= 5:
                    risks.append(f"Upcoming EMI due soon for '{lender}' in {days_left} day(s) ({due_str}).")
            except Exception:
                pass

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_end",
        node_name="detect_risks",
        message=f"{len(risks)} risk(s) detected.",
    )

    return {"risks_detected": risks}
