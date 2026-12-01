"""
app/main.py — CrediWise AI Agentic Financial Engine — FastAPI application.

Endpoints:
  GET  /health                       — liveness check
  POST /agent/analyze                — submit financial analysis request
  GET  /agent/plan/{thread_id}       — retrieve structured action plan
  GET  /agent/obligations            — list upcoming payment obligations
  GET  /agent/status/{thread_id}     — agent session status + audit trail
  POST /agent/approve/{thread_id}    — approve pending actions
  POST /agent/reject/{thread_id}     — reject pending actions

All endpoints (except /health) require a valid Supabase JWT Bearer token.
user_id is extracted exclusively from the verified token — never from the request body.
"""
from __future__ import annotations
from dotenv import load_dotenv
from contextlib import asynccontextmanager
from psycopg_pool import ConnectionPool
from langgraph.checkpoint.postgres import PostgresSaver
import os
import app.graph as agent_graph_module

import logging
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import Depends, FastAPI, HTTPException, Path, status
from fastapi.middleware.cors import CORSMiddleware
from langgraph.errors import NodeInterrupt

from app.graph import run_agent, resume_agent
from app.models.schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    ApproveRequest,
    ApproveResponse,
    FinancialMetrics,
    HealthResponse,
    Obligation,
    ObligationResponse,
    PlanResponse,
    RejectRequest,
    RejectResponse,
    StatusResponse,
    AuditEventOut,
)
from app.services.audit_log import fetch_audit_trail
from app.services.data_access import (
    fetch_agent_session,
    fetch_credit_cards_for_user,
    fetch_latest_session_for_user,
    fetch_loans_for_user,
    fetch_profile,
    save_agent_session,
)
from app.state import ActionStatus, AgentState
from auth import get_current_user_id
from config import settings

from pathlib import Path as FilePath

load_dotenv(FilePath(__file__).resolve().parent.parent / ".env")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("main")

@asynccontextmanager
async def lifespan(app: FastAPI):
    database_url = os.getenv("LANGGRAPH_DATABASE_URL")

    if not database_url:
        raise RuntimeError("LANGGRAPH_DATABASE_URL is not configured.")

    pool = ConnectionPool(
        conninfo=database_url,
        min_size=1,
        max_size=5,
        kwargs={"autocommit": True, "prepare_threshold": 0},
        open=False,
    )

    try:
        pool.open()
        pool.wait()
        checkpointer = PostgresSaver(pool)
        checkpointer.setup()
        agent_graph_module.configure_checkpointer(checkpointer)
        app.state.checkpoint_pool = pool
        yield
    finally:
        pool.close()

app = FastAPI(
    lifespan=lifespan,
    title="CrediWise AI — Agentic Financial Engine",
    description=(
        "Python FastAPI + LangGraph agentic financial service. "
        "Stateful workflows, approval gates, audit trails, and deterministic financial analysis."
    ),
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.NEXTJS_ORIGIN, "http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── /health ──────────────────────────────────────────────────────────────────


@app.get("/health", response_model=HealthResponse, tags=["System"])
def health_check():
    """Liveness check — does not require authentication."""
    return HealthResponse(
        status="ok",
        environment=settings.PYTHON_ENV,
        version="2.0.0",
    )

@app.get("/debug/checkpointer", tags=["Development"])
def debug_checkpointer():
    import app.graph as graph_module

    saver = graph_module.agent_graph.checkpointer
    return {
        "checkpointer": type(saver).__name__ if saver else None,
        "configured": saver is not None,
    }


# ─── POST /agent/analyze ──────────────────────────────────────────────────────


@app.post(
    "/agent/analyze",
    response_model=AnalyzeResponse,
    tags=["Agent"],
    summary="Submit a financial analysis request",
)
def analyze(
    request: AnalyzeRequest = AnalyzeRequest(),
    user_id: str = Depends(get_current_user_id),
):
    """
    Runs the full agentic graph for the authenticated user:
      load_profile → validate → classify → analyse → detect_risks
      → generate_plan → apply_policies → [approval_gate] → execute → persist

    Returns the analysis results. If actions require approval, the response
    will include `pending_approval_count > 0` and a `thread_id` for resuming.
    """
    logger.info("Analysis requested for user: %s", user_id)

    interrupted_payload: Optional[Dict[str, Any]] = None

    try:
        final_state: AgentState = run_agent(
            user_id=user_id,
            request_text=request.request_text,
            profile_override=request.profile_override,
        )
    except NodeInterrupt as ni:
        # Graph paused for user approval — persist session and return partial response
        interrupted_payload = ni.args[0] if ni.args else {}
        final_state = interrupted_payload.get("state", {})
        thread_id = interrupted_payload.get("thread_id", f"{user_id}:{uuid.uuid4()}")
        unapproved = interrupted_payload.get("awaiting_approval", [])
        save_agent_session(
            thread_id=thread_id,
            user_id=user_id,
            checkpoint={"state": dict(final_state)},
            status="awaiting_approval",
            metadata={"pending_actions": unapproved},
        )
        metrics = final_state.get("metrics")
        llm_output = final_state.get("llm_output")
        pending_count = len(unapproved)
        return AnalyzeResponse(
            success=True,
            thread_id=thread_id,
            user_id=user_id,
            task_type="credit_analysis",
            estimated_cibil_score=metrics.estimated_cibil_score if metrics else 0,
            health_score=metrics.overall_health_score if metrics else 0.0,
            loan_readiness=metrics.loan_readiness_pct if metrics else 0.0,
            utilization=metrics.utilization_pct if metrics else 0.0,
            metrics=metrics,
            recommendations=llm_output.recommendations if llm_output else [],
            weekly_plan=llm_output.weekly_plan if llm_output else [],
            pending_approval_count=pending_count,
            pending_actions=unapproved,
            ai_summary=(
                f"{pending_count} action(s) require your approval before the agent can proceed. "
                "Use POST /agent/approve/{thread_id} to continue."
            ),
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    except Exception as exc:
        logger.error("Agent graph error for user %s: %s", user_id, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Agent processing failed. Please try again.",
        )

    metrics = final_state.get("metrics")
    llm_output = final_state.get("llm_output")
    thread_id = final_state.get("thread_id", f"{user_id}:unknown")
    task_type = final_state.get("task_type", "credit_analysis")
    if hasattr(task_type, "value"):
        task_type = task_type.value

    if not metrics:
        return AnalyzeResponse(
            success=False,
            thread_id=thread_id,
            user_id=user_id,
            task_type=task_type,
            estimated_cibil_score=300,
            health_score=0.0,
            loan_readiness=0.0,
            utilization=0.0,
            error=final_state.get("error", "Analysis could not be completed."),
        )

    # Check whether graph paused before request_approval
    config = {"configurable": {"thread_id": thread_id}}
    is_paused_at_approval = False
    if agent_graph_module.agent_graph.checkpointer is not None:
        try:
            snapshot = agent_graph_module.agent_graph.get_state(config)
            if snapshot and "request_approval" in snapshot.next:
                is_paused_at_approval = True
        except Exception as snap_err:
            logger.warning("Could not check snapshot for thread %s: %s", thread_id, snap_err)

    unapproved = [
        a for a in final_state.get("pending_actions", [])
        if a.get("status") == ActionStatus.PENDING
    ]
    pending_count = len(unapproved)

    if is_paused_at_approval or pending_count > 0:
        save_agent_session(
            thread_id=thread_id,
            user_id=user_id,
            checkpoint={"state": dict(final_state)},
            status="awaiting_approval",
            metadata={"pending_actions": unapproved},
        )

    freshness = final_state.get("data_freshness", "fresh")
    if hasattr(freshness, "value"):
        freshness = freshness.value

    action_plan = final_state.get("action_plan") or {}
    recs_source = action_plan.get("recommendations_source", "deterministic_fallback")
    risks_detected = final_state.get("risks_detected", [])

    ai_summary = llm_output.summary if llm_output else ""
    plan_sections = []
    if llm_output and llm_output.priorities:
        plan_sections.append("Priorities: " + "; ".join(llm_output.priorities))
    if llm_output and llm_output.weekly_plan:
        plan_sections.append("Weekly Plan: " + " | ".join(llm_output.weekly_plan))
    if llm_output and llm_output.precautions:
        plan_sections.append("Precautions: " + "; ".join(llm_output.precautions))
    financial_plan_text = "\n".join(plan_sections) if plan_sections else None

    return AnalyzeResponse(
        success=True,
        thread_id=thread_id,
        user_id=user_id,
        task_type=task_type,
        estimated_cibil_score=metrics.estimated_cibil_score,
        health_score=metrics.overall_health_score,
        loan_readiness=metrics.loan_readiness_pct,
        utilization=metrics.utilization_pct,
        metrics=metrics,
        recommendations=llm_output.recommendations if llm_output else [],
        weekly_plan=llm_output.weekly_plan if llm_output else [],
        ai_summary=ai_summary,
        financial_plan=financial_plan_text,
        recommendations_source=recs_source,
        priorities=llm_output.priorities if llm_output else [],
        precautions=llm_output.precautions if llm_output else [],
        risks_detected=risks_detected,
        data_freshness=freshness,
        missing_fields=final_state.get("missing_fields", []),
        pending_approval_count=pending_count,
        pending_actions=unapproved,
        saved_to_db=final_state.get("saved_to_db", False),
    )


# ─── GET /agent/session/latest ───────────────────────────────────────────────


@app.get(
    "/agent/session/latest",
    response_model=Optional[AnalyzeResponse],
    tags=["Agent"],
    summary="Retrieve the most recent agent session for the authenticated user",
)
def get_latest_session(user_id: str = Depends(get_current_user_id)):
    """
    Returns the latest agent analysis and workflow state for the authenticated user.
    Prevents running duplicate LangGraph workflows on page refreshes.
    """
    session = fetch_latest_session_for_user(user_id)
    if not session:
        return None

    checkpoint = session.get("checkpoint", {})
    state: Dict[str, Any] = checkpoint.get("state", {})
    metrics = state.get("metrics")
    llm_output = state.get("llm_output")
    metadata = session.get("metadata", {})
    pending_actions = metadata.get("pending_actions") or state.get("pending_actions", [])
    unapproved = [
        a for a in pending_actions
        if a.get("status") == ActionStatus.PENDING
    ]
    pending_count = len(unapproved)
    session_status = session.get("status", "complete")

    task_type = state.get("task_type", "credit_analysis")
    if hasattr(task_type, "value"):
        task_type = task_type.value

    freshness = state.get("data_freshness", "fresh")
    if hasattr(freshness, "value"):
        freshness = freshness.value

    ai_summary = ""
    if llm_output:
        if isinstance(llm_output, dict):
            ai_summary = llm_output.get("summary", "")
        elif hasattr(llm_output, "summary"):
            ai_summary = llm_output.summary
    elif session_status == "rejected":
        ai_summary = "Actions were rejected by user. Financial profile and roadmap preserved."

    # Extract metrics values safely
    est_cibil = 300
    health_score = 0.0
    loan_readiness = 0.0
    utilization = 0.0
    if metrics:
        if isinstance(metrics, dict):
            est_cibil = metrics.get("estimated_cibil_score", 300)
            health_score = metrics.get("overall_health_score", 0.0)
            loan_readiness = metrics.get("loan_readiness_pct", 0.0)
            utilization = metrics.get("utilization_pct", 0.0)
        else:
            est_cibil = getattr(metrics, "estimated_cibil_score", 300)
            health_score = getattr(metrics, "overall_health_score", 0.0)
            loan_readiness = getattr(metrics, "loan_readiness_pct", 0.0)
            utilization = getattr(metrics, "utilization_pct", 0.0)

    # Extract recommendations and weekly plan safely
    recs = []
    weekly = []
    priorities = []
    precautions = []
    if llm_output:
        if isinstance(llm_output, dict):
            recs = llm_output.get("recommendations", [])
            weekly = llm_output.get("weekly_plan", [])
            priorities = llm_output.get("priorities", [])
            precautions = llm_output.get("precautions", [])
        else:
            recs = getattr(llm_output, "recommendations", [])
            weekly = getattr(llm_output, "weekly_plan", [])
            priorities = getattr(llm_output, "priorities", [])
            precautions = getattr(llm_output, "precautions", [])

    action_plan = state.get("action_plan") or {}
    recs_source = action_plan.get("recommendations_source", "deterministic_fallback")
    risks_detected = state.get("risks_detected", [])

    plan_sections = []
    if priorities:
        plan_sections.append("Priorities: " + "; ".join(priorities))
    if weekly:
        plan_sections.append("Weekly Plan: " + " | ".join(weekly))
    if precautions:
        plan_sections.append("Precautions: " + "; ".join(precautions))
    financial_plan_text = "\n".join(plan_sections) if plan_sections else None

    return AnalyzeResponse(
        success=True,
        thread_id=session.get("thread_id", ""),
        user_id=user_id,
        task_type=task_type,
        estimated_cibil_score=est_cibil,
        health_score=health_score,
        loan_readiness=loan_readiness,
        utilization=utilization,
        metrics=metrics if isinstance(metrics, FinancialMetrics) else None,
        recommendations=recs,
        weekly_plan=weekly,
        ai_summary=ai_summary,
        financial_plan=financial_plan_text,
        recommendations_source=recs_source,
        priorities=priorities,
        precautions=precautions,
        risks_detected=risks_detected,
        data_freshness=freshness,
        missing_fields=state.get("missing_fields", []),
        pending_approval_count=pending_count,
        pending_actions=pending_actions,
        saved_to_db=state.get("saved_to_db", True),
    )



# ─── GET /agent/plan/{thread_id} ─────────────────────────────────────────────


@app.get(
    "/agent/plan/{thread_id}",
    response_model=PlanResponse,
    tags=["Agent"],
    summary="Retrieve a structured action plan by thread ID",
)
def get_plan(
    thread_id: str = Path(..., description="Agent session thread ID"),
    user_id: str = Depends(get_current_user_id),
):
    """Returns the full action plan for the given thread, verifying it belongs to the caller."""
    session = fetch_agent_session(thread_id)

    if not session:
        raise HTTPException(status_code=404, detail="Thread not found.")

    # User isolation: session must belong to the requesting user
    if session.get("user_id") != user_id:
        raise HTTPException(status_code=403, detail="Access denied.")

    checkpoint = session.get("checkpoint", {})
    state: Dict[str, Any] = checkpoint.get("state", {})

    action_plan = state.get("action_plan") or {}
    pending_actions = state.get("pending_actions", [])

    task_type = state.get("task_type", "credit_analysis")
    if hasattr(task_type, "value"):
        task_type = task_type.value

    return PlanResponse(
        thread_id=thread_id,
        user_id=user_id,
        task_type=task_type,
        action_plan=action_plan,
        pending_actions=[
            {
                "action_id": a.get("action_id"),
                "action_type": a.get("action_type"),
                "description": a.get("description"),
                "status": a.get("status"),
                "requested_at": a.get("requested_at"),
            }
            for a in pending_actions
        ],
        generated_at=session.get("updated_at", datetime.now(timezone.utc).isoformat()),
    )


# ─── GET /agent/obligations ───────────────────────────────────────────────────


@app.get(
    "/agent/obligations",
    response_model=ObligationResponse,
    tags=["Agent"],
    summary="List upcoming financial obligations for the authenticated user",
)
def get_obligations(user_id: str = Depends(get_current_user_id)):
    """
    Derives upcoming obligations from the user's real loans, credit cards, and profile data.
    All amounts come from stored DB records — none are fabricated.
    """
    profile = fetch_profile(user_id)
    loans = fetch_loans_for_user(user_id)
    cards = fetch_credit_cards_for_user(user_id)
    obligations: List[Obligation] = []
    total_monthly = 0.0
    next_due_date: Optional[str] = None

    for loan in loans:
        emi_amount = float(loan.get("emi") or 0.0)
        due_str = str(loan["due_date"]) if loan.get("due_date") else None
        status_val = str(loan.get("status") or "upcoming")
        lender = loan.get("lender_name") or loan.get("loan_type") or "Loan"
        obligations.append(
            Obligation(
                obligation_id=f"{user_id}:loan:{loan.get('id')}",
                obligation_type="emi",
                description=f"{lender} ({loan.get('loan_type') or 'EMI'})",
                amount=round(emi_amount, 2),
                due_date=due_str,
                status=status_val,
                source="user_provided",
            )
        )
        total_monthly += emi_amount
        if due_str and status_val != "paid" and (next_due_date is None or due_str < next_due_date):
            next_due_date = due_str

    total_card_balance = (
        sum(float(c.get("outstanding_balance") or 0.0) for c in cards)
        if cards
        else (float(profile.outstanding_balance or 0.0) if profile else 0.0)
    )
    card_count = len(cards) if cards else (int(profile.credit_cards or 0) if profile else 0)

    if total_card_balance > 0 and card_count > 0:
        min_due = round(total_card_balance * 0.05, 2)
        obligations.append(
            Obligation(
                obligation_id=f"{user_id}:cc_due",
                obligation_type="credit_card_due",
                description=f"Estimated credit card minimum due across {card_count} card(s)",
                amount=min_due,
                due_date=None,
                status="upcoming",
                source="estimated",
            )
        )
        total_monthly += min_due

    return ObligationResponse(
        user_id=user_id,
        obligations=obligations,
        total_monthly_due=round(total_monthly, 2),
        next_due_date=next_due_date,
    )


# ─── GET /agent/status/{thread_id} ───────────────────────────────────────────


@app.get(
    "/agent/status/{thread_id}",
    response_model=StatusResponse,
    tags=["Agent"],
    summary="Retrieve agent session status and audit trail",
)
def get_status(
    thread_id: str = Path(...),
    user_id: str = Depends(get_current_user_id),
):
    """Returns the session status, current node, and redacted audit trail."""
    session = fetch_agent_session(thread_id)

    if not session:
        raise HTTPException(status_code=404, detail="Thread not found.")

    if session.get("user_id") != user_id:
        raise HTTPException(status_code=403, detail="Access denied.")

    raw_trail = fetch_audit_trail(thread_id)
    audit_trail = [
        AuditEventOut(
            event_type=e.get("event_type", ""),
            node_name=e.get("node_name", ""),
            message=e.get("payload", {}).get("message", ""),
            timestamp=e.get("created_at", ""),
        )
        for e in raw_trail
    ]

    metadata = session.get("metadata", {})
    pending_actions = metadata.get("pending_actions", [])
    safe_pending = [
        {
            "action_id": a.get("action_id"),
            "action_type": a.get("action_type"),
            "description": a.get("description"),
            "status": a.get("status"),
        }
        for a in pending_actions
    ]

    return StatusResponse(
        thread_id=thread_id,
        user_id=user_id,
        status=session.get("status", "unknown"),
        current_node=None,
        audit_trail=audit_trail,
        pending_actions=safe_pending,
        created_at=session.get("created_at", ""),
        updated_at=session.get("updated_at", ""),
    )


# ─── POST /agent/approve/{thread_id} ─────────────────────────────────────────


@app.post(
    "/agent/approve/{thread_id}",
    response_model=ApproveResponse,
    tags=["Agent"],
    summary="Approve one or more pending actions",
)
def approve_actions(
    body: ApproveRequest,
    thread_id: str = Path(...),
    user_id: str = Depends(get_current_user_id),
):
    """
    Approves pending actions and resumes graph execution using the checkpointer.
    """
    if not thread_id.startswith(f"{user_id}:"):
        raise HTTPException(status_code=403, detail="Access denied.")

    if not body.action_ids:
        raise HTTPException(status_code=400, detail="No action IDs provided.")

    if len(body.action_ids) != len(set(body.action_ids)):
        raise HTTPException(status_code=400, detail="Duplicate action IDs in request.")

    session = fetch_agent_session(thread_id)
    if not session:
        raise HTTPException(status_code=404, detail="Thread not found.")
    if session.get("user_id") != user_id:
        raise HTTPException(status_code=403, detail="Access denied.")

    if agent_graph_module.agent_graph.checkpointer is None:
        raise HTTPException(status_code=500, detail="Agent checkpointer is not configured.")

    config = {"configurable": {"thread_id": thread_id}}
    snapshot = agent_graph_module.agent_graph.get_state(config)
    if not snapshot or not snapshot.values:
        raise HTTPException(status_code=404, detail="No saved workflow found for this thread.")

    state = snapshot.values
    if state.get("user_id") != user_id:
        raise HTTPException(status_code=403, detail="Access denied.")

    if "request_approval" not in snapshot.next:
        raise HTTPException(status_code=400, detail="Workflow is not awaiting approval.")

    pending_actions = state.get("pending_actions", [])
    all_actions = {a["action_id"]: a for a in pending_actions if a.get("action_id")}
    pending_ids = {
        a["action_id"] for a in pending_actions
        if a.get("status") == ActionStatus.PENDING and a.get("action_id")
    }
    decided_ids = (
        set(state.get("approved_action_ids", []))
        | set(state.get("rejected_action_ids", []))
        | {
            aid for aid, act in all_actions.items()
            if act.get("status") in (ActionStatus.APPROVED, ActionStatus.REJECTED)
        }
    )

    unknown = [aid for aid in body.action_ids if aid not in all_actions]
    if unknown:
        raise HTTPException(status_code=400, detail=f"Unknown action ID(s): {', '.join(sorted(unknown))}.")

    already_decided = [aid for aid in body.action_ids if aid in decided_ids]
    if already_decided:
        raise HTTPException(status_code=400, detail=f"Action ID(s) already decided: {', '.join(sorted(already_decided))}.")

    not_pending = [aid for aid in body.action_ids if aid not in pending_ids]
    if not_pending:
        raise HTTPException(status_code=400, detail=f"Action ID(s) not pending approval: {', '.join(sorted(not_pending))}.")

    try:
        resumed_state = resume_agent(
            user_id=user_id,
            thread_id=thread_id,
            approved_action_ids=body.action_ids,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.error("Error resuming workflow for thread %s: %s", thread_id, exc)
        raise HTTPException(status_code=500, detail="Failed to resume agent workflow.")

    remaining_unapproved = [
        a for a in resumed_state.get("pending_actions", [])
        if a.get("status") == ActionStatus.PENDING
    ]
    exec_results = resumed_state.get("execution_results", [])
    has_failed_exec = any(
        r.get("action_id") in body.action_ids and r.get("status") in ("failed", "safety_blocked", "refused")
        for r in exec_results
    )
    if resumed_state.get("error") or has_failed_exec:
        session_status = "failed"
    elif remaining_unapproved:
        session_status = "awaiting_approval"
    else:
        session_status = "complete"

    save_agent_session(
        thread_id=thread_id,
        user_id=user_id,
        checkpoint={"state": dict(resumed_state)},
        status=session_status,
        metadata={
            "pending_actions": resumed_state.get("pending_actions", []),
            "execution_results": resumed_state.get("execution_results", []),
        },
    )

    return ApproveResponse(
        thread_id=thread_id,
        approved_action_ids=body.action_ids,
        message=f"{len(body.action_ids)} action(s) approved and processed.",
        execution_results=resumed_state.get("execution_results", []),
    )


# ─── POST /agent/reject/{thread_id} ─────────────────────────────────────────


@app.post(
    "/agent/reject/{thread_id}",
    response_model=RejectResponse,
    tags=["Agent"],
    summary="Reject one or more pending actions",
)
def reject_actions(
    body: RejectRequest,
    thread_id: str = Path(...),
    user_id: str = Depends(get_current_user_id),
):
    """
    Rejects pending actions and updates workflow execution using the checkpointer.
    """
    if not thread_id.startswith(f"{user_id}:"):
        raise HTTPException(status_code=403, detail="Access denied.")

    if not body.action_ids:
        raise HTTPException(status_code=400, detail="No action IDs provided.")

    if len(body.action_ids) != len(set(body.action_ids)):
        raise HTTPException(status_code=400, detail="Duplicate action IDs in request.")

    session = fetch_agent_session(thread_id)
    if not session:
        raise HTTPException(status_code=404, detail="Thread not found.")
    if session.get("user_id") != user_id:
        raise HTTPException(status_code=403, detail="Access denied.")

    if agent_graph_module.agent_graph.checkpointer is None:
        raise HTTPException(status_code=500, detail="Agent checkpointer is not configured.")

    config = {"configurable": {"thread_id": thread_id}}
    snapshot = agent_graph_module.agent_graph.get_state(config)
    if not snapshot or not snapshot.values:
        raise HTTPException(status_code=404, detail="No saved workflow found for this thread.")

    state = snapshot.values
    if state.get("user_id") != user_id:
        raise HTTPException(status_code=403, detail="Access denied.")

    if "request_approval" not in snapshot.next:
        raise HTTPException(status_code=400, detail="Workflow is not awaiting approval.")

    pending_actions = state.get("pending_actions", [])
    all_actions = {a["action_id"]: a for a in pending_actions if a.get("action_id")}
    pending_ids = {
        a["action_id"] for a in pending_actions
        if a.get("status") == ActionStatus.PENDING and a.get("action_id")
    }
    decided_ids = (
        set(state.get("approved_action_ids", []))
        | set(state.get("rejected_action_ids", []))
        | {
            aid for aid, act in all_actions.items()
            if act.get("status") in (ActionStatus.APPROVED, ActionStatus.REJECTED)
        }
    )

    unknown = [aid for aid in body.action_ids if aid not in all_actions]
    if unknown:
        raise HTTPException(status_code=400, detail=f"Unknown action ID(s): {', '.join(sorted(unknown))}.")

    already_decided = [aid for aid in body.action_ids if aid in decided_ids]
    if already_decided:
        raise HTTPException(status_code=400, detail=f"Action ID(s) already decided: {', '.join(sorted(already_decided))}.")

    not_pending = [aid for aid in body.action_ids if aid not in pending_ids]
    if not_pending:
        raise HTTPException(status_code=400, detail=f"Action ID(s) not pending approval: {', '.join(sorted(not_pending))}.")

    try:
        resumed_state = resume_agent(
            user_id=user_id,
            thread_id=thread_id,
            rejected_action_ids=body.action_ids,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.error("Error rejecting actions for thread %s: %s", thread_id, exc)
        raise HTTPException(status_code=500, detail="Failed to resume agent workflow.")

    remaining_unapproved = [
        a for a in resumed_state.get("pending_actions", [])
        if a.get("status") == ActionStatus.PENDING
    ]
    if resumed_state.get("error"):
        session_status = "failed"
    elif remaining_unapproved:
        session_status = "awaiting_approval"
    elif all(a.get("status") == ActionStatus.REJECTED for a in resumed_state.get("pending_actions", [])):
        session_status = "rejected"
    else:
        session_status = "complete"

    save_agent_session(
        thread_id=thread_id,
        user_id=user_id,
        checkpoint={"state": dict(resumed_state)},
        status=session_status,
        metadata={
            "pending_actions": resumed_state.get("pending_actions", []),
            "execution_results": resumed_state.get("execution_results", []),
        },
    )

    return RejectResponse(
        thread_id=thread_id,
        rejected_action_ids=body.action_ids,
        message=f"{len(body.action_ids)} action(s) rejected.",
    )


# ─── Dev entrypoint ───────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.PORT, reload=True)
