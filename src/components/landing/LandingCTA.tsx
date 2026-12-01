"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export function LandingCTA() {
  const { user } = useAuth();

  return (
    <section className="w-full bg-[#1C1028] text-white py-24 px-6 md:px-12 lg:px-20 relative overflow-hidden">
      {/* Subtle background glow */}
      <div
        className="absolute inset-0 pointer-events-none opacity-30"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 50%, rgba(139,92,246,0.15) 0%, transparent 60%)",
        }}
      />

      <div className="relative z-10 max-w-4xl mx-auto text-center flex flex-col items-center gap-8">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-violet-400/20 bg-violet-400/10 text-violet-300 text-xs font-semibold uppercase tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
          Get Started In Minutes
        </div>

        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight">
          Take control of your financial reputation with CrediWise AI
        </h2>

        <p className="max-w-2xl text-base text-[#B8A9CC] leading-relaxed">
          Access your personalized dashboard, review credit health factors, test affordability
          scenarios, and get AI-assisted roadmaps with zero pressure and complete privacy.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4 mt-2">
          <Link
            href={user ? "/dashboard" : "/signup"}
            className="inline-flex items-center justify-center gap-2 h-13 px-8 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold text-sm transition-all shadow-lg shadow-violet-900/40"
          >
            <span>{user ? "Open Your Dashboard" : "Create Your Free Account"}</span>
            <ArrowRight size={16} />
          </Link>

          {!user && (
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 h-13 px-8 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-zinc-200 font-semibold text-sm transition-all"
            >
              <span>Sign In to Existing Account</span>
            </Link>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 pt-6 border-t border-white/[0.08] text-xs text-[#9A8FAA]">
          <span className="flex items-center gap-1.5">
            <Check size={14} className="text-emerald-400" /> Free to use
          </span>
          <span className="flex items-center gap-1.5">
            <Check size={14} className="text-emerald-400" /> No credit card required
          </span>
          <span className="flex items-center gap-1.5">
            <Check size={14} className="text-emerald-400" /> Self-reported estimate transparency
          </span>
          <span className="flex items-center gap-1.5">
            <Check size={14} className="text-emerald-400" /> Human approval safeguards
          </span>
        </div>
      </div>
    </section>
  );
}
