"use client";

import { motion } from "framer-motion";
import { Sparkles, Calendar, RotateCcw, LogOut, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

interface DashboardHeaderProps {
  name: string;
  healthScore: number;
  trend: number;
  loanReadiness: number;
}

export function DashboardHeader({ name }: DashboardHeaderProps) {
  const router = useRouter();
  const { user, displayName, displayEmail, signOut } = useAuth();

  const today = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const resolvedName = name && name !== "User" ? name : displayName;

  const initials = resolvedName
    ? resolvedName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "U";

  const handleLogout = async () => {
    await signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <header className="w-full border-b border-white/[0.06] bg-[#070913]/90 backdrop-blur-2xl sticky top-0 z-50">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 via-purple-600 to-fuchsia-600 flex items-center justify-center shadow-lg shadow-purple-500/25 group-hover:scale-105 transition-transform">
            <Sparkles size={17} className="text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-black tracking-wider text-white uppercase font-heading">
                CrediWise{" "}
                <span className="bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
                  AI
                </span>
              </span>
              <span className="hidden sm:inline-block text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-300 border border-violet-500/20">
                Dashboard
              </span>
            </div>
            <span className="block text-[10px] text-zinc-400 font-medium">
              Financial Operating System
            </span>
          </div>
        </Link>

        {/* Right Actions & Profile */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.06] text-zinc-400 text-xs">
            <Calendar size={13} className="text-zinc-500" />
            <span>{today}</span>
          </div>

          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Live Analysis</span>
          </div>

          <button
            onClick={() => router.push("/onboarding")}
            className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-zinc-200 transition-all cursor-pointer shadow-sm"
          >
            <RotateCcw size={13} className="text-violet-400" />
            <span>Update Profile</span>
          </button>

          {/* User badge with Proof of Authentication */}
          <div className="flex items-center gap-2.5 pl-2 border-l border-white/[0.08]">
            <div className="relative">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 flex items-center justify-center text-xs font-bold text-white shadow-md shadow-violet-500/20">
                {initials}
              </div>
              <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 border border-[#070913]" />
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-bold text-white leading-tight truncate max-w-[130px]">
                {resolvedName}
              </p>
              <p className="text-[10px] text-zinc-400 leading-tight truncate max-w-[130px]">
                {displayEmail || (user?.email ?? "Verified Member")}
              </p>
            </div>
          </div>

          {/* Logout */}
          <button
            onClick={handleLogout}
            title="Log out of CrediWise"
            className="flex items-center gap-1.5 py-1.5 px-2.5 rounded-xl text-zinc-400 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all cursor-pointer text-xs font-medium"
          >
            <LogOut size={15} />
            <span className="hidden md:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
