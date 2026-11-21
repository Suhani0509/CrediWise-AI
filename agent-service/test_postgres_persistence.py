
import os
from dotenv import load_dotenv
from psycopg_pool import ConnectionPool
from langgraph.checkpoint.postgres import PostgresSaver
from langgraph.graph import StateGraph, END
from typing import TypedDict

load_dotenv()

DATABASE_URL = os.getenv("LANGGRAPH_DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError("LANGGRAPH_DATABASE_URL is missing from .env")

class TestState(TypedDict):
    value: str

def write_value(state: TestState) -> TestState:
    return state

workflow = StateGraph(TestState)
workflow.add_node("write_value", write_value)
workflow.set_entry_point("write_value")
workflow.add_edge("write_value", END)

config = {
    "configurable": {
        "thread_id": "crediwise-persistence-test-001"
    }
}

# Write a checkpoint, then close the database pool.
with ConnectionPool(
    conninfo=DATABASE_URL,
    min_size=1,
    max_size=2,
    kwargs={"autocommit": True, "prepare_threshold": 0},
) as pool:
    saver = PostgresSaver(pool)
    saver.setup()
    graph = workflow.compile(checkpointer=saver)
    graph.invoke({"value": "persistence-test-passed"}, config=config)
    print("Checkpoint written to PostgreSQL.")

# Open a new pool and retrieve the checkpoint.
with ConnectionPool(
    conninfo=DATABASE_URL,
    min_size=1,
    max_size=2,
    kwargs={"autocommit": True, "prepare_threshold": 0},
) as pool:
    saver = PostgresSaver(pool)
    graph = workflow.compile(checkpointer=saver)
    saved_state = graph.get_state(config)

    actual = saved_state.values.get("value")
    print("Value retrieved:", actual)

    if actual != "persistence-test-passed":
        raise RuntimeError("Persistence test failed.")

    print("SUCCESS: checkpoint survived closing and reopening the connection pool.")
