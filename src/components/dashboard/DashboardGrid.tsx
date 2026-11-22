"use client";

import { useState } from "react";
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
  Clock,
  CheckCircle,
  Zap,
  RotateCcw,
  SlidersHorizontal,
  ShieldCheck,
  Calendar,
  Loader2,
  WifiOff,
  Bot,
} from "lucide-react";
import type { DashboardData } from "@/services/dashboard/dashboard";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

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
}: DashboardGridProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"ai" | "loans" | "metrics" | "goals" | "all">("ai");

  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return "Good Morning";
    if (hours < 17) return "Good Afternoon";
    return "Good Evening";
  };

  const greeting = getGreeting();
  // Use the agent score when available; fall back to the locally calculated score.
  // This single variable drives ALL three displayed values so they stay consistent.
  const effectiveCibil = agentResult?.estimated_cibil_score ?? dashboard.cibilScore;
  const potentialCibil = Math.min(900, effectiveCibil + 45);

  const handleOpenRoadmap = () => {
    setActiveTab("ai");
    setTimeout(() => {
      const target = document.getElementById("ai-roadmap-module");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 50);
  };

  const getScoreStatus = (score: number) => {
    if (score >= 780) return { label: "Excellent", color: "#10B981", bg: "rgba(16, 185, 129, 0.12)", border: "rgba(16, 185, 129, 0.25)" };
    if (score >= 700) return { label: "Good Standing", color: "#3B82F6", bg: "rgba(59, 130, 246, 0.12)", border: "rgba(59, 130, 246, 0.25)" };
    if (score >= 620) return { label: "Fair / Average", color: "#F59E0B", bg: "rgba(245, 158, 11, 0.12)", border: "rgba(245, 158, 11, 0.25)" };
    return { label: "Needs Attention", color: "#EF4444", bg: "rgba(239, 68, 68, 0.12)", border: "rgba(239, 68, 68, 0.25)" };
  };

  const scoreStatus = getScoreStatus(effectiveCibil);

  // Use agent recommendations if available, else fallback to local
  const recommendations =
    agentResult?.recommendations?.length
      ? agentResult.recommendations
      : dashboard.recommendations;

  // Pending actions from agent
  const pendingActions: PendingAction[] =
    agentResult?.pending_actions?.length
      ? agentResult.pending_actions
      : [];
  const threadId = agentResult?.thread_id || "";

  const tabs = [
    {
      id: "ai",
      label: "AI Financial Strategist",
      icon: Sparkles,
      count: pendingActions.length > 0 ? `${pendingActions.length} Action Required` : "Key Insights",
    },
    { id: "loans", label: "Forecast & Loan Eligibility", icon: TrendingUp, count: "3 Loans" },
    { id: "metrics", label: "5 Credit Health Factors", icon: SlidersHorizontal, count: "Live Data" },
    { id: "goals", label: "EMIs & Weekly Action Items", icon: Calendar, count: "Active" },
    { id: "all", label: "View All Modules", icon: FileText },
  ] as const;

  // Agent status banner config
  const agentBanner = (() => {
    if (agentStatus === "analyzing")
      return {
        icon: <Loader2 size={14} className="text-violet-400 animate-spin" />,
        text: "AI Agent is analyzing your financial profile...",
        color: "border-violet-500/30 bg-violet-500/5",
        textColor: "text-violet-300",
      };
    if (agentStatus === "awaiting_approval")
      return {
        icon: <ShieldCheck size={14} className="text-amber-400" />,
        text: `Analysis complete · ${agentResult?.pending_approval_count ?? pendingActions.length} action${(agentResult?.pending_approval_count ?? 0) !== 1 ? "s" : ""} pending your approval`,
        color: "border-amber-500/30 bg-amber-500/5",
        textColor: "text-amber-300",
      };
    if (agentStatus === "complete" && executionResults.length > 0)
      return {
        icon: <CheckCircle size={14} className="text-emerald-400" />,
        text: `${executionResults.length} action${executionResults.length !== 1 ? "s" : ""} executed successfully · Dashboard updated`,
        color: "border-emerald-500/30 bg-emerald-500/5",
        textColor: "text-emerald-300",
      };
    if (agentStatus === "complete" && agentResult)
      return {
        icon: <CheckCircle size={14} className="text-emerald-400" />,
        text: "AI analysis complete · Personalized recommendations loaded",
        color: "border-emerald-500/30 bg-emerald-500/5",
        textColor: "text-emerald-300",
      };
    if (agentStatus === "offline")
      return {
        icon: <WifiOff size={14} className="text-zinc-500" />,
        text: agentError
          ? `Agent error: ${sanitizeErrorMessage(agentError)}`
          : "AI Agent offline — showing local analysis. Start the agent service to enable full AI.",
        color: "border-white/10 bg-white/[0.02]",
        textColor: "text-zinc-500",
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
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${agentBanner.color}`}
            >
              {agentBanner.icon}
              <span className={`text-xs font-semibold ${agentBanner.textColor}`}>
                {agentBanner.text}
              </span>
              {agentStatus === "offline" && (
                <button
                  onClick={onRetryAgent}
                  className="ml-auto text-[11px] text-violet-400 hover:text-violet-300 font-semibold underline cursor-pointer"
                >
                  Retry
                </button>
              )}
              {agentStatus === "awaiting_approval" && (
                <button
                  onClick={handleOpenRoadmap}
                  className="ml-auto text-[11px] text-amber-300 hover:text-amber-200 font-bold underline cursor-pointer whitespace-nowrap"
                >
                  Review &amp; Approve →
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ─── AGENT AI SUMMARY (shown when available) ─── */}
        <AnimatePresence>
          {agentResult?.ai_summary && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              className="relative px-5 py-4 rounded-2xl border border-violet-500/25 bg-violet-500/5 backdrop-blur"
            >
              <div className="flex items-center gap-2 mb-2">
                <Bot size={16} className="text-violet-400" />
                <span className="text-xs font-bold text-violet-300 uppercase tracking-wider">
                  AI Agent Summary
                </span>
              </div>
              <p className="text-sm text-zinc-300 leading-relaxed">{agentResult.ai_summary}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ─── AGENT APPROVAL CARD (shown only when pending actions exist) ─── */}
        <AnimatePresence>
          {agentStatus === "awaiting_approval" &&
            pendingActions.length > 0 &&
            threadId && (
              <div id="agent-approval-section">
                <AgentApprovalCard
                  threadId={threadId}
                  pendingActions={pendingActions}
                  onApproved={onApproved}
                  onRejected={onRejected}
                />
              </div>
            )}
        </AnimatePresence>

        {/* ─── SECTION 1: HERO CREDIT OVERVIEW ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">

          {/* Main Score & User Welcome (7 Cols) */}
          <div className="lg:col-span-7">
            <DashboardCard className="p-6 sm:p-8 h-full flex flex-col justify-between relative overflow-hidden" glowColor="purple">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.06] pb-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.2em] text-violet-400">
                    {greeting}
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1">
                    {dashboard.name}
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                    Live financial health overview and credit trajectory report.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] text-xs font-semibold text-zinc-200 transition-all cursor-pointer shadow-sm"
                  >
                    <FileText size={14} className="text-zinc-400" />
                    <span>Print Report</span>
                  </button>
                  <button
                    onClick={() => router.push("/onboarding")}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold shadow-md shadow-violet-500/20 transition-all cursor-pointer"
                  >
                    <RotateCcw size={14} />
                    <span>Recalculate</span>
                  </button>
                </div>
              </div>

              {/* Big Score Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 my-6 items-center">
                {/* Score Dial */}
                <div className="sm:col-span-2 p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Estimated CIBIL Score
                    </span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-4xl sm:text-5xl font-black text-white tracking-tight font-heading">
                        {effectiveCibil}
                      </span>
                      <span className="text-xs text-zinc-500 font-semibold">/ 900</span>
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
                      <span className="text-xs text-zinc-400">
                        {dashboard.trend >= 0 ? `+${dashboard.trend}` : dashboard.trend} pts this month
                      </span>
                    </div>
                  </div>

                  <div className="hidden sm:flex flex-col items-end text-right">
                    <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                      90-Day Potential
                    </span>
                    <span className="text-2xl font-black text-fuchsia-400 mt-1">
                      {potentialCibil}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-400 mt-1 flex items-center gap-1">
                      <TrendingUp size={12} />
                      +{potentialCibil - effectiveCibil} Pts Gain
                    </span>
                  </div>
                </div>

                {/* Health Index Card */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-violet-600/10 to-purple-600/5 border border-violet-500/20 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Health Index
                    </span>
                    <div className="text-3xl font-black text-white mt-1">
                      {agentResult?.health_score ?? dashboard.healthScore}
                      <span className="text-xs text-zinc-400 font-bold ml-1">/100</span>
                    </div>
                  </div>
                  <p className="text-xs text-zinc-400 mt-2">
                    {(agentResult?.health_score ?? dashboard.healthScore) >= 75
                      ? "Healthy credit standing. Low default probability."
                      : "Moderate risk. High potential for quick improvement."}
                  </p>
                </div>
              </div>

              {/* Four Quick Metrics Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-white/[0.04]">
                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                    Card Utilization
                  </span>
                  <span className={`text-base font-bold block mt-0.5 ${(agentResult?.utilization ?? dashboard.utilization) > 30 ? "text-amber-400" : "text-emerald-400"}`}>
                    {agentResult?.utilization ?? dashboard.utilization}%
                  </span>
                  <span className="text-[10px] text-zinc-500 block">
                    {(agentResult?.utilization ?? dashboard.utilization) > 30 ? "Target <30%" : "Optimal"}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                    Payment Track
                  </span>
                  <span className="text-base font-bold text-white block mt-0.5">
                    {dashboard.metrics.paymentHistory}%
                  </span>
                  <span className="text-[10px] text-zinc-500 block">
                    {dashboard.metrics.paymentHistory === 100 ? "Flawless" : "Needs attention"}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                    Debt-to-Income
                  </span>
                  <span className="text-base font-bold text-white block mt-0.5">
                    {dashboard.metrics.debtRatio}%
                  </span>
                  <span className="text-[10px] text-zinc-500 block">
                    {dashboard.metrics.debtRatio > 35 ? "High leverage" : "Healthy ratio"}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                    Active Loans
                  </span>
                  <span className="text-base font-bold text-white block mt-0.5 truncate capitalize">
                    {dashboard.activeLoans === "multiple" ? "Multiple" : dashboard.activeLoans || "None"}
                  </span>
                  <span className="text-[10px] text-zinc-500 block">
                    {dashboard.emiTimeline.length > 0 ? `₹${dashboard.emiTimeline[0].amount.toLocaleString()}/mo` : "No EMIs"}
                  </span>
                </div>
              </div>
            </DashboardCard>
          </div>

          {/* Today's Focus (5 Cols) */}
          <div className="lg:col-span-5">
            <DashboardCard className="p-6 sm:p-8 h-full flex flex-col justify-between" glowColor="pink">
              <div>
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                      <Zap size={16} />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white">
                        Today&apos;s Focus &amp; Alerts
                      </h3>
                      <p className="text-xs text-zinc-400">
                        Critical items needing your immediate attention
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-zinc-400 px-2 py-0.5 rounded bg-white/[0.04]">
                    Live
                  </span>
                </div>

                <div className="space-y-3 mt-4">
                  {/* Alert 1: Utilization */}
                  <div className={`p-3.5 rounded-xl border flex items-start gap-3 ${dashboard.utilization > 30 ? "bg-amber-500/[0.04] border-amber-500/20" : "bg-emerald-500/[0.04] border-emerald-500/20"}`}>
                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${dashboard.utilization > 30 ? "bg-amber-400" : "bg-emerald-400"}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-white">
                        {dashboard.utilization > 30 ? "Credit Card Utilization Elevated" : "Utilization In Optimal Range"}
                      </p>
                      <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                        Currently at <strong className="text-white">{agentResult?.utilization ?? dashboard.utilization}%</strong>.{" "}
                        {dashboard.utilization > 30
                          ? "Reducing this below 30% has the single largest positive impact on your score."
                          : "Maintaining balance under 30% keeps your score in the top tier."}
                      </p>
                    </div>
                  </div>

                  {/* Alert 2: EMI */}
                  <div className="p-3.5 rounded-xl border border-white/[0.06] bg-white/[0.02] flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full mt-1.5 shrink-0 bg-blue-400" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-white">
                        {dashboard.emiTimeline.length > 0 ? "Upcoming Loan Repayment" : "No Pending Loan EMIs"}
                      </p>
                      <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                        {dashboard.emiTimeline.length > 0
                          ? `₹${dashboard.emiTimeline[0].amount.toLocaleString()} scheduled for ${dashboard.emiTimeline[0].title} in ${dashboard.emiTimeline[0].daysLeft} days.`
                          : "All accounts are current with no scheduled overdue notices."}
                      </p>
                    </div>
                  </div>

                  {/* Alert 3: AI Recommendation (from agent if available) */}
                  <div className="p-3.5 rounded-xl border border-violet-500/20 bg-violet-500/[0.03] flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full mt-1.5 shrink-0 bg-violet-400" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-white">
                        {agentResult ? "AI Agent Recommended Next Step" : "AI Recommended Next Step"}
                      </p>
                      <p className="text-xs text-zinc-300 mt-0.5 leading-relaxed">
                        {recommendations[0] || "Loading AI recommendations..."}
                      </p>
                    </div>
                  </div>

                  {/* Alert 4: Agent Priority (shown if agent returned priorities) */}
                  {agentResult?.priorities?.length ? (
                    <div className="p-3.5 rounded-xl border border-fuchsia-500/20 bg-fuchsia-500/[0.03] flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full mt-1.5 shrink-0 bg-fuchsia-400" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-white">Top Priority (Agent)</p>
                        <p className="text-xs text-zinc-300 mt-0.5 leading-relaxed">
                          {agentResult.priorities[0]}
                        </p>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-white/[0.06]">
                <button
                  onClick={handleOpenRoadmap}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white font-semibold text-xs transition-all shadow-md shadow-violet-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles size={14} />
                  <span>Open Full AI Financial Roadmap</span>
                </button>
              </div>
            </DashboardCard>
          </div>
        </div>

        {/* ─── SECTION 2: MODULE TABS ─── */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">
                Detailed Analysis &amp; Strategy
              </h2>
              <span className="text-xs text-zinc-400">
                (Click any category to explore without clutter)
              </span>
            </div>

            <span className="text-xs text-violet-400 font-semibold hidden sm:inline-block">
              ✨ Interactive Dashboard
            </span>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                    active
                      ? "bg-violet-600/20 border-violet-500/50 text-white shadow-lg shadow-violet-500/15"
                      : "bg-white/[0.02] border-white/[0.06] text-zinc-400 hover:text-white hover:bg-white/[0.04]"
                  }`}
                >
                  <Icon size={15} className={active ? "text-violet-400" : "text-zinc-500"} />
                  <span>{tab.label}</span>
                  {"count" in tab && (
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${active ? "bg-violet-500/30 text-white" : "bg-white/5 text-zinc-500"}`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ─── SECTION 3: TABBED CONTENT PANELS ─── */}
        <div className="w-full" id="ai-roadmap-module">
          {/* TAB 1: AI STRATEGIST */}
          {(activeTab === "ai" || activeTab === "all") && (
            <div className="mb-8">
              {activeTab === "all" && (
                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-3">
                  Module 1: AI Financial Strategist
                </h3>
              )}

              {/* Pending Action Approval Card inside the Roadmap */}
              {agentStatus === "awaiting_approval" &&
                pendingActions.length > 0 &&
                threadId && (
                  <div className="mb-6">
                    <AgentApprovalCard
                      threadId={threadId}
                      pendingActions={pendingActions}
                      onApproved={onApproved}
                      onRejected={onRejected}
                    />
                  </div>
                )}
              {/* Show agent weekly plan / precautions if available */}
              {agentResult?.weekly_plan?.length ? (
                <div className="mb-4 p-5 rounded-2xl border border-violet-500/20 bg-violet-500/[0.03]">
                  <div className="flex items-center gap-2 mb-3">
                    <Bot size={15} className="text-violet-400" />
                    <span className="text-xs font-bold text-violet-300 uppercase tracking-wider">
                      AI Agent — Weekly Action Plan
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {agentResult.weekly_plan.map((step, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-zinc-300">
                        <span className="w-5 h-5 rounded-full bg-violet-500/20 text-violet-400 flex items-center justify-center font-bold shrink-0 text-[10px]">
                          {i + 1}
                        </span>
                        {step}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {agentResult?.precautions?.length ? (
                <div className="mb-4 p-5 rounded-2xl border border-amber-500/20 bg-amber-500/[0.03]">
                  <div className="flex items-center gap-2 mb-3">
                    <AlertTriangle size={15} className="text-amber-400" />
                    <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                      AI Agent — Risk Precautions
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {agentResult.precautions.map((p, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-zinc-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <AICoachCard dashboard={dashboard} delay={0.05} />
            </div>
          )}

          {/* TAB 2: FORECAST & LOANS */}
          {(activeTab === "loans" || activeTab === "all") && (
            <div className="mb-8">
              {activeTab === "all" && (
                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-3">
                  Module 2: Score Trajectory &amp; Loan Eligibility
                </h3>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                <PredictionCard
                  currentScore={effectiveCibil}
                  potentialScore={potentialCibil}
                  delay={0.1}
                />
                <LoanReadinessCard
                  loanReadiness={agentResult?.loan_readiness ?? dashboard.loanReadiness}
                  monthlyIncome={dashboard.monthlyIncome}
                  activeLoans={dashboard.activeLoans}
                  healthScore={agentResult?.health_score ?? dashboard.healthScore}
                  utilization={agentResult?.utilization ?? dashboard.utilization}
                  delay={0.15}
                />
              </div>
            </div>
          )}

          {/* TAB 3: FINANCIAL METRICS */}
          {(activeTab === "metrics" || activeTab === "all") && (
            <div className="mb-8">
              {activeTab === "all" && (
                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-3">
                  Module 3: Live Credit Factors
                </h3>
              )}
              <FinancialMetricsCard
                utilization={agentResult?.utilization ?? dashboard.utilization}
                debtRatio={dashboard.metrics.debtRatio}
                enquiries={dashboard.metrics.enquiries}
                paymentHistory={dashboard.metrics.paymentHistory}
                creditAge={dashboard.metrics.creditAge}
                delay={0.2}
              />
            </div>
          )}

          {/* TAB 4: EMIS & GOALS */}
          {(activeTab === "goals" || activeTab === "all") && (
            <div className="mb-8">
              {activeTab === "all" && (
                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-3">
                  Module 4: Repayment Schedule &amp; Weekly Habits
                </h3>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                <EMIReminderCard
                  emiTimeline={dashboard.emiTimeline}
                  delay={0.25}
                />
                <WeeklyGoalsCard
                  goals={
                    agentResult?.weekly_plan?.length
                      ? agentResult.weekly_plan
                      : dashboard.weeklyGoals
                  }
                  healthScore={agentResult?.health_score ?? dashboard.healthScore}
                  delay={0.3}
                />
              </div>
            </div>
          )}
        </div>

      </div>
    </section>
  );
}
