import os
from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # ── Supabase ─────────────────────────────────────────────────────────────
    SUPABASE_URL: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_JWT_SECRET: str = ""

    # ── OpenRouter / LLM ─────────────────────────────────────────────────────
    OPENROUTER_API_KEY: str = ""
    LLM_MODEL: str = "deepseek/deepseek-chat-v3"

    # ── Service ───────────────────────────────────────────────────────────────
    PYTHON_ENV: str = "development"
    NEXTJS_ORIGIN: str = "http://localhost:3000"
    PORT: int = 8000

    # ── Agent ─────────────────────────────────────────────────────────────────
    # Maximum seconds to wait for the LLM before falling back
    LLM_TIMEOUT_SECONDS: int = 30
    # If True, profile_override is accepted (dev only — must be False in prod)
    ALLOW_PROFILE_OVERRIDE: bool = True

    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(__file__), ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
