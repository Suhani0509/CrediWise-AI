import logging
from fastapi import FastAPI, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from config import settings
from schemas import HealthResponse, AnalyzeRequest, AnalyzeResponse
from auth import get_current_user_id
from graph import run_credit_coach_agent

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("main")

app = FastAPI(
    title="CrediWise AI Agent Service",
    description="Python FastAPI + LangGraph agent service for financial calculations and credit health coaching",
    version="1.0.0",
)

# CORS configuration
allowed_origins = [
    settings.NEXTJS_ORIGIN,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse, tags=["System"])
def health_check():
    """Health check endpoint to verify service availability."""
    return HealthResponse(
        status="ok",
        environment=settings.PYTHON_ENV,
        version="1.0.0",
    )


@app.post("/agent/analyze", response_model=AnalyzeResponse, tags=["Agent"])
def analyze_credit_profile(
    request: AnalyzeRequest = AnalyzeRequest(),
    user_id: str = Depends(get_current_user_id),
):
    """
    Protected endpoint: Analyzes the user's credit profile using the LangGraph agent.
    - Requires valid Supabase JWT Bearer token in the Authorization header.
    - Verifies token signature and extracts authenticated user_id.
    - Runs multi-step graph: DB fetch -> validate -> calculators -> risks -> LLM -> DB persist.
    """
    logger.info(f"Running agent analysis for user: {user_id}")
    final_state = run_credit_coach_agent(
        user_id=user_id,
        profile_override=request.profile_override,
    )

    metrics = final_state.get("metrics")
    llm_output = final_state.get("llm_output")

    if not metrics or not llm_output:
        return AnalyzeResponse(
            success=False,
            user_id=user_id,
            cibil_score=300,
            health_score=0.0,
            loan_readiness=0.0,
            utilization=0.0,
            metrics=metrics if metrics else {
                "utilization_pct": 0, "utilization_status": "Poor",
                "debt_ratio_pct": 0, "debt_ratio_status": "Poor",
                "payment_score": 0, "payment_status": "Poor",
                "credit_age_years": 0, "credit_age_status": "Poor",
                "credit_mix_score": 0, "hard_enquiries_status": "Poor",
                "overall_health_score": 0, "estimated_cibil_score": 300,
                "loan_readiness_pct": 0, "recommended_payment": 0
            },
            recommendations=[],
            weekly_plan=[],
            ai_summary="Analysis could not be completed.",
            priorities=[],
            precautions=[],
            saved_to_db=False,
            error=final_state.get("error", "Unknown error during analysis"),
        )

    return AnalyzeResponse(
        success=True,
        user_id=user_id,
        cibil_score=metrics.estimated_cibil_score,
        health_score=metrics.overall_health_score,
        loan_readiness=metrics.loan_readiness_pct,
        utilization=metrics.utilization_pct,
        metrics=metrics,
        recommendations=llm_output.recommendations,
        weekly_plan=llm_output.weekly_plan,
        ai_summary=llm_output.summary,
        priorities=llm_output.priorities,
        precautions=llm_output.precautions,
        saved_to_db=final_state.get("saved_to_db", False),
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=settings.PORT, reload=True)
