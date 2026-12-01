"use client";

import Link from "next/link";
import { ArrowRight, ChevronDown, Play } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useProductTour } from "@/context/ProductTourContext";

export function LandingHero() {
  const { user } = useAuth();
  const { openTour } = useProductTour();

  const scrollToFeatures = () => {
    document.getElementById("features")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="hero"
      className="relative w-full min-h-screen flex items-center bg-[#FAF8F5] pt-20 pb-16 px-6 md:px-12 lg:px-20 overflow-hidden"
    >
      {/* Subtle background texture */}
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(circle at 70% 40%, rgba(109,40,217,0.06) 0%, transparent 55%), radial-gradient(circle at 20% 80%, rgba(109,40,217,0.04) 0%, transparent 45%)",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">

        {/* ── Left column: copy ── */}
        <div className="flex flex-col gap-7">

          {/* Category label */}
          <div className="inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-full border border-violet-200 bg-violet-50 text-violet-700 text-xs font-semibold tracking-wide uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-pulse" />
            AI-Powered Credit Intelligence
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight text-[#1C1028] tracking-tight">
            Understand and improve{" "}
            <span className="text-violet-700">your credit health</span>{" "}
            with personalised AI guidance.
          </h1>

          {/* Supporting paragraph */}
          <p className="text-lg text-[#4A4458] leading-relaxed max-w-lg">
            CrediWise analyses your financial profile, provides an estimated
            credit health score, identifies risks, and surfaces actionable
            recommendations — with an AI agent that waits for your approval
            before suggesting any financial step.
          </p>

          {/* Disclaimer */}
          <p className="text-xs text-[#7A6E8A] border-l-2 border-violet-200 pl-3 leading-relaxed max-w-md">
            Credit scores displayed by CrediWise are <strong>estimates
            derived from self-reported data</strong>, not official scores
            from CIBIL, Experian, Equifax, or CRIF.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-3 mt-1">
            <Link
              href={user ? "/dashboard" : "/signup"}
              className="inline-flex items-center justify-center gap-2 h-12 px-7 rounded-lg bg-violet-700 hover:bg-violet-800 text-white font-semibold text-sm transition-colors shadow-sm shadow-violet-200"
            >
              {user ? "Go to Dashboard" : "Create Free Account"}
              <ArrowRight size={16} />
            </Link>

            <button
              type="button"
              onClick={() => openTour(1)}
              className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg border border-violet-200 bg-violet-50 hover:bg-violet-100 text-violet-700 font-bold text-sm transition-colors shadow-2xs cursor-pointer"
            >
              <Play size={14} className="fill-violet-700 text-violet-700" />
              <span>Take a Tour</span>
            </button>

            <button
              onClick={scrollToFeatures}
              className="inline-flex items-center justify-center gap-2 h-12 px-7 rounded-lg border border-[#D6CDE6] bg-white hover:bg-[#F3EFF9] text-[#1C1028] font-semibold text-sm transition-colors"
            >
              Explore Features
              <ChevronDown size={16} className="text-violet-500" />
            </button>
          </div>

          {/* Lightweight social proof — real, verifiable */}
          <p className="text-xs text-[#9A8FAA] mt-1">
            Free to use · No credit card required · Your data stays private
          </p>
        </div>

        {/* ── Right column: product preview ── */}
        <div className="hidden lg:flex flex-col gap-4">
          {/* Dashboard card mock — built with real UI metrics */}
          <div className="rounded-2xl border border-[#E8E0F0] bg-white shadow-lg shadow-violet-100/60 overflow-hidden">
            {/* Card header */}
            <div className="px-6 pt-5 pb-4 border-b border-[#F0EBF8] flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-violet-600 uppercase tracking-wider mb-0.5">
                  Credit Health Overview
                </p>
                <p className="text-sm text-[#4A4458]">Based on your financial profile</p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Analysis
              </span>
            </div>

            {/* Score display */}
            <div className="px-6 py-5 flex items-center gap-6">
              <div className="flex flex-col items-center justify-center w-24 h-24 rounded-full border-4 border-violet-100 bg-violet-50 shrink-0">
                <span className="text-2xl font-black text-violet-700">742</span>
                <span className="text-[10px] font-semibold text-violet-400 uppercase tracking-wider">Est. CIBIL</span>
              </div>
              <div className="flex flex-col gap-2 flex-1">
                <MetricRow label="Credit Utilization" value="28%" status="good" />
                <MetricRow label="Payment History" value="97%" status="good" />
                <MetricRow label="Active Enquiries" value="2" status="warn" />
                <MetricRow label="Loan Readiness" value="81%" status="good" />
              </div>
            </div>

            {/* AI recommendation strip */}
            <div className="mx-4 mb-4 px-4 py-3 rounded-xl bg-[#F5F0FD] border border-violet-100 flex items-start gap-3">
              <div className="w-6 h-6 rounded-lg bg-violet-700 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-white text-[11px] font-bold">AI</span>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#1C1028] mb-0.5">Priority recommendation</p>
                <p className="text-xs text-[#4A4458] leading-relaxed">
                  Reducing your outstanding balance below ₹35,000 could add an estimated +40 to +55 points.
                </p>
              </div>
            </div>
          </div>

          {/* Two smaller stat cards */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#E8E0F0] bg-white px-5 py-4 shadow-sm">
              <p className="text-xs text-[#7A6E8A] mb-1">Loan Eligibility</p>
              <p className="text-xl font-bold text-[#1C1028]">₹8.2 L</p>
              <p className="text-xs text-emerald-600 font-medium mt-0.5">Personal · Estimated</p>
            </div>
            <div className="rounded-xl border border-[#E8E0F0] bg-white px-5 py-4 shadow-sm">
              <p className="text-xs text-[#7A6E8A] mb-1">Score Trajectory</p>
              <p className="text-xl font-bold text-[#1C1028]">+45 pts</p>
              <p className="text-xs text-violet-600 font-medium mt-0.5">Projected in 90 days</p>
            </div>
          </div>

          <p className="text-center text-[11px] text-[#9A8FAA]">
            Figures shown are illustrative estimates, not bureau-verified scores.
          </p>
        </div>
      </div>
    </section>
  );
}

function MetricRow({
  label,
  value,
  status,
}: {
  label: string;
  value: string;
  status: "good" | "warn" | "bad";
}) {
  const color =
    status === "good"
      ? "text-emerald-600"
      : status === "warn"
      ? "text-amber-600"
      : "text-red-600";
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-[#4A4458]">{label}</span>
      <span className={`text-xs font-semibold ${color}`}>{value}</span>
    </div>
  );
}
