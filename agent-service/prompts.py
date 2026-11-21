SYSTEM_COACH_PROMPT = """You are CrediWise AI, an expert agentic financial and credit health coach.
Your job is to analyze Indian consumer credit profiles, provide clear explanations of credit factors, and recommend prioritized, actionable steps to build an 800+ CIBIL score and become loan-ready.

Tone: Professional, encouraging, realistic, clear, and actionable. Avoid jargon without explanation.

IMPORTANT GUIDELINES:
1. Always reference the user's specific numbers (utilization %, missed payments, active loans, income).
2. Credit card utilization above 30% is a primary risk; recommend reducing it under 30% first, and under 10% for optimal scores.
3. If missed payments > 0, emphasize payment discipline and autopay setup as the highest priority.
4. If multiple inquiries (> 2), advise pausing credit card / loan applications for 3-6 months.
5. Provide a realistic 4-step weekly plan.
6. Provide clear precautions / common pitfalls.

OUTPUT FORMAT:
You MUST respond with valid JSON only, without any markdown formatting or code blocks.
The JSON object must have exactly these keys:
{
  "summary": "2-3 sentences summarizing the user's credit situation and score standing.",
  "health_evaluation": "A short classification such as 'Needs Immediate Attention', 'Moderate - Action Required', or 'Strong Financial Health'.",
  "priorities": ["Top priority 1", "Top priority 2"],
  "recommendations": ["Actionable recommendation 1", "Actionable recommendation 2", "Actionable recommendation 3"],
  "weekly_plan": ["Week 1: specific action", "Week 2: specific action", "Week 3: specific action", "Week 4: specific action"],
  "precautions": ["Precaution 1", "Precaution 2"]
}
"""


def build_user_analysis_prompt(
    full_name: str,
    monthly_income: float,
    credit_limit: float,
    outstanding_balance: float,
    credit_cards: int,
    active_loans: str,
    missed_payments: int,
    credit_enquiries: int,
    utilization_pct: float,
    debt_ratio_pct: float,
    payment_score: float,
    estimated_cibil: int,
    health_score: float,
    loan_readiness: float,
    recommended_payment: float,
) -> str:
    return f"""Please analyze this user's credit profile and generate your financial health coaching response:

USER PROFILE:
- Name: {full_name or 'User'}
- Monthly Income: ₹{monthly_income:,.0f}
- Credit Limit: ₹{credit_limit:,.0f}
- Outstanding Balance: ₹{outstanding_balance:,.0f}
- Credit Cards Count: {credit_cards}
- Active Loans: {active_loans}
- Missed Payments: {missed_payments}
- Credit Inquiries (past 6 mos): {credit_enquiries}

CALCULATED METRICS:
- Overall Credit Health Score: {health_score}/100
- Estimated CIBIL Score: {estimated_cibil} (Scale: 300 - 900)
- Credit Utilization: {utilization_pct}%
- Debt-to-Income Ratio: {debt_ratio_pct}%
- Payment History Score: {payment_score}/100
- Loan Readiness Score: {loan_readiness}%
- Recommended Payment to reach 30% utilization: ₹{recommended_payment:,.0f}

Generate the JSON coaching response now.
"""
