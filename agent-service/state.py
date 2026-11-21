from typing import TypedDict, Optional, List, Dict, Any
from schemas import ProfileData, FinancialMetrics, LLMCoachOutput


class AgentState(TypedDict, total=False):
    """
    Represents the execution state flowing through the LangGraph agent graph.
    Each node receives this state and returns updated fields.
    """
    user_id: str
    profile_override: Optional[Dict[str, Any]]
    profile: Optional[ProfileData]
    metrics: Optional[FinancialMetrics]
    risks_detected: List[str]
    llm_output: Optional[LLMCoachOutput]
    saved_to_db: bool
    error: Optional[str]
