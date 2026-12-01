"use client";

import { PredictionCard } from "./PredictionCard";
import { AICoachCard } from "./AICoachCard";
import { LoanReadinessCard } from "./LoanReadinessCard";
import { EMIReminderCard } from "./EMIReminderCard";
import { FinancialMetricsCard } from "./FinancialMetricsCard";
import { WeeklyGoalsCard } from "./WeeklyGoalsCard";
import { DashboardCard } from "./DashboardCard";
import { AgentApprovalCard } from "./AgentApprovalCard";
import type { PendingAction, ExecutionResult } from "./AgentApprovalCard";
import type { AgentAnalysisResult } from "./CreditDashboard";
import {
  TrendingUp,
  Sparkles,
  FileText,
  AlertTriangle,
  CheckCircle,
  Zap,
  RotateCcw,
  ShieldCheck,
  Loader2,
  WifiOff,
  MessageCircle,
  ArrowRight,
} from "lucide-react";
import type { DashboardData } from "@/services/dashboard/dashboard";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { getPersonalizedGreeting } from "@/lib/user/userName";

type AgentStatus =
  | "idle"
  | "analyzing"
  | "awaiting_approval"
  | "executing"
  | "complete"
  | "offline";

interface DashboardGridProps {
  dashboard: DashboardData;
  agentStatus: AgentStatus;
  agentResult: AgentAnalysisResult | null;
  agentError: string | null;
  executionResults: ExecutionResult[];
  onApproved: (results: ExecutionResult[]) => void;
  onRejected: () => void;
  onRetryAgent: () => void;
  onOpenChat?: () => void;
  onOpenSchedule?: () => void;
}

function sanitizeErrorMessage(msg: string): string {
  return msg
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, "Bearer [REDACTED]")
    .replace(/eyJ[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+/g, "[TOKEN_REDACTED]")
    .replace(/(?:api[_-]?key|secret|password|access_token|refresh_token)\s*[:=]\s*[^\s,]+/gi, "$1: [REDACTED]");
}

export function DashboardGrid({
  dashboard,
  agentStatus,
  agentResult,
  agentError,
  executionResults,
  onApproved,
  onRejected,
  onRetryAgent,
  onOpenChat,
  onOpenSchedule,
}: DashboardGridProps) {
  const router = useRouter();

  const personalizedGreeting = getPersonalizedGreeting(dashboard.name);
  // Single source of truth for metrics (LangGraph agent takes priority over local fallback)
  const effectiveCibil = agentResult?.estimated_cibil_score ?? dashboard.cibilScore;
  const potentialCibil = Math.min(900, effectiveCibil + 45);
  const effectiveUtilization = agentResult?.utilization ?? dashboard.utilization;
  const effectiveDebtRatio =
    agentResult?.metrics?.dti?.is_available &&
    agentResult.metrics.dti.dti_pct !== undefined &&
    agentResult.metrics.dti.dti_pct !== null
      ? Math.round(agentResult.metrics.dti.dti_pct)
      : agentResult?.metrics?.debt_ratio_pct !== undefined
        ? Math.round(agentResult.metrics.debt_ratio_pct)
        : dashboard.metrics.debtRatio;
  const effectivePaymentHistory =
    agentResult?.metrics?.payment_score !== undefined
      ? Math.round(agentResult.metrics.payment_score)
      : dashboard.metrics.paymentHistory;
  const effectiveCreditAge =
    agentResult?.metrics?.credit_age_years !== undefined
      ? agentResult.metrics.credit_age_years
      : dashboard.metrics.creditAge;

  const getScoreStatus = (score: number) => {
    if (score >= 780) return { label: "Excellent", color: "#065F46", bg: "#D1FAE5", border: "#A7F3D0" };
    if (score >= 700) return { label: "Good Standing", color: "#1E40AF", bg: "#DBEAFE", border: "#BFDBFE" };
    if (score >= 620) return { label: "Fair / Average", color: "#92400E", bg: "#FEF3C7", border: "#FDE68A" };
    return { label: "Needs Attention", color: "#991B1B", bg: "#FEE2E2", border: "#FECACA" };
  };

  const scoreStatus = getScoreStatus(effectiveCibil);

  // Recommendations: agent result takes priority, else dashboard default
  const recommendations =
    agentResult?.recommendations?.length
      ? agentResult.recommendations
      : dashboard.recommendations;

  // Pending actions from agent (for Action Centre)
  const pendingActions: PendingAction[] =
    agentResult?.pending_actions?.length
      ? agentResult.pending_actions
      : [];
  const threadId = agentResult?.thread_id || "";

  // Compute primary recommendation details
  const primaryConcern =
    effectiveUtilization > 30
      ? `Credit card utilization is at ${effectiveUtilization}%, which is above the 30% threshold and actively suppressing your score.`
      : dashboard.metrics.debtRatio > 35
        ? `Debt-to-income ratio is at ${dashboard.metrics.debtRatio}%, leaving less margin for new loan approvals.`
        : "Revolving credit balances require proactive scheduling to preserve your high standing.";

  const primaryNextAction =
    recommendations[0] ||
    (effectiveUtilization > 30
      ? "Pay down high-balance credit cards to bring overall utilization below 30% before the next billing cycle."
      : "Automate EMI payments 48 hours prior to due dates to secure a flawless repayment track record.");

  const primaryRationale =
    effectiveUtilization > 30
      ? "Credit utilization accounts for 30% of your CIBIL score. Lowering it provides the fastest point gains within 30–60 days."
      : "Consistent on-time settlements account for 35% of bureau evaluations and protect pre-approved loan terms.";

  const handleAskCoachAboutRecommendation = () => {
    if (onOpenChat) {
      onOpenChat();
    } else {
      const coachBtn = document.getElementById("ask-ai-coach-btn");
      if (coachBtn) {
        coachBtn.click();
      }
    }
  };

  // Consumer-friendly agent status banner
  const agentBanner = (() => {
    if (agentStatus === "analyzing")
      return {
        icon: <Loader2 size={15} className="text-[#76558F] animate-spin" />,
        text: "AI Financial Strategist is analyzing your credit profile and loan eligibility...",
        color: "border-[#E2D7C9] bg-[#EAE1F1]/50",
        textColor: "text-[#302438]",
      };
    if (agentStatus === "awaiting_approval")
      return {
        icon: <ShieldCheck size={15} className="text-amber-700" />,
        text: `Analysis complete · ${agentResult?.pending_approval_count ?? pendingActions.length} action${(agentResult?.pending_approval_count ?? 0) !== 1 ? "s" : ""} pending your review in the Action Centre below`,
        color: "border-amber-200 bg-amber-50/70",
        textColor: "text-amber-900",
      };
    if (agentStatus === "complete" && executionResults.length > 0)
      return {
        icon: <CheckCircle size={15} className="text-emerald-700" />,
        text: `${executionResults.length} approved action${executionResults.length !== 1 ? "s" : ""} executed successfully · Dashboard updated`,
        color: "border-emerald-200 bg-emerald-50/70",
        textColor: "text-emerald-900",
      };
    if (agentStatus === "complete" && agentResult)
      return {
        icon: <CheckCircle size={15} className="text-emerald-700" />,
        text: "AI analysis complete · Personalized financial recommendations loaded",
        color: "border-emerald-200 bg-emerald-50/70",
        textColor: "text-emerald-900",
      };
    if (agentStatus === "offline")
      return {
        icon: <WifiOff size={15} className="text-amber-700" />,
        text: agentError
          ? `Agent Offline: ${sanitizeErrorMessage(agentError)}`
          : "Python agent microservice is currently unavailable. Click Retry Analysis to reconnect.",
        color: "border-amber-200 bg-amber-50/70",
        textColor: "text-amber-900",
      };
    return null;
  })();

  return (
    <section className="relative w-full max-w-[1400px] mx-auto px-4 sm:px-8 py-8 pb-20">
      <div className="flex flex-col gap-8 w-full">

        {/* ─── AGENT STATUS BANNER ─── */}
        <AnimatePresence>
          {agentBanner && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className={`flex items-center gap-3 px-4 py-3 rounded-2xl border ${agentBanner.color} shadow-xs`}
            >
              {agentBanner.icon}
              <span className={`text-xs font-semibold ${agentBanner.textColor}`}>
                {agentBanner.text}
              </span>
              {agentStatus === "offline" ? (
                <button
                  type="button"
                  onClick={onRetryAgent}
                  className="ml-auto text-xs text-[#76558F] hover:underline font-bold cursor-pointer shrink-0"
                >
                  Retry Analysis
                </button>
              ) : agentStatus !== "analyzing" ? (
                <button
                  type="button"
                  onClick={onRetryAgent}
                  className="ml-auto text-xs text-[#76558F] hover:underline font-semibold cursor-pointer shrink-0"
                >
                  Refresh Analysis
                </button>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ─── ACTION CENTRE (rendered exactly once, only when pending actions exist) ─── */}
        <AnimatePresence>
          {agentStatus === "awaiting_approval" &&
            pendingActions.length > 0 &&
            threadId && (
              <motion.div
                id="agent-action-centre"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="w-full"
              >
                <div className="flex items-center gap-2 mb-3">
                  <ShieldCheck size={18} className="text-[#76558F]" />
                  <h2 className="text-sm font-bold text-[#302438] uppercase tracking-wider">
                    Action Centre — Review Required
                  </h2>
                </div>
                <AgentApprovalCard
                  threadId={threadId}
                  pendingActions={pendingActions}
                  onApproved={onApproved}
                  onRejected={onRejected}
                  onOpenSchedule={onOpenSchedule}
                />
              </motion.div>
            )}
        </AnimatePresence>

        {/* ─── SECTION 1 & 2: FINANCIAL POSITION & PRIMARY AI RECOMMENDATION ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: Financial Health Overview (7 cols) */}
          <div className="lg:col-span-7">
            <DashboardCard className="p-6 sm:p-8 h-full flex flex-col justify-between" delay={0}>
              <div>
                {/* Greeting & Actions Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2D7C9] pb-5">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#76558F]">
                      {personalizedGreeting.timeGreeting} · Live Financial Position
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-black text-[#302438] tracking-tight mt-1 font-heading">
                      {personalizedGreeting.headline}
                    </h1>
                    <p className="text-xs sm:text-sm text-[#776F77] mt-0.5">
                      Live credit health overview and borrowing trajectory
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF6EF] hover:bg-[#EAE0D3] border border-[#E2D7C9] text-xs font-semibold text-[#302438] transition-all cursor-pointer shadow-xs"
                    >
                      <FileText size={14} className="text-[#776F77]" />
                      <span>Print Report</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => router.push("/onboarding")}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#76558F] hover:bg-[#64467C] text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
                    >
                      <RotateCcw size={14} />
                      <span>Recalculate</span>
                    </button>
                  </div>
                </div>

                {/* Prominent Estimated CIBIL Score Display */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 my-6 items-center">
                  <div className="sm:col-span-2 p-5 rounded-2xl bg-[#EAE0D3]/40 border border-[#E2D7C9] flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#776F77]">
                        Estimated CIBIL Score
                      </span>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="text-4xl sm:text-5xl font-black text-[#302438] tracking-tight font-heading">
                          {effectiveCibil}
                        </span>
                        <span className="text-xs text-[#776F77] font-semibold">/ 900</span>
                      </div>

                      <div className="flex items-center gap-2 mt-3">
                        <span
                          className="text-xs font-bold px-2.5 py-0.5 rounded-full border"
                          style={{
                            color: scoreStatus.color,
                            backgroundColor: scoreStatus.bg,
                            borderColor: scoreStatus.border,
                          }}
                        >
                          {scoreStatus.label}
                        </span>
                        <span className="text-xs text-[#776F77]">
                          {dashboard.trend >= 0 ? `+${dashboard.trend}` : dashboard.trend} pts this month
                        </span>
                      </div>
                    </div>

                    <div className="hidden sm:flex flex-col items-end text-right">
                      <span className="text-[11px] font-semibold text-[#776F77] uppercase tracking-wider">
                        90-Day Potential
                      </span>
                      <span className="text-2xl font-black text-[#76558F] mt-1 font-heading">
                        {potentialCibil}
                      </span>
                      <span className="text-[11px] font-bold text-emerald-700 mt-1 flex items-center gap-1">
                        <TrendingUp size={12} />
                        +{potentialCibil - effectiveCibil} Pts Gain
                      </span>
                    </div>
                  </div>

                  {/* Health Index Card */}
                  <div className="p-5 rounded-2xl bg-[#EAE1F1]/50 border border-[#E2D7C9] flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#776F77]">
                        Health Index
                      </span>
                      <div className="text-3xl font-black text-[#302438] mt-1 font-heading">
                        {agentResult?.health_score ?? dashboard.healthScore}
                        <span className="text-xs text-[#776F77] font-bold ml-1">/100</span>
                      </div>
                    </div>
                    <p className="text-xs text-[#776F77] mt-2 leading-relaxed">
                      {(agentResult?.health_score ?? dashboard.healthScore) >= 75
                        ? "Healthy credit standing with low default risk."
                        : "Moderate risk with strong potential for quick improvement."}
                    </p>
                  </div>
                </div>
              </div>

              {/* Three Key Metrics Pills */}
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#776F77] block mb-2">
                  Three Key Financial Drivers
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 border-t border-[#E2D7C9]">
                  {/* Driver 1: Utilization */}
                  <div className="p-3.5 rounded-xl bg-[#EAE0D3]/40 border border-[#E2D7C9]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#776F77] block">
                      Card Utilization
                    </span>
                    <span className={`text-lg font-bold block mt-0.5 ${effectiveUtilization > 30 ? "text-amber-800" : "text-emerald-800"}`}>
                      {effectiveUtilization}%
                    </span>
                    <span className="text-[10px] text-[#776F77] block">
                      {effectiveUtilization > 30 ? "Target <30% for top score" : "Optimal threshold maintained"}
                    </span>
                  </div>

                  {/* Driver 2: Debt-to-Income */}
                  <div className="p-3.5 rounded-xl bg-[#EAE0D3]/40 border border-[#E2D7C9]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#776F77] block">
                      Debt-to-Income
                    </span>
                    <span className="text-lg font-bold text-[#302438] block mt-0.5">
                      {effectiveDebtRatio}%
                    </span>
                    <span className="text-[10px] text-[#776F77] block">
                      {effectiveDebtRatio > 35 ? "High leverage risk" : "Healthy debt coverage (<35%)"}
                    </span>
                  </div>

                  {/* Driver 3: Payment Track Record */}
                  <div className="p-3.5 rounded-xl bg-[#EAE0D3]/40 border border-[#E2D7C9]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#776F77] block">
                      Payment Track Record
                    </span>
                    <span className="text-lg font-bold text-[#302438] block mt-0.5">
                      {effectivePaymentHistory}%
                    </span>
                    <span className="text-[10px] text-[#776F77] block">
                      {effectivePaymentHistory === 100 ? "Flawless on-time history" : "Needs disciplined settlement"}
                    </span>
                  </div>
                </div>
              </div>
            </DashboardCard>
          </div>

          {/* Right Column: Primary AI Recommendation (5 cols) */}
          <div className="lg:col-span-5">
            <DashboardCard className="p-6 sm:p-8 h-full flex flex-col justify-between" delay={0.05}>
              <div>
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[#E2D7C9] pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#EAE1F1] border border-[#E2D7C9] flex items-center justify-center text-[#76558F]">
                      <Zap size={16} />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#302438]">
                        Primary AI Recommendation
                      </h3>
                      <p className="text-xs text-[#776F77]">
                        Single highest-impact action for your profile
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#76558F] px-2.5 py-1 rounded-full bg-[#EAE1F1] border border-[#E2D7C9]">
                    Priority 1
                  </span>
                </div>

                {/* Structured 3-part clarity: Concern -> Action -> Rationale */}
                <div className="space-y-3.5 mt-4">
                  {/* 1. Biggest Concern */}
                  <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 flex items-start gap-3">
                    <AlertTriangle size={16} className="text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider block">
                        Biggest Financial Concern
                      </span>
                      <p className="text-xs text-amber-950 mt-0.5 leading-relaxed font-medium">
                        {primaryConcern}
                      </p>
                    </div>
                  </div>

                  {/* 2. What to do next */}
                  <div className="p-3.5 rounded-xl border border-[#E2D7C9] bg-[#EAE0D3]/40 flex items-start gap-3">
                    <div className="w-6 h-6 rounded-lg bg-[#76558F] text-white flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold">
                      →
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-[#302438] uppercase tracking-wider block">
                        What to do next
                      </span>
                      <p className="text-xs text-[#302438] mt-0.5 leading-relaxed font-medium">
                        {primaryNextAction}
                      </p>
                    </div>
                  </div>

                  {/* 3. Why you should do it */}
                  <div className="p-3.5 rounded-xl border border-[#E2D7C9] bg-[#EAE1F1]/30 flex items-start gap-3">
                    <Sparkles size={16} className="text-[#76558F] shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[11px] font-bold text-[#76558F] uppercase tracking-wider block">
                        Why this matters
                      </span>
                      <p className="text-xs text-[#776F77] mt-0.5 leading-relaxed">
                        {primaryRationale}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Button: Directly opens Ask Rollie */}
              <div className="mt-5 pt-4 border-t border-[#E2D7C9]">
                <button
                  type="button"
                  onClick={handleAskCoachAboutRecommendation}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#76558F] hover:bg-[#64467C] text-white font-semibold text-xs transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageCircle size={15} />
                  <span>Ask Rollie about this recommendation</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </DashboardCard>
          </div>
        </div>

        {/* ─── SECTION 3: UPCOMING OBLIGATIONS ─── */}
        <div className="w-full">
          <EMIReminderCard
            emiTimeline={dashboard.emiTimeline}
            delay={0.1}
            onOpenSchedule={onOpenSchedule}
          />
        </div>

        {/* ─── SECTION 4: AI FINANCIAL STRATEGIST & COACH (mounted once, preserves chat state) ─── */}
        <div className="w-full">
          <AICoachCard
            dashboard={dashboard}
            agentResult={agentResult}
            agentStatus={agentStatus}
            agentError={agentError}
            onRetryAgent={onRetryAgent}
            delay={0.15}
            onOpenChat={onOpenChat}
          />
        </div>

        {/* ─── SECTION 5: SECONDARY FINANCIAL DETAILS (Permanently Visible) ─── */}
        <div className="w-full border-t border-[#E2D7C9] pt-8 mt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#76558F]">
                In-Depth Analysis
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-[#302438] tracking-tight mt-0.5 font-heading">
                Secondary Financial Details
              </h2>
              <p className="text-xs text-[#776F77] mt-0.5">
                In-depth credit factors, bank loan eligibility breakdown, score trajectory, and weekly habit checklists
              </p>
            </div>
          </div>

          <div className="space-y-6">
            {/* 5 Core Factors */}
            <FinancialMetricsCard
              utilization={effectiveUtilization}
              debtRatio={effectiveDebtRatio}
              enquiries={dashboard.metrics.enquiries}
              paymentHistory={effectivePaymentHistory}
              creditAge={effectiveCreditAge}
              delay={0}
            />

            {/* Score Projection & Loan Eligibility Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              <PredictionCard
                currentScore={effectiveCibil}
                potentialScore={potentialCibil}
                delay={0.05}
              />
              <LoanReadinessCard
                loanReadiness={agentResult?.loan_readiness ?? dashboard.loanReadiness}
                monthlyIncome={dashboard.monthlyIncome}
                activeLoans={dashboard.activeLoans}
                healthScore={agentResult?.health_score ?? dashboard.healthScore}
                utilization={effectiveUtilization}
                delay={0.1}
              />
            </div>

            {/* Weekly Habit Checklist */}
            <div className="w-full">
              <WeeklyGoalsCard
                goals={
                  agentResult?.weekly_plan?.length
                    ? agentResult.weekly_plan
                    : dashboard.weeklyGoals
                }
                healthScore={agentResult?.health_score ?? dashboard.healthScore}
                delay={0.15}
              />
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
