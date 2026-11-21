from langgraph.graph import StateGraph, END
from langgraph.checkpoint.memory import MemorySaver
from state import AgentState
from nodes import (
    node_load_profile,
    node_validate_data,
    node_run_calculators,
    node_detect_risks,
    node_call_llm,
    node_validate_response,
    node_persist_result,
)


def create_agent_graph():
    """Builds and compiles the LangGraph Credit Coach StateGraph."""
    workflow = StateGraph(AgentState)

    # 1. Add Nodes
    workflow.add_node("load_profile", node_load_profile)
    workflow.add_node("validate_data", node_validate_data)
    workflow.add_node("run_calculators", node_run_calculators)
    workflow.add_node("detect_risks", node_detect_risks)
    workflow.add_node("call_llm", node_call_llm)
    workflow.add_node("validate_response", node_validate_response)
    workflow.add_node("persist_result", node_persist_result)

    # 2. Add Linear Flow Edges
    workflow.set_entry_point("load_profile")
    workflow.add_edge("load_profile", "validate_data")
    workflow.add_edge("validate_data", "run_calculators")
    workflow.add_edge("run_calculators", "detect_risks")
    workflow.add_edge("detect_risks", "call_llm")
    workflow.add_edge("call_llm", "validate_response")
    workflow.add_edge("validate_response", "persist_result")
    workflow.add_edge("persist_result", END)

    # 3. Compile
    return workflow.compile()


# Compiled singleton graph
credit_coach_graph = create_agent_graph()


def run_credit_coach_agent(user_id: str, profile_override: dict | None = None) -> AgentState:
    """Executes the compiled LangGraph workflow synchronously."""
    initial_state: AgentState = {
        "user_id": user_id,
        "profile_override": profile_override,
        "risks_detected": [],
        "saved_to_db": False,
    }
    final_state = credit_coach_graph.invoke(initial_state)
    return final_state
