-- CrediWise AI — Phase 1 Agent Tables Migration
-- Run in: Supabase Dashboard → SQL Editor → New Query → Run
-- Safe to run multiple times (IF NOT EXISTS guards).
-- These tables do NOT modify the existing profiles or financial_analysis tables.

-- ─── 1. Agent Sessions Table ────────────────────────────────────────────────
-- Stores resumable LangGraph state checkpoints, one row per agent thread.

CREATE TABLE IF NOT EXISTS public.agent_sessions (
    thread_id    TEXT PRIMARY KEY,
    user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    checkpoint   JSONB NOT NULL DEFAULT '{}'::jsonb,
    metadata     JSONB          DEFAULT '{}'::jsonb,
    status       TEXT           DEFAULT 'running',
    -- status values: running | awaiting_approval | approved_pending_resume |
    --                rejected | complete | failed
    created_at   TIMESTAMPTZ    DEFAULT timezone('utc'::text, now()),
    updated_at   TIMESTAMPTZ    DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_agent_sessions_user_id
    ON public.agent_sessions (user_id);

CREATE INDEX IF NOT EXISTS idx_agent_sessions_status
    ON public.agent_sessions (status);

-- ─── 2. Agent Audit Log Table ───────────────────────────────────────────────
-- Append-only immutable audit trail of every node execution.
-- NEVER contains: raw account balances, JWT tokens, full email addresses, passwords.

CREATE TABLE IF NOT EXISTS public.agent_audit_log (
    id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    thread_id   TEXT,
    node_name   TEXT        NOT NULL,
    event_type  TEXT        NOT NULL,
    -- event_type values: node_start | node_end | tool_call | approval_requested |
    --                    approval_granted | action_executed | action_rejected |
    --                    safety_violation | policy_block | error
    payload     JSONB       DEFAULT '{}'::jsonb,
    created_at  TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_audit_log_user_id
    ON public.agent_audit_log (user_id);

CREATE INDEX IF NOT EXISTS idx_audit_log_thread_id
    ON public.agent_audit_log (thread_id);

CREATE INDEX IF NOT EXISTS idx_audit_log_created_at
    ON public.agent_audit_log (created_at DESC);

-- ─── 3. Row Level Security ──────────────────────────────────────────────────

ALTER TABLE public.agent_sessions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_audit_log ENABLE ROW LEVEL SECURITY;

-- agent_sessions: users may only read their own sessions (agent writes via service-role key)
CREATE POLICY "Users can view own sessions"
    ON public.agent_sessions FOR SELECT
    USING (auth.uid() = user_id);

-- agent_audit_log: users may only read their own audit events
CREATE POLICY "Users can view own audit log"
    ON public.agent_audit_log FOR SELECT
    USING (auth.uid() = user_id);

-- Note: INSERT and UPDATE on both tables are performed by the agent service
-- using the service-role key (bypasses RLS), so no INSERT policies are needed
-- for the user role.
