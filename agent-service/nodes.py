import logging
from typing import Dict, Any, List
from state import AgentState
from schemas import ProfileData
from tools import calculate_financial_metrics
from supabase_client import fetch_profile, save_financial_analysis
from llm import call_llm_coach

logger = logging.getLogger("agent_nodes")


def node_load_profile(state: AgentState) -> Dict[str, Any]:
    """Node 1: Fetches user profile from Supabase or uses provided profile override."""
    user_id = state.get("user_id", "")
    override = state.get("profile_override")

    profile: ProfileData | None = None

    if override:
        try:
            profile = ProfileData(
                id=user_id,
                full_name=override.get("full_name") or override.get("name"),
                email=override.get("email"),
                monthly_income=float(override.get("monthly_income") or override.get("monthlyIncome") or 0.0),
                employment_type=override.get("employment_type") or override.get("employment"),
                credit_cards=int(override.get("credit_cards") or override.get("creditCards") or 0),
                credit_limit=float(override.get("credit_limit") or override.get("creditLimit") or 0.0),
                outstanding_balance=float(override.get("outstanding_balance") or override.get("outstandingBalance") or 0.0),
                active_loans=override.get("active_loans") or override.get("existingLoans") or "None",
                missed_payments=int(override.get("missed_payments") or override.get("missedPayments") or 0),
                credit_enquiries=int(override.get("credit_enquiries") or override.get("hardEnquiries") or 0),
                onboarding_completed=bool(override.get("onboarding_completed", True)),
            )
        except Exception as e:
            logger.warning(f"Failed to parse profile override: {e}")

    if not profile and user_id:
        profile = fetch_profile(user_id)

    if not profile:
        # Fallback default empty profile so calculations can proceed safely
        profile = ProfileData(
            id=user_id or "anonymous",
            full_name="User",
            monthly_income=0.0,
            credit_limit=0.0,
            outstanding_balance=0.0,
        )

    return {"profile": profile}


def node_validate_data(state: AgentState) -> Dict[str, Any]:
    """Node 2: Sanitizes and ensures non-negative numbers."""
    profile = state.get("profile")
    if not profile:
        return {"error": "Profile could not be loaded."}

    # Ensure no negative numbers
    profile.monthly_income = max(0.0, profile.monthly_income)
    profile.credit_limit = max(0.0, profile.credit_limit)
    profile.outstanding_balance = max(0.0, profile.outstanding_balance)
    profile.credit_cards = max(0, profile.credit_cards)
    profile.missed_payments = max(0, profile.missed_payments)
    profile.credit_enquiries = max(0, profile.credit_enquiries)

    return {"profile": profile}


def node_run_calculators(state: AgentState) -> Dict[str, Any]:
    """Node 3: Deterministic computation of all 8 credit and financial factors."""
    profile = state["profile"]
    metrics = calculate_financial_metrics(profile)
    return {"metrics": metrics}


def node_detect_risks(state: AgentState) -> Dict[str, Any]:
    """Node 4: Evaluates metrics to tag high-risk patterns."""
    profile = state["profile"]
    metrics = state["metrics"]
    risks: List[str] = []

    if metrics.utilization_pct > 30.0:
        risks.append(f"High credit utilization: {metrics.utilization_pct}% (recommended <= 30%)")

    if profile.missed_payments > 0:
        risks.append(f"Recorded missed payments: {profile.missed_payments}")

    if profile.credit_enquiries > 2:
        risks.append(f"High enquiry volume: {profile.credit_enquiries} inquiries")

    if metrics.debt_ratio_pct > 40.0:
        risks.append(f"High debt-to-income ratio: {metrics.debt_ratio_pct}%")

    return {"risks_detected": risks}


def node_call_llm(state: AgentState) -> Dict[str, Any]:
    """Node 5: Invokes OpenRouter LLM (or fallback) with enriched metrics."""
    profile = state["profile"]
    metrics = state["metrics"]
    coach_output = call_llm_coach(profile, metrics)
    return {"llm_output": coach_output}


def node_validate_response(state: AgentState) -> Dict[str, Any]:
    """Node 6: Ensures coaching output has required fields and structure."""
    llm_output = state.get("llm_output")
    if not llm_output or not llm_output.recommendations:
        from llm import generate_fallback_coaching
        llm_output = generate_fallback_coaching(state["profile"], state["metrics"])

    return {"llm_output": llm_output}


def node_persist_result(state: AgentState) -> Dict[str, Any]:
    """Node 7: Saves analysis to Supabase financial_analysis table matching live columns."""
    user_id = state.get("user_id")
    metrics = state.get("metrics")
    llm_output = state.get("llm_output")

    if not user_id or not metrics:
        return {"saved_to_db": False}

    payload = {
        "credit_health": metrics.overall_health_score,
        "predicted_score": metrics.estimated_cibil_score,
        "loan_readiness": metrics.loan_readiness_pct,
        "utilization": metrics.utilization_pct,
        "health": llm_output.health_evaluation if llm_output else "Moderate",
        "recommendations": llm_output.recommendations if llm_output else [],
    }

    success = save_financial_analysis(user_id, payload)
    return {"saved_to_db": success}
