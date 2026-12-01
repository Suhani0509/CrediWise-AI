"use client";

import { useEffect, useState, useCallback, useRef } from "react";

import { DashboardHeader } from "./DashboardHeader";
import { DashboardGrid } from "./DashboardGrid";
import { AICoachDrawer } from "./AICoachDrawer";
import { RepaymentPlannerModal } from "./RepaymentPlannerModal";
import { AskRollieBubble } from "@/components/chat/AskRollieBubble";

import { useRouter } from "next/navigation";
import { getProfile } from "@/services/profile/profile";
import {
  getDashboardData,
  type DashboardData,
} from "@/services/dashboard/dashboard";
import type { PendingAction, ExecutionResult } from "./AgentApprovalCard";

// Shape of the agent response from /api/agent/analyze
export interface AgentAnalysisResult {
  success: boolean;
  thread_id: string;
  user_id: string;
  task_type: string;
  estimated_cibil_score: number;
  health_score: number;
  loan_readiness: number;
  utilization: number;
  metrics?: {
    debt_ratio_pct?: number;
    credit_age_years?: number;
    payment_score?: number;
    dti?: { dti_pct?: number | null; is_available?: boolean };
  } | null;
  recommendations: string[];
  weekly_plan: string[];
  priorities: string[];
  precautions: string[];
  risks_detected?: string[];
  recommendations_source?: string;
  ai_summary: string;
  financial_plan?: string;
  pending_approval_count: number;
  pending_actions?: PendingAction[];
  saved_to_db: boolean;
  data_freshness: string;
  missing_fields: string[];
  service_offline?: boolean;
  is_stale?: boolean;
  offline_reason?: string;
  error?: string;
}

type AgentStatus =
  | "idle"
  | "analyzing"
  | "awaiting_approval"
  | "executing"
  | "complete"
  | "offline";

export function CreditDashboard() {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  // UI state for slide-in drawer and schedule modal
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);

  // Agent state
  const [agentStatus, setAgentStatus] = useState<AgentStatus>("idle");
  const [agentResult, setAgentResult] = useState<AgentAnalysisResult | null>(null);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [executionResults, setExecutionResults] = useState<ExecutionResult[]>([]);

  // Run agent analysis
  const runAgentAnalysis = useCallback(async () => {
    setAgentStatus("analyzing");
    setAgentError(null);
    try {
      const res = await fetch("/api/agent/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
        throw new Error(err.error || `Agent returned ${res.status}`);
      }

      const data: AgentAnalysisResult = await res.json();

      if (!data.success && data.error) {
        throw new Error(data.error);
      }

      // If there are pending approvals but pending_actions is missing, fetch from plan endpoint
      if (
        data.pending_approval_count > 0 &&
        (!data.pending_actions || data.pending_actions.length === 0) &&
        data.thread_id
      ) {
        try {
          const planRes = await fetch(`/api/agent/plan/${data.thread_id}`);
          if (planRes.ok) {
            const planData = await planRes.json();
            if (planData.pending_actions && planData.pending_actions.length > 0) {
              data.pending_actions = planData.pending_actions;
            }
          }
        } catch (planErr) {
          console.warn("[CreditDashboard] Could not fetch plan details:", planErr);
        }
      }

      setAgentResult(data);

      if (
        data.pending_approval_count > 0 &&
        data.pending_actions &&
        data.pending_actions.length > 0
      ) {
        setAgentStatus("awaiting_approval");
      } else {
        setAgentStatus("complete");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Agent unavailable";
      console.warn("[CreditDashboard] Agent offline or failed:", message);
      setAgentError(message);
      setAgentStatus("offline");
    }
  }, []);

  // Callbacks for AgentApprovalCard
  const handleApproved = useCallback((results: ExecutionResult[]) => {
    setExecutionResults(results);
    setAgentStatus("complete");
  }, []);

  const handleRejected = useCallback(() => {
    setAgentStatus("complete");
  }, []);

  // Initialize or reload agent state (retrieves existing session unless forceReanalyze is true)
  const initAgentState = useCallback(async (forceReanalyze: boolean = false) => {
    setAgentError(null);

    if (!forceReanalyze) {
      try {
        setAgentStatus("analyzing");
        const res = await fetch("/api/agent/latest");
        if (res.ok) {
          const data: AgentAnalysisResult & { found?: boolean } = await res.json();
          if (data && data.found && data.thread_id) {
            // If underlying loans/cards/profile changed since last analysis and service is online, re-run
            if (data.is_stale && !data.service_offline) {
              runAgentAnalysis();
              return;
            }

            setAgentResult(data);

            // Preserve previously saved analysis during outages, but clearly surface offline error + retry
            if (data.service_offline) {
              setAgentError(
                "Python agent microservice unavailable — showing previously saved analysis."
              );
              setAgentStatus("offline");
              return;
            }

            const hasPending =
              data.pending_approval_count > 0 &&
              data.pending_actions &&
              data.pending_actions.some((a: PendingAction) => a.status === "pending");

            if (hasPending) {
              setAgentStatus("awaiting_approval");
            } else {
              setAgentStatus("complete");
            }
            return;
          }
        } else if (res.status === 503) {
          const err = await res.json().catch(() => ({}));
          setAgentError(err.error || "Python agent microservice unavailable");
          setAgentStatus("offline");
          return;
        }
      } catch (err: unknown) {
        console.warn("[CreditDashboard] Could not retrieve existing session:", err);
      }
    }

    // Fall back to running a new analysis if no existing session or if re-analysis requested
    runAgentAnalysis();
  }, [runAgentAnalysis]);

  const refreshDashboardData = useCallback(async () => {
    try {
      const data = await getDashboardData();
      setDashboard(data);
      // Trigger fresh LangGraph analysis whenever loans/financial records change
      initAgentState(true);
    } catch (err) {
      console.warn("[CreditDashboard] Failed to refresh dashboard data:", err);
    }
  }, [initAgentState]);

  // Guard against React Strict Mode double-invoking mount effect
  const hasInitialized = useRef(false);

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    async function loadDashboard() {
      // 1. Check if user has provided required financial data
      const profile = await getProfile();
      if (!profile || !profile.onboarding_completed) {
        router.push("/onboarding");
        return;
      }

      // 2. Load local dashboard data (fast, always works)
      const data = await getDashboardData();
      setDashboard(data);
      setLoading(false);

      // 3. Check if onboarding explicitly requested a fresh agent run
      let force = false;
      if (typeof window !== "undefined") {
        force = window.sessionStorage.getItem("crediwise_force_reanalyze") === "1";
        if (force) {
          window.sessionStorage.removeItem("crediwise_force_reanalyze");
        }
      }

      initAgentState(force);
    }

    loadDashboard();
  }, [router, initAgentState]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F3EDE3] flex flex-col items-center justify-center text-[#302438] gap-4">
        <div className="w-10 h-10 border-2 border-[#E2D7C9] border-t-[#76558F] rounded-full animate-spin" />
        <p className="text-sm text-[#776F77] font-medium tracking-wide animate-pulse">
          Loading your financial overview...
        </p>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="min-h-screen bg-[#F3EDE3] flex flex-col items-center justify-center px-4 text-center">
        <div className="max-w-md w-full p-8 rounded-3xl border border-[#E2D7C9] bg-[#FAF6EF] shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-[#EAE1F1] border border-[#E2D7C9] flex items-center justify-center mx-auto mb-4 text-[#76558F]">
            <span className="text-xl">⚠️</span>
          </div>
          <h2 className="text-xl font-bold text-[#302438] mb-2 font-heading">Session Required</h2>
          <p className="text-sm text-[#776F77] mb-6">
            Please sign in to access your real-time financial intelligence dashboard.
          </p>
          <a
            href="/login"
            className="inline-flex items-center justify-center w-full py-3 px-6 rounded-xl bg-[#76558F] hover:bg-[#634579] text-white font-semibold text-sm shadow-xs transition-all"
          >
            Sign In to CrediWise
          </a>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#F3EDE3] relative overflow-x-hidden text-[#302438] font-sans antialiased">
      <div className="relative z-10 flex flex-col min-h-screen justify-between">
        <div>
          <DashboardHeader
            name={dashboard.name}
            healthScore={dashboard.healthScore}
            loanReadiness={dashboard.loanReadiness}
            trend={dashboard.trend}
          />

          <DashboardGrid
            dashboard={dashboard}
            agentStatus={agentStatus}
            agentResult={agentResult}
            agentError={agentError}
            executionResults={executionResults}
            onApproved={handleApproved}
            onRejected={handleRejected}
            onRetryAgent={() => initAgentState(true)}
            onOpenChat={() => setIsChatOpen(true)}
            onOpenSchedule={() => setIsScheduleOpen(true)}
          />
        </div>

        {/* ─── SLIDE-IN ASK ROLLIE DRAWER (Desktop right slide-in, Mobile full screen) ─── */}
        <AICoachDrawer
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          dashboard={dashboard}
          agentResult={agentResult}
        />

        {/* ─── FLOATING ASK ROLLIE BUBBLE (Bottom-Right Corner) ─── */}
        <AskRollieBubble
          onClick={() => setIsChatOpen(true)}
          isOpen={isChatOpen}
          dashboard={dashboard}
        />

        {/* ─── REPAYMENT PLANNER MODAL ─── */}
        <RepaymentPlannerModal
          isOpen={isScheduleOpen}
          onClose={() => setIsScheduleOpen(false)}
          onLoansUpdated={refreshDashboardData}
          fallbackActiveLoans={dashboard.activeLoans}
        />

        <footer className="relative z-10 border-t border-[#E2D7C9] px-8 py-8 mt-12 bg-[#FAF6EF]">
          <div className="w-full max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="text-sm font-bold tracking-wider text-[#302438] uppercase">
              CrediWise <span className="text-[#76558F]">AI</span>
            </span>

            <p className="text-xs text-[#776F77] font-medium">
              AI Financial Operating System · © 2026 CrediWise AI
            </p>

            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAE1F1] border border-[#E2D7C9]">
              <div className="w-1.5 h-1.5 rounded-full bg-[#76558F] animate-pulse" />
              <span className="text-[10px] text-[#76558F] font-bold uppercase tracking-wider">
                All systems operational
              </span>
            </div>
          </div>
        </footer>
      </div>
    </main>
  );
}
