from typing import List, Optional, Any, Dict
from pydantic import BaseModel, Field


class ProfileData(BaseModel):
    id: str
    full_name: Optional[str] = None
    email: Optional[str] = None
    monthly_income: float = 0.0
    employment_type: Optional[str] = None
    credit_cards: int = 0
    credit_limit: float = 0.0
    outstanding_balance: float = 0.0
    active_loans: Optional[str] = "None"
    missed_payments: int = 0
    credit_enquiries: int = 0
    onboarding_completed: bool = False


class FinancialMetrics(BaseModel):
    utilization_pct: float = Field(..., description="Credit utilization percentage (0-100)")
    utilization_status: str
    debt_ratio_pct: float = Field(..., description="Debt to income ratio percentage")
    debt_ratio_status: str
    payment_score: float = Field(..., description="Payment history score (0-100)")
    payment_status: str
    credit_age_years: float = Field(..., description="Estimated credit history length in years")
    credit_age_status: str
    credit_mix_score: float = Field(..., description="Mix of secured vs unsecured loans (0-100)")
    hard_enquiries_status: str
    overall_health_score: float = Field(..., description="Composite credit health score (0-100)")
    estimated_cibil_score: int = Field(..., description="Estimated CIBIL score (300-900)")
    loan_readiness_pct: float = Field(..., description="Loan approval readiness score (0-100)")
    recommended_payment: float = Field(..., description="Payment needed to reach 30% utilization")


class LLMCoachOutput(BaseModel):
    summary: str
    health_evaluation: str
    priorities: List[str] = Field(default_factory=list)
    recommendations: List[str] = Field(default_factory=list)
    weekly_plan: List[str] = Field(default_factory=list)
    precautions: List[str] = Field(default_factory=list)


class AnalyzeRequest(BaseModel):
    profile_override: Optional[Dict[str, Any]] = None


class AnalyzeResponse(BaseModel):
    success: bool
    user_id: str
    cibil_score: int
    health_score: float
    loan_readiness: float
    utilization: float
    metrics: FinancialMetrics
    recommendations: List[str]
    weekly_plan: List[str]
    ai_summary: str
    priorities: List[str]
    precautions: List[str]
    saved_to_db: bool
    error: Optional[str] = None


class HealthResponse(BaseModel):
    status: str
    environment: str
    version: str = "1.0.0"
