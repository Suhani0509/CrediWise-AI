"""
app/policies/safety.py — Pre-execution safety assertions.

All assertions must pass before any action is executed. These are
deterministic checks — no LLM, no network call.
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional

from app.policies.permissions import get_permission_level, PermissionLevel


class SafetyViolation(Exception):
    """Raised when a safety assertion fails."""


def assert_action_not_prohibited(action_type: str) -> None:
    """Raises SafetyViolation if the action is prohibited."""
    if get_permission_level(action_type) == PermissionLevel.PROHIBITED:
        raise SafetyViolation(
            f"Action '{action_type}' is prohibited. No registered integration exists."
        )


def assert_user_id_matches(
    state_user_id: str,
    token_user_id: str,
) -> None:
    """State user_id must equal the JWT-verified user_id."""
    if state_user_id != token_user_id:
        raise SafetyViolation(
            "User ID mismatch between state and token — possible cross-user contamination."
        )


def assert_action_approved(
    action_id: str,
    approved_ids: List[str],
) -> None:
    """Raises SafetyViolation if the action was not explicitly approved."""
    if action_id not in approved_ids:
        raise SafetyViolation(
            f"Action '{action_id}' has not been approved by the user."
        )


def assert_idempotency_key_not_reused(
    action_id: str,
    executed_ids: List[str],
) -> None:
    """Raises SafetyViolation if the action_id was already executed (idempotency)."""
    if action_id in executed_ids:
        raise SafetyViolation(
            f"Action '{action_id}' was already executed. Duplicate execution prevented."
        )


def run_all_assertions(
    action: Dict[str, Any],
    state_user_id: str,
    token_user_id: str,
    approved_ids: List[str],
    executed_ids: Optional[List[str]] = None,
) -> None:
    """Runs all safety assertions in sequence. Raises SafetyViolation on any failure."""
    assert_user_id_matches(state_user_id, token_user_id)
    assert_action_not_prohibited(action.get("action_type", ""))
    assert_action_approved(action.get("action_id", ""), approved_ids)
    assert_idempotency_key_not_reused(
        action.get("action_id", ""), executed_ids or []
    )
