"""
agent-service/main.py — CrediWise AI Agent Service FastAPI entrypoint.
Delegates to the modern app.main application with full LangGraph workflow,
PostgreSQL checkpointer, and approval endpoints.
"""
from config import settings
from app.main import app

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.PORT, reload=True)
