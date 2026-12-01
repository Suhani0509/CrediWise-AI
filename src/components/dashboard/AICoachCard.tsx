"use client";

import { DashboardCard } from "./DashboardCard";
import {
  Bot,
  ShieldCheck,
  AlertTriangle,
  Zap,
  BookOpen,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  TrendingUp,
  MessageCircle,
  WifiOff,
  RotateCcw,
} from "lucide-react";
import { useState } from "react";
import type { DashboardData } from "@/services/dashboard/dashboard";
import { motion, AnimatePresence } from "framer-motion";
import type { AgentAnalysisResult } from "./CreditDashboard";

type AgentStatus =
  | "idle"
  | "analyzing"
  | "awaiting_approval"
  | "executing"
  | "complete"
  | "offline";

interface AICoachCardProps {
  dashboard: DashboardData;
  agentResult?: AgentAnalysisResult | null;
  agentStatus?: AgentStatus;
  agentError?: string | null;
  onRetryAgent?: () => void;
  delay?: number;
  onOpenChat?: () => void;
}

export function AICoachCard({
  dashboard,
  agentResult,
  agentStatus = "idle",
  agentError,
  onRetryAgent,
  delay = 0,
  onOpenChat,
}: AICoachCardProps) {
  const [activeTab, setActiveTab] = useState<
    "action" | "summary" | "strengths" | "risks" | "all"
  >("action");

  const isAnalyzing = agentStatus === "analyzing" && !agentResult;
  const isOfflineWithoutData = agentStatus === "offline" && !agentResult;

  // Use real LangGraph agent output as the single source of truth
  const effectiveCibil = agentResult?.estimated_cibil_score ?? dashboard.cibilScore;
  const effectiveHealth = agentResult?.health_score ?? dashboard.healthScore;
  const effectiveUtil = agentResult?.utilization ?? dashboard.utilization;
  const effectiveReadiness = agentResult?.loan_readiness ?? dashboard.loanReadiness;

  const actionItems =
    agentResult?.recommendations?.length
      ? agentResult.recommendations
      : agentResult?.priorities?.length
        ? agentResult.priorities
        : [];

  const summaryText =
    agentResult?.ai_summary ||
    (agentResult
      ? `Your estimated CIBIL score is ${effectiveCibil} with an overall credit health score of ${effectiveHealth}/100 and ${effectiveUtil}% utilization.`
      : "");

  const risksText =
    agentResult?.risks_detected?.length
      ? agentResult.risks_detected.join(" • ")
      : agentResult?.precautions?.length
        ? agentResult.precautions.join(" • ")
        : effectiveUtil > 30
          ? `Credit utilization is ${effectiveUtil}%, above the recommended 30% threshold.`
          : "No critical credit risk flags detected across your current profile.";

  // Derive factual strengths strictly from observed verified metrics
  const strengthsList: string[] = [];
  if (effectiveUtil <= 30) {
    strengthsList.push(`Healthy credit utilization at ${effectiveUtil}% (under the 30% threshold).`);
  }
  if (dashboard.metrics.paymentHistory >= 95) {
    strengthsList.push(`Strong repayment history score (${dashboard.metrics.paymentHistory}%).`);
  }
  if (dashboard.metrics.enquiries <= 2) {
    strengthsList.push(`Low recent hard credit inquiries (${dashboard.metrics.enquiries}).`);
  }
  if (dashboard.monthlyIncome > 0) {
    strengthsList.push(`Recorded monthly income of ₹${dashboard.monthlyIncome.toLocaleString("en-IN")}.`);
  }
  const strengthsText =
    strengthsList.length > 0
      ? strengthsList.join(" ")
      : "Baseline profile recorded. Add regular on-time payments and keep utilization under 30% to build core strengths.";

  const sourceLabel =
    agentResult?.recommendations_source === "llm_openrouter"
      ? "LangGraph + DeepSeek AI"
      : "LangGraph Deterministic Engine";

  const tabs = [
    { id: "action", label: "Step-by-Step Action Plan", icon: Zap, badge: "Recommended" },
    { id: "summary", label: "Executive Summary", icon: BookOpen },
    { id: "strengths", label: "Core Strengths", icon: ShieldCheck },
    { id: "risks", label: "Risks & Warnings", icon: AlertTriangle },
    { id: "all", label: "View All Side-by-Side", icon: Sparkles },
  ] as const;

  return (
    <div id="ai-coach-module" className="w-full">
      <DashboardCard className="p-6 md:p-8 flex flex-col justify-between relative overflow-hidden" delay={delay}>
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-[#E2D7C9] pb-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Title & Badge */}
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#76558F] flex items-center justify-center shadow-md shadow-[#76558F]/15 shrink-0">
                <Bot className="text-white" size={24} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-xl font-bold text-[#302438] tracking-tight">
                    AI Financial Strategist
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                      agentStatus === "offline"
                        ? "bg-amber-100 border-amber-300 text-amber-800"
                        : "bg-emerald-100 border-emerald-300 text-emerald-800"
                    }`}
                  >
                    {agentStatus === "offline" ? "Cached / Offline" : sourceLabel}
                  </span>
                </div>
                <p className="text-xs text-[#776F77] mt-0.5">
                  Recommendations sourced directly from your LangGraph agent analysis
                </p>
              </div>
            </div>

            {/* "Ask Rollie" Button */}
            <button
              id="ask-ai-coach-btn"
              type="button"
              onClick={onOpenChat}
              className="self-start md:self-auto flex items-center gap-3 px-4 py-2.5 rounded-2xl border transition-all cursor-pointer shrink-0 shadow-sm bg-[#FAF6EF] hover:bg-[#EAE0D3] text-[#302438] border-[#E2D7C9] hover:border-[#76558F]/40 group"
            >
              <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-[#EAE1F1] text-[#76558F] group-hover:bg-[#76558F] group-hover:text-white transition-colors">
                <MessageCircle size={16} />
              </div>
              <div className="text-left">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold tracking-tight">Ask Rollie</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold uppercase tracking-wider flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                    Live
                  </span>
                </div>
                <span className="text-[10px] font-medium block leading-tight mt-0.5 text-[#776F77]">
                  Your CrediWise financial assistant
                </span>
              </div>
            </button>
          </div>

          {/* Tab switcher row */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#EAE0D3]/60 border border-[#E2D7C9] overflow-x-auto max-w-full">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? "bg-[#76558F] text-white shadow-sm"
                      : "text-[#776F77] hover:text-[#302438] hover:bg-[#FAF6EF]"
                  }`}
                >
                  <Icon size={13} />
                  <span>{tab.label}</span>
                  {"badge" in tab && !active && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#76558F] animate-pulse" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body Content */}
        <div className="mt-6 min-h-[220px]">
          {isAnalyzing ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 border-3 border-[#76558F] border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-[#776F77] font-medium animate-pulse">
                Running LangGraph financial analysis...
              </p>
            </div>
          ) : isOfflineWithoutData ? (
            <div className="py-12 px-6 rounded-2xl border border-amber-200 bg-amber-50/50 flex flex-col items-center text-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700">
                <WifiOff size={20} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#302438]">
                  Python Agent Service Unavailable
                </h4>
                <p className="text-xs text-[#776F77] mt-1 max-w-md">
                  {agentError || "Could not retrieve LangGraph recommendations right now. Local deterministic metrics remain visible above."}
                </p>
              </div>
              {onRetryAgent && (
                <button
                  type="button"
                  onClick={onRetryAgent}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#76558F] hover:bg-[#64467C] text-white text-xs font-semibold transition-all cursor-pointer shadow-xs"
                >
                  <RotateCcw size={13} />
                  <span>Retry Analysis</span>
                </button>
              )}
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {/* TAB 1: STEP-BY-STEP ACTION PLAN */}
              {activeTab === "action" && (
                <motion.div
                  key="action"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h4 className="text-base font-bold text-[#302438] flex items-center gap-2">
                        <Zap className="text-amber-500" size={17} />
                        Your Priority Action Items
                      </h4>
                      <p className="text-xs text-[#776F77] mt-0.5">
                        Generated from your verified profile, credit cards, and active loan obligations.
                      </p>
                    </div>
                    <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAE1F1] border border-[#E2D7C9] text-[#76558F] text-xs font-bold">
                      <TrendingUp size={13} />
                      <span>Health Score: {effectiveHealth}/100</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {actionItems.length > 0 ? (
                      actionItems.slice(0, 3).map((item, idx) => (
                        <div
                          key={idx}
                          className="rounded-2xl border border-[#E2D7C9] bg-[#EAE0D3]/40 hover:bg-[#EAE0D3] p-5 flex flex-col justify-between transition-all group"
                        >
                          <div>
                            <div className="flex items-center justify-between mb-3">
                              <span className="w-7 h-7 rounded-xl bg-[#EAE1F1] border border-[#E2D7C9] text-[#76558F] font-bold text-xs flex items-center justify-center">
                                0{idx + 1}
                              </span>
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                                {idx === 0 ? "Highest Impact" : idx === 1 ? "Important" : "Maintenance"}
                              </span>
                            </div>
                            <p className="text-sm font-medium text-[#302438] leading-relaxed">
                              {item}
                            </p>
                          </div>
                          <div className="mt-4 pt-3 border-t border-[#E2D7C9] flex items-center justify-between text-xs text-[#776F77]">
                            <span>Agent Priority #{idx + 1}</span>
                            <button
                              type="button"
                              onClick={onOpenChat}
                              className="text-[#76558F] font-semibold group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1 cursor-pointer"
                            >
                              Discuss with Rollie <ArrowRight size={12} />
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="col-span-3 p-6 rounded-2xl bg-[#EAE0D3]/40 border border-[#E2D7C9] text-[#302438] text-sm">
                        No pending action recommendations generated yet. Click Refresh Analysis to re-evaluate.
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* TAB 2: EXECUTIVE SUMMARY */}
              {activeTab === "summary" && (
                <motion.div
                  key="summary"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                  className="rounded-2xl border border-[#E2D7C9] bg-[#EAE0D3]/40 p-6 space-y-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-100 border border-blue-200 flex items-center justify-center text-blue-700">
                      <BookOpen size={18} />
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-[#302438]">Overall Credit Health Evaluation</h4>
                      <p className="text-xs text-[#776F77]">Agent synthesis of your current borrowing standing</p>
                    </div>
                  </div>
                  <p className="text-sm md:text-base text-[#302438] leading-relaxed font-normal">
                    {summaryText}
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-[#776F77] border-t border-[#E2D7C9]">
                    <span>Estimated CIBIL: <strong className="text-[#302438]">{effectiveCibil}</strong></span>
                    <span>Health Score: <strong className="text-emerald-700">{effectiveHealth}/100</strong></span>
                    <span>Credit Utilization: <strong className={effectiveUtil > 30 ? "text-amber-700" : "text-emerald-700"}>{effectiveUtil}%</strong></span>
                    <span>Loan Readiness: <strong className="text-[#76558F]">{effectiveReadiness}%</strong></span>
                  </div>
                </motion.div>
              )}

              {/* TAB 3: CORE STRENGTHS */}
              {activeTab === "strengths" && (
                <motion.div
                  key="strengths"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                  className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-6 space-y-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700">
                      <ShieldCheck size={18} />
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-[#302438]">What You&apos;re Doing Right</h4>
                      <p className="text-xs text-[#776F77]">Verified positive signals from your profile metrics</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-4 rounded-xl bg-[#FAF6EF] border border-emerald-200">
                    <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                    <p className="text-sm text-[#302438] leading-relaxed">
                      {strengthsText}
                    </p>
                  </div>
                </motion.div>
              )}

              {/* TAB 4: RISKS & WARNINGS */}
              {activeTab === "risks" && (
                <motion.div
                  key="risks"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                  className="rounded-2xl border border-amber-200 bg-amber-50/40 p-6 space-y-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700">
                      <AlertTriangle size={18} />
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-[#302438]">Detected Risk Flags</h4>
                      <p className="text-xs text-[#776F77]">Identified by LangGraph risk evaluation across cards and EMIs</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-4 rounded-xl bg-[#FAF6EF] border border-amber-200">
                    <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-sm text-[#302438] leading-relaxed">
                      {risksText}
                    </p>
                  </div>
                </motion.div>
              )}

              {/* TAB 5: ALL SIDE-BY-SIDE */}
              {activeTab === "all" && (
                <motion.div
                  key="all"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-4"
                >
                  <div className="rounded-2xl border border-[#E2D7C9] bg-[#EAE0D3]/40 p-5">
                    <div className="flex items-center gap-2 mb-2 text-blue-700">
                      <BookOpen size={16} />
                      <h5 className="text-xs font-bold uppercase tracking-wider">Executive Summary</h5>
                    </div>
                    <p className="text-xs md:text-sm text-[#302438] leading-relaxed">
                      {summaryText}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
                    <div className="flex items-center gap-2 mb-2 text-emerald-700">
                      <ShieldCheck size={16} />
                      <h5 className="text-xs font-bold uppercase tracking-wider">Core Strengths</h5>
                    </div>
                    <p className="text-xs md:text-sm text-[#302438] leading-relaxed">
                      {strengthsText}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5">
                    <div className="flex items-center gap-2 mb-2 text-amber-700">
                      <AlertTriangle size={16} />
                      <h5 className="text-xs font-bold uppercase tracking-wider">Financial Risks</h5>
                    </div>
                    <p className="text-xs md:text-sm text-[#302438] leading-relaxed">
                      {risksText}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E2D7C9] bg-[#EAE0D3]/40 p-5">
                    <div className="flex items-center gap-2 mb-2 text-[#76558F]">
                      <Zap size={16} />
                      <h5 className="text-xs font-bold uppercase tracking-wider">Targeted Action Plan</h5>
                    </div>
                    <p className="text-xs md:text-sm text-[#302438] leading-relaxed">
                      {actionItems.join(" • ") || summaryText}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </DashboardCard>
    </div>
  );
}
