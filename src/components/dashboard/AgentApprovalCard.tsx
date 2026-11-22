"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle,
  XCircle,
  Clock,
  Zap,
  ShieldCheck,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Loader2,
} from "lucide-react";

export interface PendingAction {
  action_id: string;
  action_type: string;
  description: string;
  priority?: string;
  amount?: number;
  rationale?: string;
}

export interface ExecutionResult {
  action_id: string;
  status: string;
  message?: string;
  executed_at?: string;
}

interface AgentApprovalCardProps {
  threadId: string;
  pendingActions: PendingAction[];
  onApproved: (results: ExecutionResult[]) => void;
  onRejected: () => void;
}

type CardState = "pending" | "approving" | "rejecting" | "approved" | "rejected" | "error";

function isLoading(s: CardState) {
  return s === "approving" || s === "rejecting";
}

const ACTION_ICONS: Record<string, React.ReactNode> = {
  schedule_reminder: <Clock size={15} className="text-blue-400" />,
  generate_report: <ShieldCheck size={15} className="text-emerald-400" />,
  reduce_utilization: <Zap size={15} className="text-amber-400" />,
  credit_limit_increase: <Zap size={15} className="text-violet-400" />,
  default: <CheckCircle size={15} className="text-zinc-400" />,
};

const PRIORITY_BADGE: Record<string, string> = {
  high: "bg-red-500/15 text-red-400 border-red-500/30",
  medium: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  low: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
};

export function AgentApprovalCard({
  threadId,
  pendingActions,
  onApproved,
  onRejected,
}: AgentApprovalCardProps) {
  const [state, setState] = useState<CardState>("pending");
  const [results, setResults] = useState<ExecutionResult[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [expanded, setExpanded] = useState(true);

  const actionIds = pendingActions.map((a) => a.action_id);

  async function handleApprove() {
    setState("approving");
    try {
      const res = await fetch(`/api/agent/approve/${threadId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action_ids: actionIds }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(err.error || `HTTP ${res.status}`);
      }

      const data = await res.json();
      const execResults: ExecutionResult[] =
        data.execution_results ||
        actionIds.map((id) => ({
          action_id: id,
          status: "executed",
          executed_at: new Date().toISOString(),
        }));

      setResults(execResults);
      setState("approved");
      onApproved(execResults);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Approval failed");
      setState("error");
    }
  }

  async function handleReject() {
    setState("rejecting");
    try {
      const res = await fetch(`/api/agent/reject/${threadId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action_ids: actionIds }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(err.error || `HTTP ${res.status}`);
      }

      setState("rejected");
      onRejected();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Rejection failed");
      setState("error");
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative rounded-2xl border bg-white/[0.03] backdrop-blur-xl overflow-hidden"
      style={{
        borderColor:
          state === "approved"
            ? "rgba(16,185,129,0.35)"
            : state === "rejected"
            ? "rgba(239,68,68,0.25)"
            : state === "error"
            ? "rgba(239,68,68,0.3)"
            : "rgba(167,139,250,0.3)",
        boxShadow:
          state === "approved"
            ? "0 0 32px rgba(16,185,129,0.1)"
            : state === "pending" || state === "approving"
            ? "0 0 32px rgba(124,58,237,0.12)"
            : "none",
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06] cursor-pointer select-none"
        onClick={() => setExpanded((e) => !e)}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{
              background:
                state === "approved"
                  ? "rgba(16,185,129,0.15)"
                  : state === "rejected"
                  ? "rgba(239,68,68,0.1)"
                  : "rgba(124,58,237,0.15)",
            }}
          >
            {state === "approved" ? (
              <CheckCircle size={16} className="text-emerald-400" />
            ) : state === "rejected" ? (
              <XCircle size={16} className="text-red-400" />
            ) : state === "approving" || state === "rejecting" ? (
              <Loader2 size={16} className="text-violet-400 animate-spin" />
            ) : (
              <ShieldCheck size={16} className="text-violet-400" />
            )}
          </div>
          <div>
            <p className="text-sm font-bold text-white">
              {state === "approved"
                ? "Actions Executed Successfully"
                : state === "rejected"
                ? "Actions Rejected"
                : state === "approving"
                ? "Executing Actions..."
                : state === "rejecting"
                ? "Rejecting Actions..."
                : state === "error"
                ? "Action Failed"
                : "Human Approval Required"}
            </p>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              {state === "pending"
                ? `${pendingActions.length} AI-recommended action${pendingActions.length !== 1 ? "s" : ""} awaiting your decision`
                : state === "approved"
                ? `${results.length} action${results.length !== 1 ? "s" : ""} completed · Thread: ${threadId.slice(0, 16)}...`
                : state === "rejected"
                ? "No actions were taken · Analysis preserved"
                : state === "error"
                ? errorMsg
                : "Processing..."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {state === "pending" && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-[10px] font-bold text-violet-300 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
              Awaiting Approval
            </span>
          )}
          {expanded ? (
            <ChevronUp size={16} className="text-zinc-500" />
          ) : (
            <ChevronDown size={16} className="text-zinc-500" />
          )}
        </div>
      </div>

      {/* Body */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className="px-5 py-4 flex flex-col gap-3">
              {/* Action List */}
              {state !== "approved" && (
                <div className="flex flex-col gap-2">
                  {pendingActions.map((action, i) => (
                    <div
                      key={action.action_id}
                      className="flex items-start gap-3 px-4 py-3 rounded-xl bg-white/[0.03] border border-white/[0.06]"
                    >
                      <div className="mt-0.5 shrink-0">
                        {ACTION_ICONS[action.action_type] ||
                          ACTION_ICONS.default}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-white">
                            {action.description ||
                              action.action_type
                                .replace(/_/g, " ")
                                .replace(/\b\w/g, (c) => c.toUpperCase())}
                          </span>
                          {action.priority && (
                            <span
                              className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                                PRIORITY_BADGE[action.priority] ||
                                PRIORITY_BADGE.low
                              }`}
                            >
                              {action.priority}
                            </span>
                          )}
                        </div>
                        {action.rationale && (
                          <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
                            {action.rationale}
                          </p>
                        )}
                        {action.amount !== undefined && (
                          <p className="text-[11px] text-violet-400 mt-0.5 font-medium">
                            Amount: ₹{action.amount.toLocaleString("en-IN")}
                          </p>
                        )}
                        <p className="text-[9px] text-zinc-600 mt-1 font-mono">
                          ID: {action.action_id.slice(0, 20)}...
                        </p>
                      </div>
                      <span className="shrink-0 text-[10px] font-bold text-zinc-600 mt-0.5">
                        #{i + 1}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Execution Results (after approval) */}
              {state === "approved" && results.length > 0 && (
                <div className="flex flex-col gap-2">
                  {results.map((result) => (
                    <div
                      key={result.action_id}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20"
                    >
                      <CheckCircle size={15} className="text-emerald-400 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-emerald-300">
                          {result.message ||
                            `Action ${result.action_id.slice(0, 12)}... executed`}
                        </p>
                        <p className="text-[10px] text-zinc-500 mt-0.5">
                          Status: {result.status} ·{" "}
                          {result.executed_at
                            ? new Date(result.executed_at).toLocaleTimeString()
                            : "Just now"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Rejected state */}
              {state === "rejected" && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-red-500/5 border border-red-500/15">
                  <XCircle size={15} className="text-red-400 shrink-0" />
                  <p className="text-xs text-red-300">
                    All actions were rejected. Your financial analysis has been
                    preserved. Run a new analysis to get updated recommendations.
                  </p>
                </div>
              )}

              {/* Error state */}
              {state === "error" && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-red-500/5 border border-red-500/15">
                  <AlertTriangle size={15} className="text-red-400 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-red-300">
                      Operation failed
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {errorMsg}
                    </p>
                    <button
                      onClick={() => setState("pending")}
                      className="text-[11px] text-violet-400 hover:text-violet-300 mt-1 underline"
                    >
                      Try again
                    </button>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              {(state === "pending" || state === "error") && (
                <div className="flex items-center gap-3 pt-1">
                  <button
                    onClick={handleApprove}
                    disabled={isLoading(state)}
                    className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white text-sm font-bold shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <CheckCircle size={16} />
                    Approve All &amp; Execute
                  </button>
                  <button
                    onClick={handleReject}
                    disabled={isLoading(state)}
                    className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-white/[0.04] hover:bg-red-500/10 border border-white/[0.1] hover:border-red-500/30 text-zinc-300 hover:text-red-300 text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <XCircle size={16} />
                    Reject
                  </button>
                </div>
              )}

              {/* Thread info */}
              {state === "pending" && (
                <p className="text-[10px] text-zinc-600 text-center">
                  LangGraph Thread:{" "}
                  <span className="font-mono text-zinc-500">{threadId}</span>
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
