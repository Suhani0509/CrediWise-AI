import logging
import uuid
from datetime import datetime, timezone
from typing import Optional, Dict, Any
from supabase import create_client, Client
from config import settings
from schemas import ProfileData

logger = logging.getLogger("supabase_client")

_client: Optional[Client] = None


def _is_valid_uuid(value: Any) -> bool:
    if not value or not isinstance(value, str):
        return False
    try:
        uuid.UUID(value)
        return True
    except (ValueError, AttributeError, TypeError):
        return False


def get_supabase_client() -> Optional[Client]:
    """Returns a cached Supabase client initialized with the service-role key."""
    global _client
    if _client is not None:
        return _client

    url = settings.SUPABASE_URL
    key = settings.SUPABASE_SERVICE_ROLE_KEY

    if not url or not key:
        logger.warning("SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not configured.")
        return None

    try:
        _client = create_client(url, key)
        return _client
    except Exception as e:
        logger.error(f"Failed to initialize Supabase client: {e}")
        return None


def fetch_profile(user_id: str) -> Optional[ProfileData]:
    """Fetches user profile row from Supabase 'profiles' table for the verified user_id."""
    if not _is_valid_uuid(user_id):
        logger.debug(f"Skipping Supabase profile fetch for non-UUID user_id: {user_id}")
        return None

    client = get_supabase_client()
    if not client:
        logger.warning(f"No Supabase client available to fetch profile for user {user_id}")
        return None

    try:
        response = client.table("profiles").select("*").eq("id", user_id).limit(1).execute()
        if response.data and len(response.data) > 0:
            row = response.data[0]
            return ProfileData(
                id=str(row.get("id")),
                full_name=row.get("full_name"),
                email=row.get("email"),
                monthly_income=float(row.get("monthly_income") or 0.0),
                employment_type=row.get("employment_type"),
                credit_cards=int(row.get("credit_cards") or 0),
                credit_limit=float(row.get("credit_limit") or 0.0),
                outstanding_balance=float(row.get("outstanding_balance") or 0.0),
                active_loans=row.get("active_loans") or "None",
                missed_payments=int(row.get("missed_payments") or 0),
                credit_enquiries=int(row.get("credit_enquiries") or 0),
                onboarding_completed=bool(row.get("onboarding_completed") or False),
            )
        return None
    except Exception as e:
        logger.error(f"Error fetching profile for {user_id}: {e}")
        return None


def save_financial_analysis(user_id: str, data: Dict[str, Any]) -> bool:
    """Persists analysis row in Supabase 'financial_analysis' table matching live columns.

    Live columns:
      user_id (uuid), credit_health (numeric), predicted_score (numeric),
      loan_readiness (numeric), analysis (jsonb).
    """
    if not _is_valid_uuid(user_id):
        if settings.PYTHON_ENV != "development":
            raise ValueError("Invalid user_id: UUID required for financial_analysis persistence.")
        logger.warning(f"Skipping financial_analysis DB write for non-UUID user_id: {user_id}")
        return False

    client = get_supabase_client()
    if not client:
        logger.warning(f"No Supabase client available to save analysis for user {user_id}")
        return False

    try:
        payload = {
            "user_id": user_id,
            "credit_health": float(data.get("credit_health") or 0.0),
            "predicted_score": float(data.get("predicted_score") or 300),
            "loan_readiness": float(data.get("loan_readiness") or 0.0),
            "analysis": {
                "health": data.get("health", "Moderate"),
                "utilization": float(data.get("utilization") or 0.0),
                "recommendations": data.get("recommendations", []),
                "updated_at": datetime.now(timezone.utc).isoformat(),
            },
        }
        existing = (
            client.table("financial_analysis")
            .select("id")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )
        if existing.data:
            row_id = existing.data[0]["id"]
            resp = client.table("financial_analysis").update(payload).eq("id", row_id).eq("user_id", user_id).execute()
        else:
            resp = client.table("financial_analysis").insert(payload).execute()

        if hasattr(resp, "data") and resp.data is not None and len(resp.data) == 0:
            logger.error(f"financial_analysis write returned empty response for {user_id}")
            return False
        return True
    except Exception as e:
        logger.error(f"Error saving financial analysis for {user_id}: {e}")
        return False
