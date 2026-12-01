"""
app/policies/permissions.py — Action permission levels.

Actions are classified by risk level. Only SAFE actions may be executed
without explicit user approval. REQUIRES_APPROVAL and PROHIBITED actions
must never be silently executed.
"""
from __future__ import annotations

from enum import Enum
from typing import Dict


class PermissionLevel(str, Enum):
    SAFE = "safe"                           # Informational, read-only
    REQUIRES_APPROVAL = "requires_approval"  # Must pause for user confirmation
    PROHIBITED = "prohibited"               # Never execute — no integration registered


# Registry: action_type → permission level
ACTION_PERMISSIONS: Dict[str, PermissionLevel] = {
    # Informational
    "generate_report": PermissionLevel.SAFE,
    "compute_metrics": PermissionLevel.SAFE,
    "list_obligations": PermissionLevel.SAFE,
    "send_summary_email": PermissionLevel.REQUIRES_APPROVAL,

    # Scheduling
    "schedule_reminder": PermissionLevel.REQUIRES_APPROVAL,

    # Financial recommendations (advice only — no transaction)
    "financial_recommendation": PermissionLevel.REQUIRES_APPROVAL,
    "reduce_utilization": PermissionLevel.REQUIRES_APPROVAL,

    # Financial actions — PROHIBITED until integrations are registered
    "initiate_payment": PermissionLevel.PROHIBITED,
    "initiate_investment": PermissionLevel.PROHIBITED,
    "submit_loan_application": PermissionLevel.PROHIBITED,
    "file_tax_return": PermissionLevel.PROHIBITED,
    "transfer_funds": PermissionLevel.PROHIBITED,
}


def get_permission_level(action_type: str) -> PermissionLevel:
    """Returns the permission level for an action type.

    Unknown action types default to PROHIBITED (safe-fail).
    """
    return ACTION_PERMISSIONS.get(action_type, PermissionLevel.PROHIBITED)


def requires_approval(action_type: str) -> bool:
    level = get_permission_level(action_type)
    return level == PermissionLevel.REQUIRES_APPROVAL


def is_prohibited(action_type: str) -> bool:
    level = get_permission_level(action_type)
    return level == PermissionLevel.PROHIBITED
