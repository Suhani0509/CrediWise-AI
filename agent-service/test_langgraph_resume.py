
from typing import TypedDict
from langgraph.graph import StateGraph, END
from langgraph.checkpoint.memory import MemorySaver


class TestState(TypedDict, total=False):
    value: str
    approved: bool


def approval_node(state: TestState):
    if not state.get("approved", False):
        return {"value": "approval_node_ran_without_approval"}
    return {"value": "approved_and_resumed"}


builder = StateGraph(TestState)
builder.add_node("approval", approval_node)
builder.set_entry_point("approval")
builder.add_edge("approval", END)

graph = builder.compile(
    checkpointer=MemorySaver(),
    interrupt_before=["approval"],
)

config = {"configurable": {"thread_id": "resume-test-003"}}

first = graph.invoke({"value": "waiting", "approved": False}, config=config)
print("First invocation:", first)
print("Pending nodes:", graph.get_state(config).next)

# Resume by updating the checkpointed state, then continue.
graph.update_state(config, {"approved": True})
second = graph.invoke(None, config=config)
print("Second invocation:", second)
print("Remaining nodes:", graph.get_state(config).next)
