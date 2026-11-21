"""
app/nodes/run_analysis.py — Node 4: execute deterministic financial analysis engine.

Runs all deterministic mathematical tools across:
  - DTI (Debt-to-Income) based on monthly commitments
  - Aggregate and per-card credit utilization
  - Monthly cash flow (net disposable income, essential vs discretionary)
  - Algorithmic debt payoff planning (Avalanche and Snowball)
  - Educational credit health heuristic

All calculations are 100% deterministic — no LLMs or external network calls are used.
"""
from __future__ import annotations

import logging
from typing import Any, Dict, List

from app.services.audit_log import append_audit_event
from app.state import AgentState
from app.tools.calculators import calculate_financial_metrics

logger = logging.getLogger("node.run_analysis")


def node_run_analysis(state: AgentState) -> Dict[str, Any]:
    """
    Node 4 — computes comprehensive financial metrics using only deterministic code.
    Records calculation limitations and missing profile fields cleanly.
    """
    user_id = state.get("user_id", "")
    thread_id = state.get("thread_id", "")
    profile = state.get("profile")

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_start",
        node_name="run_analysis",
        message="Running deterministic financial metric calculations.",
    )

    if not profile:
        return {"error": "Cannot run analysis — profile is missing."}

    try:
        metrics = calculate_financial_metrics(profile)
    except Exception as exc:
        logger.error("Metric calculation failed: %s", exc)
        return {"error": f"Metric calculation error: {exc}"}

    # Record any calculation limitations in audit trail
    if metrics.calculation_limitations:
        append_audit_event(
            user_id=user_id,
            thread_id=thread_id,
            event_type="calculation_limitations",
            node_name="run_analysis",
            message=f"{len(metrics.calculation_limitations)} limitation(s) noted due to incomplete profile data.",
            extra={"limitations": metrics.calculation_limitations[:3]},
        )

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_end",
        node_name="run_analysis",
        message="Deterministic financial analysis completed successfully.",
    )

    # Merge missing fields identified by analysis
    existing_missing = state.get("missing_fields", [])
    combined_missing = list(dict.fromkeys(existing_missing + metrics.missing_profile_data))

    return {
        "metrics": metrics,
        "missing_fields": combined_missing,
    }
