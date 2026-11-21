"use client";

import { useEffect, useState } from "react";

import { DashboardHeader } from "./DashboardHeader";
import { DashboardGrid } from "./DashboardGrid";

import { useRouter } from "next/navigation";
import { getProfile } from "@/services/profile/profile";
import {
  getDashboardData,
  type DashboardData,
} from "@/services/dashboard/dashboard";

export function CreditDashboard() {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      // 1. Check if user has provided required financial data
      const profile = await getProfile();
      if (!profile || !profile.onboarding_completed) {
        // Required data not yet filled! Redirect to onboarding first
        router.push("/onboarding");
        return;
      }

      // 2. Load dashboard data
      const data = await getDashboardData();
      setDashboard(data);
      setLoading(false);
    }

    loadDashboard();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050816] flex flex-col items-center justify-center text-white gap-4">
        <div className="w-10 h-10 border-2 border-violet-500/20 border-t-violet-500 rounded-full animate-spin" />
        <p className="text-sm text-zinc-400 font-medium tracking-wide animate-pulse">
          Loading Financial Operating System...
        </p>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="min-h-screen bg-[#050816] flex flex-col items-center justify-center px-4 text-center">
        <div className="max-w-md w-full p-8 rounded-3xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-2xl shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mx-auto mb-4 text-violet-400">
            <span className="text-xl">⚠️</span>
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Session Required</h2>
          <p className="text-sm text-zinc-400 mb-6">
            Please sign in to access your real-time financial intelligence dashboard.
          </p>
          <a
            href="/login"
            className="inline-flex items-center justify-center w-full py-3 px-6 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-semibold text-sm shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 transition-all"
          >
            Sign In to CrediWise AI
          </a>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#09090F] relative overflow-x-hidden text-white font-sans antialiased">
      {/* Sleek Aurora/Orbs background */}
      <div
        className="fixed inset-0 pointer-events-none z-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(circle at 10% 20%, rgba(124,58,237,0.06) 0%, transparent 40%), radial-gradient(circle at 90% 80%, rgba(217,70,239,0.06) 0%, transparent 40%)",
        }}
      />

      <div className="relative z-10 flex flex-col min-h-screen justify-between">
        <div>
          <DashboardHeader
            name={dashboard.name}
            healthScore={dashboard.healthScore}
            loanReadiness={dashboard.loanReadiness}
            trend={dashboard.trend}
          />

          <DashboardGrid dashboard={dashboard} />
        </div>

        <footer className="relative z-10 border-t border-white/[0.04] px-8 py-8 mt-12 bg-white/[0.01]">
          <div className="w-full max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="text-sm font-black tracking-widest text-white uppercase">
              CrediWise <span className="bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">AI</span>
            </span>

            <p className="text-xs text-zinc-500 font-medium">
              AI Financial Operating System · © 2026 Suhani
            </p>

            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/5 border border-[#10B981]/15">
              <div className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
              <span className="text-[10px] text-[#10B981] font-bold uppercase tracking-wider">
                All systems operational
              </span>
            </div>
          </div>
        </footer>
      </div>
    </main>
  );
}