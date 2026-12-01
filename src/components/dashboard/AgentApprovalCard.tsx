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
  Calendar,
  Info,
  ArrowRight,
} from "lucide-react";

export interface ActionPayload {
  what_it_does?: string;
  why_recommended?: string;
  user_data_used?: string;
  required_information?: string;
  expected_outcome?: string;
  is_blocked?: boolean;
  missing_requirement?: string;
  target_lender?: string;
  monthly_emi?: number;
  due_date?: string | null;
  reminder_days_before?: number;
  [key: string]: unknown;
}

export interface PendingAction {
  action_id: string;
  action_type: string;
  description: string;
  status?: string;
  priority?: string;
  amount?: number;
  rationale?: string;
  title?: string;
  classification?: "application_action" | "financial_recommendation" | string;
  payload?: ActionPayload;
}

export interface ExecutionResult {
  action_id: string;
  status: string;
  message?: string;
  action_type?: string;
  executed_at?: string;
  classification?: string;
}

interface AgentApprovalCardProps {
  threadId: string;
  pendingActions: PendingAction[];
  onApproved: (results: ExecutionResult[]) => void;
  onRejected: () => void;
  onOpenSchedule?: () => void;
}

type CardState = "pending" | "approving" | "rejecting" | "approved" | "rejected" | "error";

function isLoading(s: CardState) {
  return s === "approving" || s === "rejecting";
}

const ACTION_ICONS: Record<string, React.ReactNode> = {
  schedule_reminder: <Clock size={16} className="text-[#76558F]" />,
  financial_recommendation: <Zap size={16} className="text-amber-600" />,
  reduce_utilization: <Zap size={16} className="text-amber-600" />,
  credit_limit_increase: <ShieldCheck size={16} className="text-[#76558F]" />,
  generate_report: <ShieldCheck size={16} className="text-emerald-600" />,
  default: <CheckCircle size={16} className="text-[#76558F]" />,
};

const PRIORITY_BADGE: Record<string, string> = {
  high: "bg-red-100 text-red-800 border-red-200",
  medium: "bg-amber-100 text-amber-800 border-amber-200",
  low: "bg-emerald-100 text-emerald-800 border-emerald-200",
};

export function AgentApprovalCard({
  threadId,
  pendingActions,
  onApproved,
  onRejected,
  onOpenSchedule,
}: AgentApprovalCardProps) {
  const [state, setState] = useState<CardState>("pending");
  const [results, setResults] = useState<ExecutionResult[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [expanded, setExpanded] = useState(true);

  const actionIds = pendingActions.map((a) => a.action_id);

  // Check if any action is blocked due to unlinked schedule or missing dates
  const blockedActions = pendingActions.filter(
    (a) =>
      a.payload?.is_blocked === true ||
      (a.action_type === "schedule_reminder" && !a.payload?.due_date)
  );
  const isFullyBlocked = blockedActions.length === pendingActions.length && pendingActions.length > 0;

  async function handleApprove() {
    if (isFullyBlocked) {
      return;
    }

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
      const execResults: ExecutionResult[] = Array.isArray(data.execution_results)
        ? data.execution_results
        : [];

      if (execResults.length === 0) {
        throw new Error("Execution could not be verified by the agent service.");
      }

      setResults(execResults);
      const anyFailed = execResults.some(
        (r) => r.status === "failed" || r.status === "safety_blocked" || r.status === "refused"
      );
      if (anyFailed) {
        const failMsg =
          execResults.find((r) => r.status !== "success")?.message ||
          "Action execution could not be completed.";
        setErrorMsg(failMsg);
        setState("error");
        return;
      }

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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="relative rounded-2xl border bg-[#FAF6EF] shadow-sm overflow-hidden"
      style={{
        borderColor:
          state === "approved"
            ? "rgba(16,185,129,0.3)"
            : state === "rejected"
            ? "rgba(239,68,68,0.2)"
            : state === "error"
            ? "rgba(239,68,68,0.25)"
            : "#E2D7C9",
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-5 py-4 border-b border-[#E2D7C9] cursor-pointer select-none bg-[#EAE0D3]/40"
        onClick={() => setExpanded((e) => !e)}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{
              background:
                state === "approved"
                  ? "rgba(16,185,129,0.15)"
                  : state === "rejected"
                  ? "rgba(239,68,68,0.12)"
                  : "rgba(118,85,143,0.15)",
            }}
          >
            {state === "approved" ? (
              <CheckCircle size={20} className="text-emerald-700" />
            ) : state === "rejected" ? (
              <XCircle size={20} className="text-rose-600" />
            ) : state === "approving" || state === "rejecting" ? (
              <Loader2 size={20} className="text-[#76558F] animate-spin" />
            ) : (
              <ShieldCheck size={20} className="text-[#76558F]" />
            )}
          </div>
          <div>
            <p className="text-sm font-bold text-[#302438]">
              {state === "approved"
                ? "Decisions Recorded & Plan Updated"
                : state === "rejected"
                ? "Recommendations Declined"
                : state === "approving"
                ? "Applying Decisions..."
                : state === "rejecting"
                ? "Recording Rejection..."
                : state === "error"
                ? "Action Could Not Be Completed"
                : "Action Centre — Human Approval Required"}
            </p>
            <p className="text-xs text-[#776F77] mt-0.5">
              {state === "pending"
                ? `${pendingActions.length} AI-recommended action${pendingActions.length !== 1 ? "s" : ""} awaiting your explicit confirmation`
                : state === "approved"
                ? `${results.length} action${results.length !== 1 ? "s" : ""} verified and logged · No funds were transferred`
                : state === "rejected"
                ? "Recommendation declined · Your financial baseline has been preserved with zero modifications applied"
                : state === "error"
                ? (errorMsg || "Unable to record action. Please check that the Python agent service is running and try again.")
                : "Processing your request..."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {state === "pending" && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAE1F1] border border-[#E2D7C9] text-xs font-semibold text-[#76558F]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#76558F] animate-pulse" />
              Awaiting Approval
            </span>
          )}
          {expanded ? (
            <ChevronUp size={16} className="text-[#776F77]" />
          ) : (
            <ChevronDown size={16} className="text-[#776F77]" />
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
            <div className="px-5 py-4 flex flex-col gap-4">
              {/* Product Rules Notice */}
              {state === "pending" && (
                <div className="p-3 rounded-xl bg-[#EAE1F1]/30 border border-[#E2D7C9] flex items-start gap-2.5 text-xs text-[#776F77]">
                  <Info size={15} className="text-[#76558F] shrink-0 mt-0.5" />
                  <p>
                    <strong className="text-[#302438]">Human-in-the-Loop Safety Rule:</strong> CrediWise
                    never moves money, initiates bank transfers, or modifies your accounts. Approved reminders
                    are registered as in-app schedule alerts; financial advice remains entirely within your control.
                  </p>
                </div>
              )}

              {/* Action List (Pending View) */}
              {state !== "approved" && state !== "rejected" && (
                <div className="flex flex-col gap-3">
                  {pendingActions.map((action, i) => {
                    const isReminder = action.action_type === "schedule_reminder";
                    const isBlocked =
                      action.payload?.is_blocked === true || (isReminder && !action.payload?.due_date);
                    const classification =
                      action.classification === "application_action" || isReminder
                        ? "Supported Application Action"
                        : "Financial Recommendation — No Payment Will Be Made";

                    return (
                      <div
                        key={action.action_id}
                        className={`p-4 rounded-xl border transition-all ${
                          isBlocked
                            ? "bg-amber-50/60 border-amber-300"
                            : "bg-[#FFFCF7] border-[#E2D7C9]"
                        }`}
                      >
                        {/* Action Top Row */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-lg bg-[#EAE1F1] border border-[#E2D7C9] flex items-center justify-center shrink-0 mt-0.5">
                              {ACTION_ICONS[action.action_type] || ACTION_ICONS.default}
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="text-sm font-bold text-[#302438]">
                                  {action.title ||
                                    action.description ||
                                    action.action_type.replace(/_/g, " ").toUpperCase()}
                                </h4>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                    classification.includes("Recommendation")
                                      ? "bg-amber-100 text-amber-900 border-amber-200"
                                      : "bg-[#EAE1F1] text-[#76558F] border-[#D5C6E2]"
                                  }`}
                                >
                                  {classification}
                                </span>
                                {action.priority && (
                                  <span
                                    className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                                      PRIORITY_BADGE[action.priority] || PRIORITY_BADGE.low
                                    }`}
                                  >
                                    {action.priority}
                                  </span>
                                )}
                              </div>

                              <p className="text-xs text-[#776F77] mt-1 leading-relaxed">
                                {action.payload?.what_it_does || action.description}
                              </p>
                            </div>
                          </div>

                          <span className="shrink-0 text-xs font-bold text-[#776F77]">
                            #{i + 1}
                          </span>
                        </div>

                        {/* Explanatory Spec Breakdown */}
                        <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-[#E2D7C9]/60 text-xs">
                          <div className="p-2.5 rounded-lg bg-[#FAF6EF] border border-[#E2D7C9]/50">
                            <span className="font-semibold text-[#76558F] block text-[11px] uppercase tracking-wider">
                              Why Recommended
                            </span>
                            <p className="text-[#302438] mt-0.5 leading-snug">
                              {action.payload?.why_recommended || action.rationale || "Supports financial optimization"}
                            </p>
                          </div>

                          <div className="p-2.5 rounded-lg bg-[#FAF6EF] border border-[#E2D7C9]/50">
                            <span className="font-semibold text-[#76558F] block text-[11px] uppercase tracking-wider">
                              Expected Outcome
                            </span>
                            <p className="text-[#302438] mt-0.5 leading-snug">
                              {action.payload?.expected_outcome ||
                                (isReminder
                                  ? "In-app reminder scheduled in Repayment Planner"
                                  : "Advisory baseline acknowledged; user acts independently")}
                            </p>
                          </div>

                          <div className="p-2.5 rounded-lg bg-[#FAF6EF] border border-[#E2D7C9]/50">
                            <span className="font-semibold text-[#776F77] block text-[11px] uppercase tracking-wider">
                              Data Relied Upon
                            </span>
                            <p className="text-[#302438] mt-0.5 leading-snug">
                              {action.payload?.user_data_used || "Self-reported profile data & credit metrics"}
                            </p>
                          </div>

                          <div className="p-2.5 rounded-lg bg-[#FAF6EF] border border-[#E2D7C9]/50">
                            <span className="font-semibold text-[#776F77] block text-[11px] uppercase tracking-wider">
                              Parameters Required
                            </span>
                            <p className="text-[#302438] mt-0.5 leading-snug">
                              {action.payload?.required_information ||
                                (isReminder
                                  ? "Lender name, EMI amount, next due date"
                                  : "User authorization to log advisory plan")}
                            </p>
                          </div>
                        </div>

                        {/* Blocked State Warning */}
                        {isBlocked && (
                          <div className="mt-3 p-3 rounded-lg bg-amber-100/70 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-amber-950">
                            <div className="flex items-start gap-2">
                              <AlertTriangle size={15} className="text-amber-800 shrink-0 mt-0.5" />
                              <div>
                                <strong className="font-bold">Schedule Unlinked:</strong> Due date required before reminder can be scheduled. Please configure in Repayment Planner.
                              </div>
                            </div>
                            {onOpenSchedule && (
                              <button
                                type="button"
                                onClick={onOpenSchedule}
                                className="px-3 py-1.5 rounded-lg bg-amber-200 hover:bg-amber-300 text-amber-950 font-bold border border-amber-400 shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <Calendar size={13} />
                                <span>Configure in Planner</span>
                                <ArrowRight size={12} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Execution Results (after approval or failure) */}
              {(state === "approved" || state === "error") && results.length > 0 && (
                <div className="flex flex-col gap-2.5">
                  {results.map((result) => {
                    const isReminder = result.action_type === "schedule_reminder";
                    const isAdvisory =
                      result.classification === "financial_recommendation" || !isReminder;
                    const isSuccess = result.status === "success";

                    return (
                      <div
                        key={result.action_id}
                        className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                          isSuccess
                            ? "bg-emerald-50/90 border-emerald-300"
                            : "bg-rose-50/90 border-rose-300"
                        }`}
                      >
                        {isSuccess ? (
                          <CheckCircle size={18} className="text-emerald-700 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle size={18} className="text-rose-700 shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-xs font-bold ${
                              isSuccess ? "text-emerald-950" : "text-rose-950"
                            }`}
                          >
                            {result.message ||
                              (isSuccess
                                ? isReminder
                                  ? "EMI reminder created. You'll see it in your Repayment Planner."
                                  : "Recommendation accepted. No payment was made."
                                : "Action failed and was not marked completed.")}
                          </p>
                          <p
                            className={`text-[11px] mt-0.5 ${
                              isSuccess ? "text-emerald-800" : "text-rose-800"
                            }`}
                          >
                            {!isSuccess ? (
                              <span>
                                Status: <strong>Not Completed ({result.status})</strong> · No unverified changes were recorded.
                              </span>
                            ) : isAdvisory ? (
                              <span>
                                Status: <strong>Recommendation Noted</strong> · Financial guidance acknowledged. No bank accounts were debited.
                              </span>
                            ) : (
                              <span>
                                Status: <strong>Verified Completed</strong> · In-app reminder configured in your Repayment Planner schedule.
                              </span>
                            )}
                          </p>
                          {result.executed_at && (
                            <p className="text-[10px] text-emerald-700/80 mt-1">
                              Logged at {new Date(result.executed_at).toLocaleTimeString("en-IN")}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Rejected state */}
              {state === "rejected" && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
                  <XCircle size={18} className="text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-rose-950">
                      Recommendation declined
                    </h4>
                    <p className="text-xs text-rose-800 mt-0.5">
                      Your financial baseline has been preserved with zero modifications applied. You can request a fresh analysis anytime.
                    </p>
                  </div>
                </div>
              )}

              {/* Error state */}
              {state === "error" && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
                  <AlertTriangle size={18} className="text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-rose-900">
                      Unable to record your approval decision
                    </p>
                    <p className="text-xs text-rose-700 mt-0.5">
                      Please check your network connection and try again.
                    </p>
                    <button
                      type="button"
                      onClick={() => setState("pending")}
                      className="text-xs text-[#76558F] font-semibold hover:underline mt-1 cursor-pointer block"
                    >
                      Try again
                    </button>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              {(state === "pending" || state === "error") && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleApprove}
                    disabled={isLoading(state) || isFullyBlocked}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#76558F] hover:bg-[#64467C] text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    title={
                      isFullyBlocked
                        ? "Configure loan due dates in the Repayment Planner before approving reminder schedules"
                        : "Approve decisions and log in your profile"
                    }
                  >
                    <CheckCircle size={15} />
                    <span>Approve &amp; Apply</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReject}
                    disabled={isLoading(state)}
                    className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9] hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 text-[#302438] text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <XCircle size={15} />
                    <span>Decline All</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
