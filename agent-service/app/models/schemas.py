"""
app/models/schemas.py — Pydantic schemas shared across the agent service.

Split into:
  - Domain models:  ProfileData, FinancialMetrics, LLMCoachOutput
  - Request models: AnalyzeRequest, ApproveRequest
  - Response models: AnalyzeResponse, PlanResponse, ObligationResponse,
                     StatusResponse, HealthResponse
"""
from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional
from enum import Enum
from pydantic import BaseModel, Field


# ── Financial Data Sub-models ──────────────────────────────────────────────────


class DebtType(str, Enum):
    CREDIT_CARD = "credit_card"
    PERSONAL_LOAN = "personal_loan"
    HOME_LOAN = "home_loan"
    AUTO_LOAN = "auto_loan"
    EDUCATION_LOAN = "education_loan"
    OVERDRAFT = "overdraft"
    OTHER = "other"


class ExpenseBreakdown(BaseModel):
    housing: Optional[float] = 0.0
    food: Optional[float] = 0.0
    transportation: Optional[float] = 0.0
    utilities: Optional[float] = 0.0
    healthcare: Optional[float] = 0.0
    other: Optional[float] = 0.0

    @property
    def essential_expenses(self) -> float:
        return sum([
            max(0.0, float(self.housing or 0.0)),
            max(0.0, float(self.food or 0.0)),
            max(0.0, float(self.transportation or 0.0)),
            max(0.0, float(self.utilities or 0.0)),
            max(0.0, float(self.healthcare or 0.0)),
        ])

    @property
    def discretionary_expenses(self) -> float:
        return max(0.0, float(self.other or 0.0))

    @property
    def total_expenses(self) -> float:
        return self.essential_expenses + self.discretionary_expenses


class DebtAccount(BaseModel):
    account_id: str
    debt_type: str = "other"              # credit_card | personal_loan | home_loan | auto_loan | etc.
    name: Optional[str] = None            # e.g., "HDFC Regalia Card", "SBI Home Loan"
    balance: float = 0.0                  # Current outstanding balance
    min_payment: float = 0.0              # Minimum payment or monthly EMI due
    apr: Optional[float] = None           # Annual interest rate, e.g. 14.5 for 14.5%
    credit_limit: Optional[float] = None  # Applicable for credit cards / overdrafts
    due_date: Optional[str] = None        # Payment due date (e.g., "5th of every month")


class RepaymentStrategy(str, Enum):
    AVALANCHE = "avalanche"
    SNOWBALL = "snowball"


class CardUtilization(BaseModel):
    account_id: str
    name: str
    balance: float
    credit_limit: float
    utilization_pct: float
    status: str
    is_available: bool = True
    explanation: str = ""


class RepaymentAllocation(BaseModel):
    account_id: str
    name: str
    debt_type: str
    balance: float
    apr: Optional[float] = None
    min_payment: float
    allocated_payment: float
    is_priority: bool = False
    notes: str = ""


class RepaymentSchedule(BaseModel):
    strategy: RepaymentStrategy
    is_viable: bool
    total_minimum_due: float = 0.0
    allocated_extra_budget: float = 0.0
    total_monthly_commitment: float = 0.0
    allocations: List[RepaymentAllocation] = Field(default_factory=list)
    priority_account_id: Optional[str] = None
    priority_account_name: Optional[str] = None
    notes: List[str] = Field(default_factory=list)
    limitations: List[str] = Field(default_factory=list)


class DTIResult(BaseModel):
    dti_pct: Optional[float] = None
    status: str
    is_available: bool
    total_monthly_debt: float = 0.0
    gross_monthly_income: float = 0.0
    explanation: str


class CashFlowResult(BaseModel):
    is_available: bool
    gross_monthly_income: float = 0.0
    total_essential_expenses: float = 0.0
    total_discretionary_expenses: float = 0.0
    total_debt_payments: float = 0.0
    total_outflows: float = 0.0
    net_disposable_income: float = 0.0
    savings_rate_pct: Optional[float] = None
    status: str                           # "Surplus" | "Deficit" | "Breakeven" | "Unavailable"
    explanation: str


class CreditHealthResult(BaseModel):
    health_score: float                   # 0 - 100 educational heuristic
    status_band: str                      # "Excellent" | "Good" | "Fair" | "Needs Attention"
    estimated_score_band: int             # 300 - 900 educational scale
    payment_history_score: float          # 0 - 100
    utilization_score: float              # 0 - 100
    debt_ratio_score: float               # 0 - 100
    credit_age_years: float
    credit_mix_score: float               # 0 - 100
    enquiries_penalty: float
    disclosure: str


# ── Domain models ──────────────────────────────────────────────────────────────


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
    updated_at: Optional[datetime] = None
    # Enriched financial intelligence fields (backward-compatible)
    expenses: Optional[ExpenseBreakdown] = None
    debt_accounts: Optional[List[DebtAccount]] = None


class FinancialMetrics(BaseModel):
    # Core preserved metrics for backward compatibility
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

    # Enriched deterministic financial analysis results
    dti: Optional[DTIResult] = None
    cash_flow: Optional[CashFlowResult] = None
    credit_health: Optional[CreditHealthResult] = None
    card_utilizations: List[CardUtilization] = Field(default_factory=list)
    repayment_plan_avalanche: Optional[RepaymentSchedule] = None
    repayment_plan_snowball: Optional[RepaymentSchedule] = None
    calculation_limitations: List[str] = Field(default_factory=list)
    missing_profile_data: List[str] = Field(default_factory=list)
    educational_disclaimer: str = Field(
        default=(
            "Educational Simulation Only: All scores and metrics are calculated using deterministic "
            "heuristics for guidance and do NOT represent an official credit bureau score from CIBIL, "
            "Experian, Equifax, or CRIF High Mark."
        )
    )


class LLMCoachOutput(BaseModel):
    summary: str
    health_evaluation: str
    priorities: List[str] = Field(default_factory=list)
    recommendations: List[str] = Field(default_factory=list)
    weekly_plan: List[str] = Field(default_factory=list)
    precautions: List[str] = Field(default_factory=list)


class Obligation(BaseModel):
    obligation_id: str
    obligation_type: str       # "credit_card_due" | "emi" | "insurance"
    description: str
    amount: float
    due_date: Optional[str]    # ISO date string
    status: str                # "upcoming" | "overdue" | "paid"
    source: str                # "user_provided" | "estimated"


# ── Request models ─────────────────────────────────────────────────────────────


class AnalyzeRequest(BaseModel):
    profile_override: Optional[Dict[str, Any]] = None
    request_text: Optional[str] = Field(
        default=None,
        description="Optional free-text query, e.g. 'Should I apply for a home loan now?'",
    )


class ApproveRequest(BaseModel):
    action_ids: List[str] = Field(
        ..., description="List of action_id values to approve"
    )


class RejectRequest(BaseModel):
    action_ids: List[str] = Field(
        ..., description="List of action_id values to reject"
    )
    reason: Optional[str] = None


# ── Response models ────────────────────────────────────────────────────────────


class AnalyzeResponse(BaseModel):
    success: bool
    thread_id: str
    user_id: str
    task_type: str
    # Core metrics — labelled as estimates
    estimated_cibil_score: int
    health_score: float
    loan_readiness: float
    utilization: float
    metrics: Optional[FinancialMetrics] = None
    # Action plan
    recommendations: List[str] = Field(default_factory=list)
    weekly_plan: List[str] = Field(default_factory=list)
    ai_summary: str = ""
    financial_plan: Optional[str] = None
    recommendations_source: str = "deterministic_fallback"
    priorities: List[str] = Field(default_factory=list)
    precautions: List[str] = Field(default_factory=list)
    risks_detected: List[str] = Field(default_factory=list)
    # Workflow
    data_freshness: str = "fresh"
    missing_fields: List[str] = Field(default_factory=list)
    pending_approval_count: int = 0
    pending_actions: List[Dict[str, Any]] = Field(default_factory=list)
    saved_to_db: bool = False
    error: Optional[str] = None


class PlanResponse(BaseModel):
    thread_id: str
    user_id: str
    task_type: str
    action_plan: Dict[str, Any]
    pending_actions: List[Dict[str, Any]] = Field(default_factory=list)
    generated_at: str


class ObligationResponse(BaseModel):
    user_id: str
    obligations: List[Obligation]
    total_monthly_due: float
    next_due_date: Optional[str]


class AuditEventOut(BaseModel):
    event_type: str
    node_name: str
    message: str
    timestamp: str


class StatusResponse(BaseModel):
    thread_id: str
    user_id: str
    status: str                # "running" | "awaiting_approval" | "complete" | "failed"
    current_node: Optional[str]
    audit_trail: List[AuditEventOut] = Field(default_factory=list)
    pending_actions: List[Dict[str, Any]] = Field(default_factory=list)
    created_at: str
    updated_at: str


class ApproveResponse(BaseModel):
    thread_id: str
    approved_action_ids: List[str]
    message: str
    execution_results: List[Dict[str, Any]] = Field(default_factory=list)


class RejectResponse(BaseModel):
    thread_id: str
    rejected_action_ids: List[str]
    message: str


class HealthResponse(BaseModel):
    status: str
    environment: str
    version: str = "2.0.0"
