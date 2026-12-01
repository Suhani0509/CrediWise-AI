import json
import logging
from typing import Optional
from openai import OpenAI
from config import settings
from prompts import SYSTEM_COACH_PROMPT, build_user_analysis_prompt
from schemas import LLMCoachOutput, ProfileData, FinancialMetrics

logger = logging.getLogger("llm")


def get_openai_client() -> Optional[OpenAI]:
    """Creates OpenAI client configured for OpenRouter with fast timeout."""
    api_key = settings.OPENROUTER_API_KEY
    if not api_key:
        return None
    return OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key=api_key,
        timeout=6.0,
        max_retries=0,
    )


def generate_fallback_coaching(profile: ProfileData, metrics: FinancialMetrics) -> LLMCoachOutput:
    """Deterministic fallback coach output when LLM is unavailable or unconfigured.

    Always produces at least one useful, profile-specific recommendation grounded
    exclusively in the user's validated metrics without inventing financial data.
    """
    name = profile.full_name or "User"
    priorities = []
    recommendations = []
    weekly_plan = []
    precautions = []

    if metrics.utilization_pct > 30:
        priorities.append(f"Reduce credit utilization from {metrics.utilization_pct}% to below 30%.")
        recommendations.append(
            f"Pay at least ₹{metrics.recommended_payment:,.0f} towards outstanding balance to bring your credit utilization from {metrics.utilization_pct}% under the 30% threshold."
        )
        weekly_plan.append("Week 1: Pay down highest utilization credit card to bring total usage under 30%.")
    else:
        priorities.append(f"Maintain credit utilization ({metrics.utilization_pct}%) under 30% across billing cycles.")
        recommendations.append(
            f"Keep your revolving credit utilization at or below {metrics.utilization_pct}% (ideally under 10% before statement generation) to sustain your {metrics.estimated_cibil_score} estimated score."
        )
        weekly_plan.append("Week 1: Check credit card statements and verify zero unexpected charges.")

    if profile.missed_payments > 0:
        priorities.append(f"Clear {profile.missed_payments} missed payment(s) and set up automated payments.")
        recommendations.append(
            f"Address your {profile.missed_payments} recorded missed payment(s) and enable autopay on all active credit accounts before due dates."
        )
        weekly_plan.append("Week 2: Set up auto-debit for all credit card minimum or total due amounts.")
        precautions.append("Never skip minimum dues; even 1 missed payment negatively affects score for 24+ months.")
    else:
        if profile.active_loans and profile.active_loans.lower() != "none":
            recommendations.append(
                f"Maintain on-time EMI payments for your {profile.active_loans} to protect your {metrics.payment_score:.0f}/100 payment history score."
            )
        weekly_plan.append("Week 2: Ensure existing autopay instructions are active and linked to your primary account.")

    if profile.credit_enquiries > 2:
        priorities.append(f"Pause new loan/card applications (currently {profile.credit_enquiries} inquiries).")
        recommendations.append(
            f"Avoid new hard inquiries for the next 3 to 6 months ({profile.credit_enquiries} recent inquiries recorded) to let your credit profile stabilize."
        )
        weekly_plan.append("Week 3: Freeze new credit inquiries and review credit bureau reports for errors.")
        precautions.append("Multiple loan applications within short spans signal credit hunger to underwriters.")
    else:
        weekly_plan.append("Week 3: Review active loan repayment timeline and evaluate prepayments.")

    if metrics.loan_readiness_pct < 60:
        recommendations.append(
            f"Strengthen your debt-to-income cushion (loan readiness currently {metrics.loan_readiness_pct:.0f}%) before applying for discretionary credit."
        )
        weekly_plan.append("Week 4: Review monthly budget and allocate at least 20% towards debt reduction or savings.")
    else:
        if profile.credit_cards < 2:
            recommendations.append(
                f"With {profile.credit_cards} active card(s) and {metrics.loan_readiness_pct:.0f}% loan readiness, keep balances low rather than opening unnecessary credit lines."
            )
        weekly_plan.append("Week 4: Re-assess credit health score and verify CIBIL score trend.")

    if not recommendations:
        recommendations.append(
            f"Maintain your {metrics.overall_health_score:.0f}/100 credit health score by keeping utilization ({metrics.utilization_pct}%) low and settling all dues before statement dates."
        )

    precautions.append("Do not close your oldest credit cards as account age positively influences credit history.")

    summary = (
        f"Hi {name}, your estimated CIBIL score is {metrics.estimated_cibil_score} with an overall health score of "
        f"{metrics.overall_health_score}/100. Your current utilization stands at {metrics.utilization_pct}% "
        f"and loan readiness is at {metrics.loan_readiness_pct}%."
    )

    evaluation = (
        "Strong Financial Health" if metrics.overall_health_score >= 80
        else "Moderate - Action Required" if metrics.overall_health_score >= 60
        else "Needs Immediate Attention"
    )

    return LLMCoachOutput(
        summary=summary,
        health_evaluation=evaluation,
        priorities=priorities[:2],
        recommendations=recommendations,
        weekly_plan=weekly_plan,
        precautions=precautions,
    )


def call_llm_coach(profile: ProfileData, metrics: FinancialMetrics) -> LLMCoachOutput:
    """
    Calls OpenRouter LLM using the configured model.
    Falls back gracefully if OpenRouter key is missing, call fails, or output is incomplete.
    """
    client = get_openai_client()
    if not client:
        logger.info("OPENROUTER_API_KEY not set. Using rule-based coaching fallback.")
        return generate_fallback_coaching(profile, metrics)

    prompt = build_user_analysis_prompt(
        full_name=profile.full_name or "User",
        monthly_income=profile.monthly_income,
        credit_limit=profile.credit_limit,
        outstanding_balance=profile.outstanding_balance,
        credit_cards=profile.credit_cards,
        active_loans=profile.active_loans or "None",
        missed_payments=profile.missed_payments,
        credit_enquiries=profile.credit_enquiries,
        utilization_pct=metrics.utilization_pct,
        debt_ratio_pct=metrics.debt_ratio_pct,
        payment_score=metrics.payment_score,
        estimated_cibil=metrics.estimated_cibil_score,
        health_score=metrics.overall_health_score,
        loan_readiness=metrics.loan_readiness_pct,
        recommended_payment=metrics.recommended_payment,
    )

    try:
        response = client.chat.completions.create(
            model=settings.LLM_MODEL,
            messages=[
                {"role": "system", "content": SYSTEM_COACH_PROMPT},
                {"role": "user", "content": prompt},
            ],
            temperature=0.2,
            response_format={"type": "json_object"},
        )
        content = response.choices[0].message.content or ""
        clean_content = content.strip()
        if clean_content.startswith("```"):
            lines = clean_content.split("\n")
            if lines[0].startswith("```"):
                lines = lines[1:]
            if lines and lines[-1].startswith("```"):
                lines = lines[:-1]
            clean_content = "\n".join(lines).strip()

        data = json.loads(clean_content)
        fallback = generate_fallback_coaching(profile, metrics)

        recs = [r for r in (data.get("recommendations") or []) if isinstance(r, str) and r.strip()]
        weekly = [w for w in (data.get("weekly_plan") or []) if isinstance(w, str) and w.strip()]
        priorities = [p for p in (data.get("priorities") or []) if isinstance(p, str) and p.strip()]
        precautions = [p for p in (data.get("precautions") or []) if isinstance(p, str) and p.strip()]

        return LLMCoachOutput(
            summary=(data.get("summary") or "").strip() or fallback.summary,
            health_evaluation=(data.get("health_evaluation") or "").strip() or fallback.health_evaluation,
            priorities=priorities or fallback.priorities,
            recommendations=recs or fallback.recommendations,
            weekly_plan=weekly or fallback.weekly_plan,
            precautions=precautions or fallback.precautions,
        )
    except Exception as e:
        logger.error(f"Error calling OpenRouter: {e}. Falling back to rule-based coach.")
        return generate_fallback_coaching(profile, metrics)
