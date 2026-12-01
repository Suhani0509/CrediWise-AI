"use client";

import React from "react";
import {
  ShieldCheck,
  Clock,
  Zap,
  CheckCircle2,
  Calendar,
  Bell,
  Check,
  Info,
} from "lucide-react";

export function TourStepPreviews({ step }: { step: number }) {
  switch (step) {
    case 1:
      return <DashboardPreview />;
    case 2:
      return <CreditHealthPreview />;
    case 3:
      return <RepaymentPlannerPreview />;
    case 4:
      return <CreditCardsPreview />;
    case 5:
      return <ActionCentrePreview />;
    case 6:
      return <AskRolliePreview />;
    case 7:
      return <GoalsRoadmapPreview />;
    default:
      return <DashboardPreview />;
  }
}

// ─── STEP 1: FINANCIAL DASHBOARD ──────────────────────────────────────────
function DashboardPreview() {
  return (
    <div className="w-full bg-[#FAF6EF] rounded-2xl border border-[#E2D7C9] p-4 sm:p-5 shadow-sm text-[#302438] space-y-4 font-sans text-xs sm:text-sm">
      {/* Top Bar Mock */}
      <div className="flex items-center justify-between pb-3 border-b border-[#E2D7C9]">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#76558F]">
            Live Member Overview
          </span>
          <h4 className="text-sm sm:text-base font-bold text-[#302438]">
            Good Afternoon, Priya S.
          </h4>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EAE1F1] text-[11px] font-bold text-[#76558F] border border-[#D5C6E2]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#76558F] animate-pulse" />
          <span>Active Profile</span>
        </div>
      </div>

      {/* CIBIL Score Standing Card */}
      <div className="p-4 rounded-xl bg-[#FFFCF7] border border-[#E2D7C9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col items-center justify-center text-emerald-800">
            <span className="text-[10px] uppercase font-bold leading-none">Score</span>
            <span className="text-lg font-black leading-tight">742</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#302438]">Estimated CIBIL</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                Good Standing
              </span>
            </div>
            <p className="text-[11px] text-[#776F77] mt-0.5">
              Score Potential: <strong className="text-emerald-700">787 (+45 pts)</strong> over 60–90 days
            </p>
          </div>
        </div>
        <div className="text-right hidden sm:block">
          <span className="text-[10px] text-[#776F77] block">Self-Reported Baseline</span>
          <span className="text-xs font-semibold text-[#76558F]">Updated 2 days ago</span>
        </div>
      </div>

      {/* 3 Core Metrics Grid */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="p-2.5 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9]">
          <span className="text-[10px] text-[#776F77] font-medium block">Utilization</span>
          <span className="text-xs sm:text-sm font-bold text-emerald-700">24%</span>
          <span className="text-[9px] text-[#776F77] block">Under 30% safe zone</span>
        </div>
        <div className="p-2.5 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9]">
          <span className="text-[10px] text-[#776F77] font-medium block">Payment Track</span>
          <span className="text-xs sm:text-sm font-bold text-emerald-700">98%</span>
          <span className="text-[9px] text-[#776F77] block">On-Time History</span>
        </div>
        <div className="p-2.5 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9]">
          <span className="text-[10px] text-[#776F77] font-medium block">Debt Ratio</span>
          <span className="text-xs sm:text-sm font-bold text-[#76558F]">28%</span>
          <span className="text-[9px] text-[#776F77] block">Healthy Leverage</span>
        </div>
      </div>

      {/* Primary Recommendation Banner */}
      <div className="p-3 rounded-xl bg-[#EAE1F1]/40 border border-[#D5C6E2] flex items-start gap-2.5">
        <Zap size={16} className="text-[#76558F] shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed">
          <strong className="text-[#302438]">Primary AI Recommendation:</strong> Pay down ₹15,000 on high-utilization card before the May 18 billing cycle to reach optimal &lt;20% utilization.
        </div>
      </div>
    </div>
  );
}

// ─── STEP 2: CREDIT HEALTH ANALYSIS ──────────────────────────────────────
function CreditHealthPreview() {
  return (
    <div className="w-full bg-[#FAF6EF] rounded-2xl border border-[#E2D7C9] p-4 sm:p-5 shadow-sm text-[#302438] space-y-3.5 font-sans text-xs sm:text-sm">
      <div className="flex items-center justify-between pb-2 border-b border-[#E2D7C9]">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#76558F]">
            Bureau-Aligned Methodology
          </span>
          <h4 className="text-sm sm:text-base font-bold text-[#302438]">
            5-Pillar Credit Evaluation
          </h4>
        </div>
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
          Self-Reported Analysis
        </span>
      </div>

      <div className="space-y-2">
        {/* Factor 1 */}
        <div className="p-2.5 rounded-xl bg-[#FFFCF7] border border-[#E2D7C9] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-[10px]">
              35%
            </div>
            <div>
              <p className="text-xs font-bold text-[#302438]">Payment History</p>
              <p className="text-[10px] text-[#776F77]">0 missed EMIs in last 12 months</p>
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-700">Flawless</span>
        </div>

        {/* Factor 2 */}
        <div className="p-2.5 rounded-xl bg-[#FFFCF7] border border-[#E2D7C9] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-[10px]">
              30%
            </div>
            <div>
              <p className="text-xs font-bold text-[#302438]">Credit Utilization</p>
              <p className="text-[10px] text-[#776F77]">24% of ₹3,00,000 credit limit</p>
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-700">Optimal (&lt;30%)</span>
        </div>

        {/* Factor 3 */}
        <div className="p-2.5 rounded-xl bg-[#FFFCF7] border border-[#E2D7C9] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-[10px]">
              15%
            </div>
            <div>
              <p className="text-xs font-bold text-[#302438]">Credit History Length</p>
              <p className="text-[10px] text-[#776F77]">Average account age: 4.2 years</p>
            </div>
          </div>
          <span className="text-xs font-bold text-amber-800">Moderate Age</span>
        </div>

        {/* Factor 4 */}
        <div className="p-2.5 rounded-xl bg-[#FFFCF7] border border-[#E2D7C9] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-[#EAE1F1] text-[#76558F] flex items-center justify-center font-bold text-[10px]">
              10%
            </div>
            <div>
              <p className="text-xs font-bold text-[#302438]">Recent Hard Inquiries</p>
              <p className="text-[10px] text-[#776F77]">1 inquiry in the past 6 months</p>
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-700">Low Risk</span>
        </div>
      </div>

      <div className="p-2.5 rounded-xl bg-[#EAE1F1]/30 border border-[#E2D7C9] flex items-center gap-2 text-[11px] text-[#776F77]">
        <Info size={13} className="text-[#76558F] shrink-0" />
        <span>CrediWise calculates estimates without hard inquiries on your official bureau record.</span>
      </div>
    </div>
  );
}

// ─── STEP 3: LOAN & REPAYMENT PLANNER ─────────────────────────────────────
function RepaymentPlannerPreview() {
  return (
    <div className="w-full bg-[#FAF6EF] rounded-2xl border border-[#E2D7C9] p-4 sm:p-5 shadow-sm text-[#302438] space-y-3 font-sans text-xs sm:text-sm">
      <div className="flex items-center justify-between pb-2 border-b border-[#E2D7C9]">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
            <Bell size={14} />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-[#302438]">
              Upcoming EMI Timeline
            </h4>
            <span className="text-[10px] text-[#776F77]">Manual loan schedule & alerts</span>
          </div>
        </div>
        <button
          type="button"
          className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#EAE1F1] text-[#76558F] border border-[#D5C6E2] flex items-center gap-1 shadow-2xs"
        >
          <Calendar size={12} />
          <span>Manage Schedule</span>
        </button>
      </div>

      {/* Active In-App Reminder Notification Banner */}
      <div className="p-3 rounded-xl bg-amber-50 border border-amber-300/80 shadow-2xs flex items-start gap-2.5">
        <Bell size={14} className="text-amber-800 shrink-0 mt-0.5 animate-bounce" />
        <div>
          <span className="text-[11px] font-bold text-amber-950 uppercase tracking-wider block">
            Upcoming Repayment Alert
          </span>
          <p className="text-xs text-amber-900 mt-0.5 leading-snug">
            <strong>HDFC Personal Loan</strong> (₹14,500) is due in{" "}
            <strong className="underline decoration-amber-400">4 days</strong> on May 15.
          </p>
        </div>
      </div>

      {/* Loan List */}
      <div className="space-y-2">
        <div className="p-3 rounded-xl bg-[#FFFCF7] border border-[#E2D7C9] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-red-100 text-red-700 flex items-center justify-center shrink-0">
              <Clock size={15} />
            </div>
            <div>
              <p className="text-xs font-bold text-[#302438]">HDFC Personal Loan</p>
              <p className="text-[10px] text-[#776F77]">
                Due in <strong className="text-red-700">4 days</strong> · Reminder: 3 days prior
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold text-[#302438]">₹14,500</p>
            <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-100 text-red-800 border border-red-200 inline-block mt-0.5">
              Pay Soon
            </span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#FFFCF7] border border-[#E2D7C9] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Clock size={15} />
            </div>
            <div>
              <p className="text-xs font-bold text-[#302438]">ICICI Auto Loan</p>
              <p className="text-[10px] text-[#776F77]">
                Due in <strong className="text-amber-800">16 days</strong> · May 27
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold text-[#302438]">₹8,200</p>
            <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 inline-block mt-0.5">
              Auto-Debit Set
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── STEP 4: CREDIT CARD MANAGEMENT ──────────────────────────────────────
function CreditCardsPreview() {
  return (
    <div className="w-full bg-[#FAF6EF] rounded-2xl border border-[#E2D7C9] p-4 sm:p-5 shadow-sm text-[#302438] space-y-3.5 font-sans text-xs sm:text-sm">
      <div className="flex items-center justify-between pb-2 border-b border-[#E2D7C9]">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#76558F]">
            Revolving Debt Ratio
          </span>
          <h4 className="text-sm sm:text-base font-bold text-[#302438]">
            Card Utilization &amp; Limits
          </h4>
        </div>
        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
          24% Total Utilization
        </span>
      </div>

      {/* Total Meter */}
      <div className="p-3.5 rounded-xl bg-[#FFFCF7] border border-[#E2D7C9] space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#776F77]">Combined Balance vs Limit:</span>
          <span className="font-bold text-[#302438]">₹72,000 / ₹3,00,000</span>
        </div>
        <div className="w-full h-2 rounded-full bg-[#EAE0D3] overflow-hidden">
          <div className="h-full bg-emerald-500 rounded-full w-[24%]" />
        </div>
        <div className="flex items-center justify-between text-[10px] text-[#776F77]">
          <span>0%</span>
          <span className="font-bold text-emerald-700">Optimal Safe Zone (&lt;30%)</span>
          <span>100%</span>
        </div>
      </div>

      {/* Cards List */}
      <div className="space-y-2">
        <div className="p-2.5 rounded-xl bg-[#FFFCF7] border border-[#E2D7C9] flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-[#302438]">HDFC Regalia Gold</p>
            <p className="text-[10px] text-[#776F77]">Balance: ₹42,000 · Limit: ₹1,50,000</p>
          </div>
          <span className="text-xs font-bold text-amber-800 px-2 py-0.5 rounded bg-amber-50 border border-amber-200">
            28% Utilization
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-[#FFFCF7] border border-[#E2D7C9] flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-[#302438]">ICICI Sapphiro</p>
            <p className="text-[10px] text-[#776F77]">Balance: ₹30,000 · Limit: ₹1,50,000</p>
          </div>
          <span className="text-xs font-bold text-emerald-700 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200">
            20% Utilization
          </span>
        </div>
      </div>

      <div className="p-2.5 rounded-xl bg-violet-50/70 border border-violet-200 flex items-center gap-2 text-[11px] text-violet-900">
        <Zap size={14} className="text-violet-700 shrink-0" />
        <span>Pay ₹12,000 towards HDFC Regalia before May 18 to drop overall utilization to 20%.</span>
      </div>
    </div>
  );
}

// ─── STEP 5: AI AGENT & ACTION CENTRE ─────────────────────────────────────
function ActionCentrePreview() {
  return (
    <div className="w-full bg-[#FAF6EF] rounded-2xl border border-[#E2D7C9] p-4 sm:p-5 shadow-sm text-[#302438] space-y-3.5 font-sans text-xs sm:text-sm">
      <div className="flex items-center justify-between pb-2 border-b border-[#E2D7C9]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#EAE1F1] text-[#76558F] flex items-center justify-center">
            <ShieldCheck size={18} />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-[#302438]">
              Action Centre — Human Approval Required
            </h4>
            <span className="text-[10px] text-[#776F77]">1 AI proposed action awaiting confirmation</span>
          </div>
        </div>
        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#EAE1F1] text-[#76558F] border border-[#D5C6E2]">
          Awaiting Review
        </span>
      </div>

      {/* Action Card */}
      <div className="p-3.5 rounded-xl bg-[#FFFCF7] border border-[#E2D7C9] space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-[#302438]">
                Schedule EMI Reminder for HDFC Personal Loan
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EAE1F1] text-[#76558F] border border-[#D5C6E2]">
                Supported Application Action
              </span>
            </div>
            <p className="text-[11px] text-[#776F77] mt-0.5">
              Creates a persistent in-app notification 3 days prior to your May 15 due date.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[10px] pt-2 border-t border-[#E2D7C9]/60">
          <div className="p-2 rounded-lg bg-[#FAF6EF]">
            <span className="text-[#76558F] font-bold block">WHY RECOMMENDED</span>
            <span className="text-[#302438]">Secures flawless on-time settlement to protect CIBIL standing</span>
          </div>
          <div className="p-2 rounded-lg bg-[#FAF6EF]">
            <span className="text-[#76558F] font-bold block">EXPECTED OUTCOME</span>
            <span className="text-[#302438]">In-app reminder scheduled in Repayment Planner</span>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            className="flex-1 py-1.5 px-3 rounded-lg bg-[#76558F] text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-xs"
          >
            <CheckCircle2 size={13} />
            <span>Approve &amp; Apply</span>
          </button>
          <button
            type="button"
            className="py-1.5 px-3 rounded-lg border border-[#E2D7C9] bg-[#FAF6EF] text-[#302438] font-semibold text-xs"
          >
            Decline
          </button>
        </div>
      </div>

      <div className="p-2.5 rounded-xl bg-[#EAE1F1]/30 border border-[#E2D7C9] flex items-center gap-2 text-[11px] text-[#776F77]">
        <ShieldCheck size={14} className="text-[#76558F] shrink-0" />
        <span>Safety Rule: CrediWise never executes payments, transfers money, or debits bank accounts.</span>
      </div>
    </div>
  );
}

// ─── STEP 6: ASK ROLLIE ──────────────────────────────────────────────────
function AskRolliePreview() {
  return (
    <div className="w-full bg-[#FAF6EF] rounded-2xl border border-[#E2D7C9] p-4 sm:p-5 shadow-sm text-[#302438] space-y-3 font-sans text-xs sm:text-sm">
      {/* Drawer Header Mock */}
      <div className="flex items-center justify-between pb-2 border-b border-[#E2D7C9]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-violet-700 text-white font-black text-sm flex items-center justify-center shadow-xs">
            R
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-[#302438]">
              Ask Rollie 👋
            </h4>
            <p className="text-[10px] text-[#776F77]">Your CrediWise financial assistant</p>
          </div>
        </div>
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
          Online
        </span>
      </div>

      {/* Chat Conversation Preview */}
      <div className="space-y-2.5 py-1">
        {/* User Bubble */}
        <div className="flex justify-end">
          <div className="max-w-[82%] p-2.5 rounded-2xl rounded-br-xs bg-[#76558F] text-white text-xs leading-relaxed">
            Will closing my oldest credit card improve my credit score?
          </div>
        </div>

        {/* Rollie Bubble */}
        <div className="flex justify-start">
          <div className="max-w-[90%] p-3 rounded-2xl rounded-bl-xs bg-[#FFFCF7] border border-[#E2D7C9] text-xs text-[#302438] leading-relaxed space-y-1.5 shadow-2xs">
            <p>
              <strong>Actually, no!</strong> Closing your oldest card typically drops your score for two reasons:
            </p>
            <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[#4A4458]">
              <li>It shortens your average credit history length (15% bureau weight).</li>
              <li>It eliminates that card’s credit limit, which spikes your utilization ratio.</li>
            </ul>
            <p className="text-[11px] text-[#76558F] font-semibold">
              Recommendation: Keep it open with zero balance to preserve your history!
            </p>
          </div>
        </div>
      </div>

      {/* Mock Composer */}
      <div className="p-2 rounded-xl bg-[#FFFCF7] border border-[#E2D7C9] flex items-center justify-between text-xs text-[#776F77]">
        <span>Ask Rollie anything about your finances...</span>
        <button
          type="button"
          className="w-6 h-6 rounded-lg bg-[#76558F] text-white flex items-center justify-center text-xs"
        >
          ↑
        </button>
      </div>
    </div>
  );
}

// ─── STEP 7: FINANCIAL GOALS & PROGRESS ──────────────────────────────────
function GoalsRoadmapPreview() {
  return (
    <div className="w-full bg-[#FAF6EF] rounded-2xl border border-[#E2D7C9] p-4 sm:p-5 shadow-sm text-[#302438] space-y-3.5 font-sans text-xs sm:text-sm">
      <div className="flex items-center justify-between pb-2 border-b border-[#E2D7C9]">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#76558F]">
            Milestone Tracking
          </span>
          <h4 className="text-sm sm:text-base font-bold text-[#302438]">
            Weekly Habits &amp; Loan Readiness
          </h4>
        </div>
        <span className="text-xs font-bold text-[#76558F] bg-[#EAE1F1] px-2.5 py-1 rounded-full border border-[#D5C6E2]">
          82% Bank Ready
        </span>
      </div>

      {/* Checklist */}
      <div className="space-y-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#776F77] block">
          This Week’s Action Checklist
        </span>
        <div className="p-2 rounded-xl bg-[#FFFCF7] border border-[#E2D7C9] flex items-center gap-2 text-xs">
          <div className="w-4 h-4 rounded bg-emerald-500 text-white flex items-center justify-center shrink-0">
            <Check size={11} />
          </div>
          <span className="text-[#302438] line-through text-[#776F77]">
            Maintain revolving card utilization under 30%
          </span>
        </div>
        <div className="p-2 rounded-xl bg-[#FFFCF7] border border-[#E2D7C9] flex items-center gap-2 text-xs">
          <div className="w-4 h-4 rounded bg-emerald-500 text-white flex items-center justify-center shrink-0">
            <Check size={11} />
          </div>
          <span className="text-[#302438] line-through text-[#776F77]">
            Schedule HDFC Personal Loan reminder 4 days before May 15
          </span>
        </div>
        <div className="p-2 rounded-xl bg-[#FFFCF7] border border-[#E2D7C9] flex items-center gap-2 text-xs">
          <div className="w-4 h-4 rounded border border-[#76558F] flex items-center justify-center shrink-0" />
          <span className="text-[#302438] font-medium">
            Review upcoming statements for bureau reporting discrepancies
          </span>
        </div>
      </div>

      {/* Trajectory */}
      <div className="p-3 rounded-xl bg-[#FFFCF7] border border-[#E2D7C9] flex items-center justify-between">
        <div>
          <span className="text-[10px] text-[#776F77] block">6-Month Score Trajectory</span>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-sm font-black text-[#302438]">742</span>
            <span className="text-xs text-[#76558F] font-bold">→</span>
            <span className="text-sm font-black text-emerald-700">787 (+45 pts)</span>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[10px] text-[#776F77] block">Home Loan Readiness</span>
          <span className="text-xs font-bold text-emerald-800">Prime Rates Tier</span>
        </div>
      </div>

      <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center text-xs font-semibold text-emerald-900">
        You are on track to unlock pre-approved prime loan offers within 90 days.
      </div>
    </div>
  );
}
