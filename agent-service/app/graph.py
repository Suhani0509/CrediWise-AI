"""
app/graph.py — LangGraph construction with conditional edges, typed state,
               and resumable approval workflow.

Graph topology (simplified):
  load_profile
       │
  validate_data
       │
  classify_task
       │
  run_analysis
       │
  detect_risks
       │
  generate_plan
       │
  apply_policies ──[needs_approval?]──► request_approval ──(interrupt)
       │                                       │
       │  [no pending]                  (resume after approve/reject)
       ▼                                       │
  execute_action ◄───────────────────────────────┘
       │
  verify_persist
       │
      END
"""
# from _pytest import config
from __future__ import annotations
from langgraph.checkpoint.postgres import PostgresSaver
from langgraph.checkpoint.memory import MemorySaver

import uuid
import logging
from typing import Any, Dict, List, Optional

from langgraph.graph import END, StateGraph

from app.nodes.apply_policies import node_apply_policies
from app.nodes.classify_task import node_classify_task
from app.nodes.detect_risks import node_detect_risks
from app.nodes.execute_action import node_execute_action
from app.nodes.generate_plan import node_generate_plan
from app.nodes.load_profile import node_load_profile
from app.nodes.request_approval import node_request_approval
from app.nodes.run_analysis import node_run_analysis
from app.nodes.validate_data import node_validate_data
from app.nodes.verify_persist import node_verify_persist
from app.state import AgentState, ActionStatus

logger = logging.getLogger("graph")


# ── Edge condition functions ───────────────────────────────────────────────────


def _needs_approval(state: AgentState) -> str:
    """Routes to 'request_approval' if any action is pending, else 'execute_action'."""
    pending: List[Dict[str, Any]] = state.get("pending_actions", [])
    unapproved = [
        a for a in pending
        if a.get("status") == ActionStatus.PENDING
    ]
    return "request_approval" if unapproved else "execute_action"


def _has_error(state: AgentState) -> str:
    """Short-circuits to END if a critical error was set."""
    return "end" if state.get("error") else "continue"


# ── Graph construction ─────────────────────────────────────────────────────────


def create_agent_graph(checkpointer: Any = None) -> Any:
    """Builds and compiles the CrediWise AI agentic StateGraph."""
    if checkpointer is None:
        checkpointer = MemorySaver()
    workflow = StateGraph(AgentState)

    # Nodes
    workflow.add_node("load_profile", node_load_profile)
    workflow.add_node("validate_data", node_validate_data)
    workflow.add_node("classify_task", node_classify_task)
    workflow.add_node("run_analysis", node_run_analysis)
    workflow.add_node("detect_risks", node_detect_risks)
    workflow.add_node("generate_plan", node_generate_plan)
    workflow.add_node("apply_policies", node_apply_policies)
    workflow.add_node("request_approval", node_request_approval)
    workflow.add_node("execute_action", node_execute_action)
    workflow.add_node("verify_persist", node_verify_persist)

    # Entry point
    workflow.set_entry_point("load_profile")

    # Linear edges
    workflow.add_edge("load_profile", "validate_data")
    workflow.add_edge("validate_data", "classify_task")
    workflow.add_edge("classify_task", "run_analysis")
    workflow.add_edge("run_analysis", "detect_risks")
    workflow.add_edge("detect_risks", "generate_plan")
    workflow.add_edge("generate_plan", "apply_policies")

    # Conditional: needs approval?
    workflow.add_conditional_edges(
        "apply_policies",
        _needs_approval,
        {
            "request_approval": "request_approval",
            "execute_action": "execute_action",
        },
    )

    # After request_approval (NodeInterrupt will stop here; resume routes to execute_action)
    workflow.add_edge("request_approval", "execute_action")

    # Final stretch
    workflow.add_edge("execute_action", "verify_persist")
    workflow.add_edge("verify_persist", END)

    # return workflow.compile()
    return workflow.compile(
        checkpointer=checkpointer,
        interrupt_before=["request_approval"],
    )


# ── Singleton compiled graph ───────────────────────────────────────────────────
agent_graph = create_agent_graph()
def configure_checkpointer(checkpointer: Any) -> None:
    """Replace the graph with one using the configured persistent saver."""
    global agent_graph
    if isinstance(getattr(agent_graph, "checkpointer", None), PostgresSaver) and isinstance(checkpointer, MemorySaver):
        logger.warning(
            "Attempted to replace PostgresSaver with MemorySaver; ignoring to preserve production checkpointer."
        )
        return
    agent_graph = create_agent_graph(checkpointer=checkpointer)


# ── Public runner ──────────────────────────────────────────────────────────────


def run_agent(
    user_id: str,
    request_text: Optional[str] = None,
    profile_override: Optional[Dict[str, Any]] = None,
    thread_id: Optional[str] = None,
) -> AgentState:
    """
    Invokes the agent graph synchronously.

    `thread_id` is scoped to <user_id>:<uuid4> to guarantee user isolation.
    If not supplied one is generated fresh.
    """
    if not thread_id:
        thread_id = f"{user_id}:{uuid.uuid4()}"

    # Ensure thread_id is scoped to this user
    if not thread_id.startswith(f"{user_id}:"):
        logger.error(
            "thread_id %s does not belong to user %s — rejecting.", thread_id, user_id
        )
        raise ValueError("thread_id / user_id mismatch.")

    initial_state: AgentState = {
        "thread_id": thread_id,
        "user_id": user_id,
        "request_text": request_text,
        "profile_override": profile_override,
        "risks_detected": [],
        "missing_fields": [],
        "pending_actions": [],
        "approved_action_ids": [],
        "rejected_action_ids": [],
        "execution_results": [],
        "audit_events": [],
        "saved_to_db": False,
        "follow_up_scheduled": False,
    }

    config = {
        "configurable": {
            "thread_id": thread_id,
        }
    }

    final_state = agent_graph.invoke(initial_state, config=config)
    return final_state


def resume_agent(
    user_id: str,
    thread_id: str,
    approved_action_ids: Optional[List[str]] = None,
    rejected_action_ids: Optional[List[str]] = None,
) -> AgentState:
    """Resume a saved workflow after validating its pending approvals."""

    if not thread_id.startswith(f"{user_id}:"):
        raise ValueError("thread_id / user_id mismatch.")

    if agent_graph.checkpointer is None:
        raise ValueError("Agent checkpointer is not configured.")

    config = {"configurable": {"thread_id": thread_id}}
    snapshot = agent_graph.get_state(config)

    if not snapshot or not snapshot.values:
        raise ValueError("No saved workflow found for this thread.")

    state = snapshot.values

    if state.get("user_id") != user_id:
        raise ValueError("Workflow does not belong to this user.")

    # Only resume when the graph is paused before approval.
    if "request_approval" not in snapshot.next:
        raise ValueError("Workflow is not awaiting approval.")

    pending_actions = state.get("pending_actions", [])
    all_actions = {
        action["action_id"]: action
        for action in pending_actions
        if action.get("action_id")
    }
    pending_ids = {
        action["action_id"]
        for action in pending_actions
        if action.get("status") == ActionStatus.PENDING
        and action.get("action_id")
    }
    decided_ids = (
        set(state.get("approved_action_ids", []))
        | set(state.get("rejected_action_ids", []))
        | {
            aid for aid, act in all_actions.items()
            if act.get("status") in (ActionStatus.APPROVED, ActionStatus.REJECTED)
        }
    )

    approved_list = approved_action_ids or []
    rejected_list = rejected_action_ids or []

    # Check duplicate action IDs within each list
    if len(approved_list) != len(set(approved_list)):
        raise ValueError("Duplicate action IDs in approved list.")
    if len(rejected_list) != len(set(rejected_list)):
        raise ValueError("Duplicate action IDs in rejected list.")

    approved_requested = set(approved_list)
    rejected_requested = set(rejected_list)

    if approved_requested & rejected_requested:
        raise ValueError("An action cannot be both approved and rejected.")

    requested_ids = approved_requested | rejected_requested

    if not requested_ids:
        raise ValueError("Provide at least one action decision.")

    # Check for unknown action IDs
    unknown_ids = requested_ids - set(all_actions.keys())
    if unknown_ids:
        raise ValueError(f"Unknown action ID(s): {', '.join(sorted(unknown_ids))}.")

    # Check for already decided action IDs
    already_decided = requested_ids & decided_ids
    if already_decided:
        raise ValueError(f"Action ID(s) already decided: {', '.join(sorted(already_decided))}.")

    # Check that all requested action IDs are genuinely pending
    if not requested_ids.issubset(pending_ids):
        raise ValueError("One or more actions are not pending approval.")

    approved = set(state.get("approved_action_ids", []))
    rejected = set(state.get("rejected_action_ids", []))

    approved.update(approved_requested)
    rejected.update(rejected_requested)

    # Rejection takes precedence.
    approved.difference_update(rejected)

    # Update action statuses consistently with the decision.
    updated_actions = []
    for action in pending_actions:
        updated = dict(action)
        action_id = updated.get("action_id")

        if action_id in rejected_requested:
            updated["status"] = ActionStatus.REJECTED
        elif action_id in approved_requested:
            updated["status"] = ActionStatus.APPROVED

        updated_actions.append(updated)

    agent_graph.update_state(
        config,
        {
            "approved_action_ids": list(approved),
            "rejected_action_ids": list(rejected),
            "pending_actions": updated_actions,
        },
    )

    return agent_graph.invoke(None, config=config)