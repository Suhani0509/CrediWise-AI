"use client";

import { useState } from "react";
import { PredictionCard } from "./PredictionCard";
import { AICoachCard } from "./AICoachCard";
import { LoanReadinessCard } from "./LoanReadinessCard";
import { EMIReminderCard } from "./EMIReminderCard";
import { FinancialMetricsCard } from "./FinancialMetricsCard";
import { WeeklyGoalsCard } from "./WeeklyGoalsCard";
import { DashboardCard } from "./DashboardCard";
import {
  TrendingUp,
  Sparkles,
  FileText,
  CreditCard,
  AlertTriangle,
  Clock,
  CheckCircle,
  Zap,
  RotateCcw,
  SlidersHorizontal,
  ShieldCheck,
  Calendar,
} from "lucide-react";
import type { DashboardData } from "@/services/dashboard/dashboard";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

interface DashboardGridProps {
  dashboard: DashboardData;
}

export function DashboardGrid({ dashboard }: DashboardGridProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"ai" | "loans" | "metrics" | "goals" | "all">("ai");

  // Helper to determine greeting based on time of day
  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return "Good Morning";
    if (hours < 17) return "Good Afternoon";
    return "Good Evening";
  };

  const greeting = getGreeting();
  const potentialCibil = Math.min(900, dashboard.cibilScore + 45);

  // Score status descriptor
  const getScoreStatus = (score: number) => {
    if (score >= 780) return { label: "Excellent", color: "#10B981", bg: "rgba(16, 185, 129, 0.12)", border: "rgba(16, 185, 129, 0.25)" };
    if (score >= 700) return { label: "Good Standing", color: "#3B82F6", bg: "rgba(59, 130, 246, 0.12)", border: "rgba(59, 130, 246, 0.25)" };
    if (score >= 620) return { label: "Fair / Average", color: "#F59E0B", bg: "rgba(245, 158, 11, 0.12)", border: "rgba(245, 158, 11, 0.25)" };
    return { label: "Needs Attention", color: "#EF4444", bg: "rgba(239, 68, 68, 0.12)", border: "rgba(239, 68, 68, 0.25)" };
  };

  const scoreStatus = getScoreStatus(dashboard.cibilScore);

  const tabs = [
    { id: "ai", label: "AI Financial Strategist", icon: Sparkles, count: "Key Insights" },
    { id: "loans", label: "Forecast & Loan Eligibility", icon: TrendingUp, count: "3 Loans" },
    { id: "metrics", label: "5 Credit Health Factors", icon: SlidersHorizontal, count: "Live Data" },
    { id: "goals", label: "EMIs & Weekly Action Items", icon: Calendar, count: "Active" },
    { id: "all", label: "View All Modules", icon: FileText },
  ] as const;

  return (
    <section className="relative w-full max-w-[1400px] mx-auto px-4 sm:px-8 py-8 pb-20">
      <div className="flex flex-col gap-8 w-full">

        {/* ─── SECTION 1: HERO CREDIT OVERVIEW (Spacious, Clear, Human-Friendly) ─── */}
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

              {/* Big Score Stats Showcase */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 my-6 items-center">
                {/* Score Dial */}
                <div className="sm:col-span-2 p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Estimated CIBIL Score
                    </span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-4xl sm:text-5xl font-black text-white tracking-tight font-heading">
                        {dashboard.cibilScore}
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

                  {/* Range Meter */}
                  <div className="hidden sm:flex flex-col items-end text-right">
                    <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                      90-Day Potential
                    </span>
                    <span className="text-2xl font-black text-fuchsia-400 mt-1">
                      {potentialCibil}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-400 mt-1 flex items-center gap-1">
                      <TrendingUp size={12} />
                      +45 Pts Gain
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
                      {dashboard.healthScore}
                      <span className="text-xs text-zinc-400 font-bold ml-1">/100</span>
                    </div>
                  </div>
                  <p className="text-xs text-zinc-400 mt-2">
                    {dashboard.healthScore >= 75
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
                  <span className={`text-base font-bold block mt-0.5 ${dashboard.utilization > 30 ? "text-amber-400" : "text-emerald-400"}`}>
                    {dashboard.utilization}%
                  </span>
                  <span className="text-[10px] text-zinc-500 block">
                    {dashboard.utilization > 30 ? "Target <30%" : "Optimal"}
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

          {/* Critical Tasks & Today's Focus (5 Cols) */}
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
                        Today&apos;s Focus & Alerts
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

                {/* Spacious Alert Cards */}
                <div className="space-y-3 mt-4">
                  {/* Alert 1: Utilization */}
                  <div className={`p-3.5 rounded-xl border flex items-start gap-3 ${dashboard.utilization > 30 ? "bg-amber-500/[0.04] border-amber-500/20" : "bg-emerald-500/[0.04] border-emerald-500/20"}`}>
                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${dashboard.utilization > 30 ? "bg-amber-400" : "bg-emerald-400"}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-white">
                        {dashboard.utilization > 30 ? "Credit Card Utilization Elevated" : "Utilization In Optimal Range"}
                      </p>
                      <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                        Currently at <strong className="text-white">{dashboard.utilization}%</strong>. {dashboard.utilization > 30 ? "Reducing this below 30% has the single largest positive impact on your score." : "Maintaining balance under 30% keeps your score in the top tier."}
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

                  {/* Alert 3: Recommendation */}
                  <div className="p-3.5 rounded-xl border border-violet-500/20 bg-violet-500/[0.03] flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full mt-1.5 shrink-0 bg-violet-400" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-white">
                        AI Recommended Next Step
                      </p>
                      <p className="text-xs text-zinc-300 mt-0.5 leading-relaxed">
                        {dashboard.recommendations[0]}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-white/[0.06]">
                <button
                  onClick={() => setActiveTab("ai")}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white font-semibold text-xs transition-all shadow-md shadow-violet-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles size={14} />
                  <span>Open Full AI Financial Roadmap</span>
                </button>
              </div>
            </DashboardCard>
          </div>
        </div>

        {/* ─── SECTION 2: INTUITIVE MODULE TABS (Solves the "too many things squeezed" issue) ─── */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">
                Detailed Analysis & Strategy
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

        {/* ─── SECTION 3: TABBED CONTENT PANELS (Spacious, Clear, Full Width) ─── */}
        <div className="w-full">
          {/* TAB 1: AI STRATEGIST */}
          {(activeTab === "ai" || activeTab === "all") && (
            <div className="mb-8">
              {activeTab === "all" && (
                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-3">
                  Module 1: AI Financial Strategist
                </h3>
              )}
              <AICoachCard dashboard={dashboard} delay={0.05} />
            </div>
          )}

          {/* TAB 2: FORECAST & LOANS */}
          {(activeTab === "loans" || activeTab === "all") && (
            <div className="mb-8">
              {activeTab === "all" && (
                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-3">
                  Module 2: Score Trajectory & Loan Eligibility
                </h3>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                <PredictionCard
                  currentScore={dashboard.cibilScore}
                  potentialScore={potentialCibil}
                  delay={0.1}
                />
                <LoanReadinessCard
                  loanReadiness={dashboard.loanReadiness}
                  monthlyIncome={dashboard.monthlyIncome}
                  activeLoans={dashboard.activeLoans}
                  healthScore={dashboard.healthScore}
                  utilization={dashboard.utilization}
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
                utilization={dashboard.utilization}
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
                  Module 4: Repayment Schedule & Weekly Habits
                </h3>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                <EMIReminderCard
                  emiTimeline={dashboard.emiTimeline}
                  delay={0.25}
                />
                <WeeklyGoalsCard
                  goals={dashboard.weeklyGoals}
                  healthScore={dashboard.healthScore}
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
