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
from app.services.data_access import fetch_loans_for_user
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
    profile: ProfileData,
    metrics: FinancialMetrics,
    risks: List[str],
    loans: Optional[List[Dict[str, Any]]] = None,
) -> str:
    dti_line = (
        f"True Monthly DTI: {metrics.dti.dti_pct}% (₹{metrics.dti.total_monthly_debt:,.0f}/mo debt vs ₹{metrics.dti.gross_monthly_income:,.0f}/mo income)"
        if metrics.dti and metrics.dti.is_available
        else f"Balance-to-Income Ratio (EMI obligations unrecorded): {metrics.debt_ratio_pct}% ({metrics.debt_ratio_status})"
    )

    cash_flow_line = (
        f"Net Monthly Disposable Cash Flow: ₹{metrics.cash_flow.net_disposable_income:,.0f} ({metrics.cash_flow.status})"
        if metrics.cash_flow and metrics.cash_flow.is_available
        else "Monthly Cash Flow: Unavailable (expense breakdown not recorded)"
    )

    cards_section = ""
    if metrics.card_utilizations:
        cards_lines = [
            f"  - {c.name}: ₹{c.balance:,.0f} / ₹{c.credit_limit:,.0f} ({c.utilization_pct:.1f}% - {c.status})"
            for c in metrics.card_utilizations
        ]
        cards_section = "\nCREDIT CARDS:\n" + "\n".join(cards_lines)

    loans_section = ""
    if loans:
        loan_lines = [
            f"  - {l.get('lender_name') or l.get('loan_type')}: EMI ₹{float(l.get('emi') or 0):,.0f}, Due {l.get('due_date') or 'N/A'}, Status {l.get('status') or 'upcoming'}"
            for l in loans
        ]
        loans_section = "\nREGISTERED LOANS:\n" + "\n".join(loan_lines)

    return f"""Analyse this credit profile and generate the coaching plan:

USER: {profile.full_name or "User"} | Employment: {profile.employment_type or "N/A"}
INCOME: ₹{profile.monthly_income:,.0f}/month
CREDIT CARDS: {profile.credit_cards} | ACTIVE LOANS: {profile.active_loans or "None"}
MISSED PAYMENTS: {profile.missed_payments} | HARD ENQUIRIES: {profile.credit_enquiries}

CALCULATED METRICS (all values below are deterministic Python calculations, not estimated by you):
  Credit Health Score: {metrics.overall_health_score}/100
  Estimated CIBIL: {metrics.estimated_cibil_score} (range 300-900 — educational simulation only)
  Credit Utilization: {metrics.utilization_pct}% (status: {metrics.utilization_status})
  {dti_line}
  {cash_flow_line}
  Payment Score: {metrics.payment_score}/100 (status: {metrics.payment_status})
  Loan Readiness: {metrics.loan_readiness_pct}%
  Recommended Card Paydown (to reach 30% utilization): ₹{metrics.recommended_payment:,.0f}{cards_section}{loans_section}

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

    if not recommendations:
        recommendations.append(
            f"Keep your {metrics.utilization_pct:.1f}% credit utilization under 30% (aim for under 10% before statement generation) to sustain your {metrics.loan_readiness_pct:.0f}% loan readiness."
        )
        if profile.active_loans and profile.active_loans.lower() != "none":
            recommendations.append(
                f"Maintain timely EMI repayments on your {profile.active_loans} to protect your {metrics.payment_score:.0f}/100 payment history score."
            )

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
    profile: ProfileData,
    metrics: FinancialMetrics,
    user_id: str = "",
    loans: Optional[List[Dict[str, Any]]] = None,
) -> List[Dict[str, Any]]:
    """Generates actions conforming to the strict CrediWise approval contract."""
    actions: List[Dict[str, Any]] = []

    # Use loans already loaded in state when available, otherwise query Supabase
    resolved_loans = loans if loans is not None else (fetch_loans_for_user(user_id) if user_id else [])
    loans_with_due_date = [
        l for l in resolved_loans
        if l.get("due_date") and str(l.get("status") or "").lower() != "paid"
    ]

    has_active_loan_profile = (
        bool(profile.active_loans)
        and profile.active_loans.lower() != "none"
    )

    if loans_with_due_date:
        # ACTION TYPE 1 — Supported application action with real loan
        loan = loans_with_due_date[0]
        lender = loan.get("lender_name") or loan.get("loan_type") or "Active Loan"
        due_str = str(loan.get("due_date"))
        interval = loan.get("reminder_days_before") or 5
        actions.append({
            "action_type": "schedule_reminder",
            "title": f"Schedule EMI Reminder for {lender}",
            "description": f"Create an in-app reminder {interval} days before your EMI due date ({due_str}).",
            "classification": "application_action",
            "requires_approval": True,
            "is_blocked": False,
            "payload": {
                "loan_id": str(loan.get("id")),
                "lender_name": lender,
                "loan_type": loan.get("loan_type") or "Loan",
                "due_date": due_str,
                "reminder_days_before": interval,
                "delivery_channel": "in_app",
                "what_it_does": f"Creates a persistent in-app notification {interval} days before {due_str}.",
                "why_recommended": "Scheduling alerts prevents accidental missed payments and protects your payment track record.",
                "user_data_used": f"Next EMI due date ({due_str}) and lender ({lender}) from your Repayment Planner.",
                "required_information": "Valid loan record with confirmed due date.",
                "expected_outcome": f"Active reminder alert scheduled for {interval} days before {due_str}.",
                "is_reversible": True,
            },
        })
    elif has_active_loan_profile:
        # ACTION TYPE 1 (BLOCKED) — Missing repayment schedule
        actions.append({
            "action_type": "schedule_reminder",
            "title": f"Set payment reminder for {profile.active_loans}",
            "description": f"Repayment schedule unlinked. Due date required before reminder can be scheduled.",
            "classification": "application_action",
            "requires_approval": True,
            "is_blocked": True,
            "missing_requirement": "Due date missing. Please add your loan details in Repayment Planner first.",
            "payload": {
                "status": "blocked_missing_data",
                "loan_name": profile.active_loans,
                "what_it_does": "Cannot schedule reminder without a verified repayment due date.",
                "why_recommended": "CrediWise does not execute incomplete actions or fabricate due dates.",
                "user_data_used": "Profile active loans indicator.",
                "required_information": "Configure next EMI due date in Repayment Planner.",
                "expected_outcome": "Action remains blocked until due date is entered.",
                "is_reversible": False,
            },
        })

    # ACTION TYPE 2 — Financial recommendation (advice only)
    if metrics.recommended_payment > 0:
        actions.append({
            "action_type": "financial_recommendation",
            "title": f"Pay ₹{metrics.recommended_payment:,.0f} towards credit card balance",
            "description": f"Financial recommendation — no payment will be made. Target utilization < 30%.",
            "classification": "financial_recommendation",
            "requires_approval": True,
            "is_blocked": False,
            "payload": {
                "recommended_amount": metrics.recommended_payment,
                "target_utilization": 30.0,
                "what_it_does": "Financial advice only. CrediWise will never debit your bank account or execute transfers.",
                "why_recommended": "Credit utilization accounts for 30% of your CIBIL score. Lowering it improves standing rapidly.",
                "user_data_used": f"Credit card balance (₹{profile.outstanding_balance:,.0f}) and limit (₹{profile.credit_limit:,.0f}).",
                "required_information": "None (advisory record only).",
                "expected_outcome": "Recommendation marked as accepted. You must make the payment directly through your bank or card app.",
                "is_reversible": True,
            },
        })

    if not actions:
        actions.append({
            "action_type": "financial_recommendation",
            "title": "Review Credit Profile & Verify Account Standing",
            "description": "Financial recommendation — maintain on-time payment track record across all accounts.",
            "classification": "financial_recommendation",
            "requires_approval": True,
            "is_blocked": False,
            "payload": {
                "what_it_does": "Advisory note to monitor score health and review upcoming statements.",
                "why_recommended": "Regular account audits prevent unnoticed balance accrual and identify bureau discrepancies.",
                "user_data_used": "Aggregate credit metrics.",
                "required_information": "None.",
                "expected_outcome": "Recommendation acknowledged.",
                "is_reversible": True,
            },
        })

    return actions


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
    loans = state.get("loans", [])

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
    recommendations_source = "deterministic_fallback"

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
                    {"role": "user", "content": _build_prompt(profile, metrics, risks, loans)},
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
            if llm_output.recommendations:
                recommendations_source = "llm_openrouter"
        except Exception as exc:
            logger.error("LLM call failed, using fallback: %s", exc)

    if not llm_output or not llm_output.recommendations:
        llm_output = _fallback_plan(profile, metrics)
        recommendations_source = "deterministic_fallback"

    # Always construct validated, DB-grounded pending actions with complete payloads
    # (prevents under-specified LLM suggested_actions missing loan_id/due_date)
    suggested_actions = _build_fallback_actions(profile, metrics, user_id, loans=loans)

    # Build structured action plan clearly distinguishing deterministic vs LLM components
    action_plan: Dict[str, Any] = {
        "summary": llm_output.summary,
        "health_evaluation": llm_output.health_evaluation,
        "priorities": llm_output.priorities,
        "recommendations": llm_output.recommendations,
        "weekly_plan": llm_output.weekly_plan,
        "precautions": llm_output.precautions,
        "risks": risks,
        "suggested_actions": suggested_actions,
        "metrics_source": "deterministic_python_calculators",
        "recommendations_source": recommendations_source,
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
