"""
app/state.py — Typed state definition for the CrediWise AI agentic graph.

Every node receives the full state and returns a dict of updated keys.
User-specific state is isolated by thread_id (= "<user_id>:<session_id>").
"""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Optional, TypedDict


class TaskType(str, Enum):
    """Classification of the incoming financial request."""
    CREDIT_ANALYSIS = "credit_analysis"
    CASH_FLOW = "cash_flow"
    OBLIGATIONS = "obligations"
    GOAL_PLANNING = "goal_planning"
    APPROVAL_CHECK = "approval_check"
    UNKNOWN = "unknown"


class ActionStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    EXECUTED = "executed"
    FAILED = "failed"


class DataFreshness(str, Enum):
    FRESH = "fresh"          # < 24 h
    STALE = "stale"          # 24 h – 7 d
    VERY_STALE = "very_stale"  # > 7 d
    MISSING = "missing"      # required field absent


class PendingAction(TypedDict, total=False):
    action_id: str           # idempotency key — uuid4
    action_type: str         # "send_report" | "schedule_reminder" | etc.
    description: str         # human-readable summary shown to user
    payload: Dict[str, Any]  # params for execute node — must not contain secrets
    status: ActionStatus
    requested_at: str        # ISO-8601 UTC


class AuditEvent(TypedDict, total=False):
    event_type: str          # "node_start" | "node_end" | "tool_call" | "error" | ...
    node_name: str
    message: str
    timestamp: str           # ISO-8601 UTC
    # NOTE: do NOT put account balances, credit scores, or secrets here


class AgentState(TypedDict, total=False):
    # ── Routing ──────────────────────────────────────────────────────────────
    thread_id: str           # "<user_id>:<session_uuid>" — one per request
    user_id: str             # extracted from verified JWT — never from request body

    # ── Request inputs ───────────────────────────────────────────────────────
    request_text: Optional[str]          # free-text query from user (optional)
    profile_override: Optional[Dict[str, Any]]  # dev/test bypass only

    # ── Task classification ───────────────────────────────────────────────────
    task_type: TaskType

    # ── Profile ───────────────────────────────────────────────────────────────
    # Imported here to avoid circular import at graph compile time
    profile: Optional[Any]              # ProfileData (from app.models.schemas)
    loans: List[Dict[str, Any]]         # Raw rows from public.loans
    credit_cards: List[Dict[str, Any]]  # Raw rows from public.credit_cards
    data_freshness: DataFreshness
    missing_fields: List[str]           # field names that are absent or zero
    validation_warnings: List[str]      # non-fatal inconsistencies from validate_data

    # ── Financial metrics ─────────────────────────────────────────────────────
    metrics: Optional[Any]             # FinancialMetrics
    risks_detected: List[str]

    # ── Action plan ───────────────────────────────────────────────────────────
    llm_output: Optional[Any]          # LLMCoachOutput
    action_plan: Optional[Dict[str, Any]]  # structured, prioritised plan

    # ── Approval gate ─────────────────────────────────────────────────────────
    pending_actions: List[PendingAction]
    approved_action_ids: List[str]      # set by approve endpoint before resume
    rejected_action_ids: List[str]

    # ── Execution results ─────────────────────────────────────────────────────
    execution_results: List[Dict[str, Any]]  # one entry per executed action

    # ── Persistence ───────────────────────────────────────────────────────────
    saved_to_db: bool
    follow_up_scheduled: bool

    # ── Audit & error ─────────────────────────────────────────────────────────
    audit_events: List[AuditEvent]
    error: Optional[str]
