"""
tests/unit/test_policies.py — Unit tests for permission and safety policies.
"""
import sys, os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

import pytest
from app.policies.permissions import (
    PermissionLevel,
    get_permission_level,
    requires_approval,
    is_prohibited,
)
from app.policies.safety import (
    SafetyViolation,
    assert_action_not_prohibited,
    assert_user_id_matches,
    assert_action_approved,
    assert_idempotency_key_not_reused,
    run_all_assertions,
)


class TestPermissions:
    def test_safe_action(self):
        assert get_permission_level("generate_report") == PermissionLevel.SAFE

    def test_requires_approval(self):
        assert get_permission_level("schedule_reminder") == PermissionLevel.REQUIRES_APPROVAL
        assert requires_approval("schedule_reminder") is True

    def test_prohibited_action(self):
        assert is_prohibited("initiate_payment") is True
        assert is_prohibited("transfer_funds") is True
        assert is_prohibited("submit_loan_application") is True

    def test_unknown_action_defaults_to_prohibited(self):
        assert is_prohibited("make_magic_happen") is True

    def test_prohibited_is_not_requires_approval(self):
        assert requires_approval("initiate_payment") is False


class TestSafetyAssertions:
    def test_prohibited_raises(self):
        with pytest.raises(SafetyViolation, match="prohibited"):
            assert_action_not_prohibited("initiate_payment")

    def test_safe_does_not_raise(self):
        assert_action_not_prohibited("generate_report")  # no exception

    def test_user_id_mismatch_raises(self):
        with pytest.raises(SafetyViolation, match="mismatch"):
            assert_user_id_matches("user-A", "user-B")

    def test_user_id_match_passes(self):
        assert_user_id_matches("user-A", "user-A")  # no exception

    def test_not_approved_raises(self):
        with pytest.raises(SafetyViolation, match="not been approved"):
            assert_action_approved("action-999", ["action-1", "action-2"])

    def test_approved_passes(self):
        assert_action_approved("action-1", ["action-1", "action-2"])

    def test_duplicate_execution_raises(self):
        with pytest.raises(SafetyViolation, match="already executed"):
            assert_idempotency_key_not_reused("action-1", ["action-1"])

    def test_first_execution_passes(self):
        assert_idempotency_key_not_reused("action-new", ["action-old"])

    def test_run_all_assertions_prohibited(self):
        action = {"action_id": "x", "action_type": "initiate_payment"}
        with pytest.raises(SafetyViolation):
            run_all_assertions(
                action=action,
                state_user_id="u1",
                token_user_id="u1",
                approved_ids=["x"],
            )

    def test_run_all_assertions_user_mismatch(self):
        action = {"action_id": "x", "action_type": "generate_report"}
        with pytest.raises(SafetyViolation, match="mismatch"):
            run_all_assertions(
                action=action,
                state_user_id="u1",
                token_user_id="u2",
                approved_ids=["x"],
            )
