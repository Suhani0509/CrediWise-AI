import json
import logging
from typing import Optional, Dict, Any
from openai import OpenAI
from config import settings
from prompts import SYSTEM_COACH_PROMPT, build_user_analysis_prompt
from schemas import LLMCoachOutput, ProfileData, FinancialMetrics

logger = logging.getLogger("llm")


def get_openai_client() -> Optional[OpenAI]:
    """Creates OpenAI client configured for OpenRouter."""
    api_key = settings.OPENROUTER_API_KEY
    if not api_key:
        return None
    return OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key=api_key,
    )


def generate_fallback_coaching(profile: ProfileData, metrics: FinancialMetrics) -> LLMCoachOutput:
    """Deterministic fallback coach output when LLM is unavailable or unconfigured."""
    name = profile.full_name or "User"
    priorities = []
    recommendations = []
    weekly_plan = []
    precautions = []

    # Priorities based on data
    if metrics.utilization_pct > 30:
        priorities.append(f"Reduce credit utilization from {metrics.utilization_pct}% to below 30%.")
        recommendations.append(
            f"Pay at least ₹{metrics.recommended_payment:,.0f} towards outstanding balance to bring your credit utilization into the green zone."
        )
        weekly_plan.append("Week 1: Pay down highest utilization credit card to bring total usage under 30%.")
    else:
        priorities.append("Maintain credit utilization under 30% across billing cycles.")
        weekly_plan.append("Week 1: Check credit card statements and verify zero unexpected charges.")

    if profile.missed_payments > 0:
        priorities.append(f"Clear {profile.missed_payments} missed payment(s) and set up automated payments.")
        recommendations.append("Set up autopay on all active credit accounts for the total due amount before due dates.")
        weekly_plan.append("Week 2: Set up auto-debit for all credit card minimum or total due amounts.")
        precautions.append("Never skip minimum dues; even 1 missed payment negatively affects score for 24+ months.")
    else:
        weekly_plan.append("Week 2: Ensure existing autopay instructions are active and linked to your primary account.")

    if profile.credit_enquiries > 2:
        priorities.append(f"Pause new loan/card applications (currently {profile.credit_enquiries} inquiries).")
        recommendations.append("Avoid hard inquiries for the next 3 to 6 months to allow your enquiry score to recover.")
        weekly_plan.append("Week 3: Freeze new credit inquiries and review credit bureau reports for errors.")
        precautions.append("Multiple loan applications within short spans signal credit hunger to underwriters.")
    else:
        weekly_plan.append("Week 3: Review active loan repayment timeline and evaluate prepayments.")

    if metrics.loan_readiness_pct < 60:
        recommendations.append("Build a debt-to-income cushion by avoiding discretionary loans.")
        weekly_plan.append("Week 4: Review monthly budget and allocate at least 20% towards debt reduction or savings.")
    else:
        weekly_plan.append("Week 4: Re-assess credit health score and verify CIBIL score trend.")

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
    Falls back gracefully if OpenRouter key is missing or call fails.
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
        # Strip potential markdown code fences if model enclosed JSON
        clean_content = content.strip()
        if clean_content.startswith("```"):
            lines = clean_content.split("\n")
            if lines[0].startswith("```"):
                lines = lines[1:]
            if lines and lines[-1].startswith("```"):
                lines = lines[:-1]
            clean_content = "\n".join(lines).strip()

        data = json.loads(clean_content)
        return LLMCoachOutput(
            summary=data.get("summary", ""),
            health_evaluation=data.get("health_evaluation", "Moderate"),
            priorities=data.get("priorities", []),
            recommendations=data.get("recommendations", []),
            weekly_plan=data.get("weekly_plan", []),
            precautions=data.get("precautions", []),
        )
    except Exception as e:
        logger.error(f"Error calling OpenRouter: {e}. Falling back to rule-based coach.")
        return generate_fallback_coaching(profile, metrics)
