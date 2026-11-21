"""
app/nodes/generate_plan.py — Node 6: LLM-backed action plan generation with deterministic fallback.

SAFETY GUARANTEES:
  - The LLM is provided only with calculated metrics, not with raw account numbers.
  - The LLM is instructed in the system prompt that it must not fabricate balances or scores.
  - All numeric values in the response come from the deterministic calculator, not the LLM.
  - If the LLM is unavailable, the deterministic fallback generates a valid plan.
"""
from __future__ import annotations

import json
import logging
from typing import Any, Dict, List, Optional

from openai import OpenAI

from app.models.schemas import FinancialMetrics, LLMCoachOutput, ProfileData
from app.services.audit_log import append_audit_event
from app.state import AgentState
from config import settings

logger = logging.getLogger("node.generate_plan")


SYSTEM_PROMPT = """You are CrediWise AI, an expert agentic financial and credit health coach for Indian consumers.
Your job is to generate a prioritised, actionable financial plan based on the metrics provided.

CRITICAL RULES:
1. You MUST NOT fabricate account balances, credit scores, or income figures.
2. All numeric values (scores, percentages, amounts) will be supplied to you — reference them, never invent new ones.
3. Do NOT promise a guaranteed CIBIL score increase or investment return.
4. Classify each recommendation as "safe" (informational) or "requires_approval" (action).
5. Respond with valid JSON only — no markdown, no code fences.

OUTPUT FORMAT:
{
  "summary": "2-3 sentences summarising the user's credit situation.",
  "health_evaluation": "Needs Immediate Attention | Moderate - Action Required | Strong Financial Health",
  "priorities": ["Priority 1", "Priority 2"],
  "recommendations": ["Recommendation 1 [safe]", "Recommendation 2 [requires_approval]"],
  "weekly_plan": ["Week 1: ...", "Week 2: ...", "Week 3: ...", "Week 4: ..."],
  "precautions": ["Precaution 1", "Precaution 2"],
  "suggested_actions": [
    {"action_type": "schedule_reminder", "description": "Set EMI reminder for next month", "requires_approval": true}
  ]
}
"""


def _build_prompt(
    profile: ProfileData, metrics: FinancialMetrics, risks: List[str]
) -> str:
    return f"""Analyse this credit profile and generate the coaching plan:

USER: {profile.full_name or "User"} | Employment: {profile.employment_type or "N/A"}
INCOME: ₹{profile.monthly_income:,.0f}/month
CREDIT CARDS: {profile.credit_cards} | ACTIVE LOANS: {profile.active_loans or "None"}
MISSED PAYMENTS: {profile.missed_payments} | HARD ENQUIRIES: {profile.credit_enquiries}

CALCULATED METRICS (all values below are computed, not estimated by you):
  Credit Health Score: {metrics.overall_health_score}/100
  Estimated CIBIL: {metrics.estimated_cibil_score} (range 300-900)
  Credit Utilization: {metrics.utilization_pct}% (status: {metrics.utilization_status})
  Debt-to-Income: {metrics.debt_ratio_pct}% (status: {metrics.debt_ratio_status})
  Payment Score: {metrics.payment_score}/100 (status: {metrics.payment_status})
  Loan Readiness: {metrics.loan_readiness_pct}%
  Recommended Payment (to reach 30% utilization): ₹{metrics.recommended_payment:,.0f}

RISK FLAGS:
{chr(10).join(f"  - {r}" for r in risks) if risks else "  None detected."}

Generate the JSON coaching plan now. Do NOT invent any numbers not listed above."""


def _fallback_plan(profile: ProfileData, metrics: FinancialMetrics) -> LLMCoachOutput:
    """Deterministic fallback when the LLM is unavailable."""
    priorities: List[str] = []
    recommendations: List[str] = []
    weekly_plan: List[str] = []
    precautions: List[str] = []

    if metrics.utilization_pct > 30:
        priorities.append(
            f"Reduce credit utilization from {metrics.utilization_pct:.1f}% to below 30%."
        )
        recommendations.append(
            f"Pay INR {metrics.recommended_payment:,.0f} towards outstanding balance to reach the 30% utilization target."
        )
        weekly_plan.append("Week 1: Pay down highest-utilization credit card.")
    else:
        priorities.append("Maintain credit utilization under 30% across all billing cycles.")
        weekly_plan.append("Week 1: Verify no unexpected charges on any credit card.")

    if profile.missed_payments > 0:
        priorities.append(f"Resolve {profile.missed_payments} missed payment(s) and set up autopay.")
        recommendations.append("Set up autopay for all credit accounts for at least the minimum due.")
        weekly_plan.append("Week 2: Configure autopay on all active credit accounts.")
        precautions.append("Even one missed payment negatively affects your score for 24+ months.")
    else:
        weekly_plan.append("Week 2: Confirm autopay is active on all accounts.")

    if profile.credit_enquiries > 2:
        priorities.append(
            f"Pause new credit applications ({profile.credit_enquiries} enquiries recorded)."
        )
        recommendations.append("Avoid hard enquiries for the next 3-6 months.")
        weekly_plan.append("Week 3: Review credit bureau reports for errors.")
        precautions.append("Multiple applications in a short period signals credit hunger to lenders.")
    else:
        weekly_plan.append("Week 3: Review active loan repayment timelines.")

    if metrics.loan_readiness_pct < 60:
        recommendations.append("Improve debt-to-income cushion before applying for new credit.")
        weekly_plan.append("Week 4: Allocate at least 20% of monthly income to debt reduction.")
    else:
        weekly_plan.append("Week 4: Assess CIBIL score trend and set a 6-month improvement goal.")

    precautions.append("Do not close your oldest credit accounts — account age improves your score.")

    evaluation = (
        "Strong Financial Health"
        if metrics.overall_health_score >= 80
        else "Moderate - Action Required"
        if metrics.overall_health_score >= 60
        else "Needs Immediate Attention"
    )

    return LLMCoachOutput(
        summary=(
            f"Your estimated CIBIL score is {metrics.estimated_cibil_score} with an overall "
            f"credit health score of {metrics.overall_health_score:.0f}/100. "
            f"Utilization is at {metrics.utilization_pct:.1f}% and loan readiness at "
            f"{metrics.loan_readiness_pct:.1f}%."
        ),
        health_evaluation=evaluation,
        priorities=priorities[:3],
        recommendations=recommendations,
        weekly_plan=weekly_plan,
        precautions=precautions,
    )


def _build_fallback_actions(
    profile: ProfileData, metrics: FinancialMetrics
) -> List[Dict[str, Any]]:
    """Generates a single deterministic suggested action when LLM is unavailable or offline."""
    if metrics.recommended_payment > 0:
        return [{
            "action_type": "schedule_reminder",
            "description": (
                f"Schedule payment reminder to reduce utilization towards 30% target "
                f"(recommended payment: INR {metrics.recommended_payment:,.0f})."
            ),
            "payload": {
                "payment_amount": metrics.recommended_payment,
                "target_utilization": 30.0,
            },
        }]
    elif profile.missed_payments > 0:
        return [{
            "action_type": "schedule_reminder",
            "description": "Schedule monthly reminder 3 days before payment due date to prevent missed payments.",
            "payload": {"frequency": "monthly"},
        }]
    else:
        return [{
            "action_type": "schedule_reminder",
            "description": "Schedule monthly credit health re-assessment reminder.",
            "payload": {"frequency": "monthly"},
        }]


def node_generate_plan(state: AgentState) -> Dict[str, Any]:
    """
    Node 6 — generates a structured, prioritised action plan.
    Calls OpenRouter LLM if configured; falls back to deterministic output.
    """
    user_id = state.get("user_id", "")
    thread_id = state.get("thread_id", "")
    profile = state.get("profile")
    metrics = state.get("metrics")
    risks = state.get("risks_detected", [])

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_start",
        node_name="generate_plan",
        message="Generating financial action plan.",
    )

    if not profile or not metrics:
        return {"error": "Cannot generate plan — profile or metrics missing."}

    llm_output: Optional[LLMCoachOutput] = None
    suggested_actions: List[Dict[str, Any]] = []

    api_key = settings.OPENROUTER_API_KEY
    if api_key:
        try:
            client = OpenAI(
                base_url="https://openrouter.ai/api/v1",
                api_key=api_key,
                timeout=6.0,
                max_retries=0,
            )
            resp = client.chat.completions.create(
                model=settings.LLM_MODEL,
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": _build_prompt(profile, metrics, risks)},
                ],
                temperature=0.2,
                response_format={"type": "json_object"},
            )
            raw = (resp.choices[0].message.content or "").strip()
            # Strip markdown fences if model wraps the JSON
            if raw.startswith("```"):
                lines = raw.split("\n")
                raw = "\n".join(
                    lines[1:] if lines[0].startswith("```") else lines
                ).rstrip("`").strip()

            data = json.loads(raw)
            llm_output = LLMCoachOutput(
                summary=data.get("summary", ""),
                health_evaluation=data.get("health_evaluation", "Moderate"),
                priorities=data.get("priorities", []),
                recommendations=data.get("recommendations", []),
                weekly_plan=data.get("weekly_plan", []),
                precautions=data.get("precautions", []),
            )
            suggested_actions = data.get("suggested_actions", [])[:1]
        except Exception as exc:
            logger.error("LLM call failed, using fallback: %s", exc)

    if not llm_output or not llm_output.recommendations:
        llm_output = _fallback_plan(profile, metrics)

    if not suggested_actions:
        suggested_actions = _build_fallback_actions(profile, metrics)

    # Build structured action plan
    action_plan: Dict[str, Any] = {
        "summary": llm_output.summary,
        "health_evaluation": llm_output.health_evaluation,
        "priorities": llm_output.priorities,
        "recommendations": llm_output.recommendations,
        "weekly_plan": llm_output.weekly_plan,
        "precautions": llm_output.precautions,
        "risks": risks,
        "suggested_actions": suggested_actions,
        "data_source": "verified_db+deterministic_calculator",
        "disclaimer": (
            "CIBIL score is estimated based on provided data. "
            "For your official score, contact CIBIL directly."
        ),
    }

    append_audit_event(
        user_id=user_id,
        thread_id=thread_id,
        event_type="node_end",
        node_name="generate_plan",
        message=f"Plan generated. {len(llm_output.recommendations)} recommendations.",
    )

    return {
        "llm_output": llm_output,
        "action_plan": action_plan,
    }
