"use client";

import { Sparkles, Calendar, RotateCcw, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { resolveDisplayName } from "@/lib/user/userName";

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

  // Strictly resolve a valid human name, avoiding student IDs/roll numbers/UUIDs
  const validHumanName = resolveDisplayName(name, displayName);
  const resolvedName = validHumanName || "Member";

  const initials = validHumanName
    ? validHumanName
        .split(/\s+/)
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "CW";

  const handleLogout = async () => {
    await signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <header className="w-full border-b border-[#E2D7C9] bg-[#F3EDE3]/95 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl bg-[#76558F] flex items-center justify-center shadow-xs text-white font-bold text-sm transition-transform group-hover:scale-105">
            <Sparkles size={16} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-[#302438] tracking-tight">
                CrediWise <span className="text-[#76558F]">AI</span>
              </span>
              <span className="hidden sm:inline-block text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EAE1F1] text-[#76558F] border border-[#E2D7C9]">
                Dashboard
              </span>
            </div>
            <span className="block text-[10px] text-[#776F77] font-medium">
              Financial Operating System
            </span>
          </div>
        </Link>

        {/* Right Actions & Profile */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF6EF] border border-[#E2D7C9] text-[#776F77] text-xs font-medium">
            <Calendar size={13} className="text-[#776F77]" />
            <span>{today}</span>
          </div>

          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#EAE1F1] border border-[#E2D7C9] text-[#76558F] text-xs font-semibold">
            <div className="w-1.5 h-1.5 rounded-full bg-[#76558F] animate-pulse" />
            <span>Live Analysis</span>
          </div>

          <button
            onClick={() => router.push("/onboarding")}
            className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#E2D7C9] bg-[#FAF6EF] hover:bg-[#EAE0D3] text-xs font-semibold text-[#302438] transition-colors shadow-xs"
          >
            <RotateCcw size={13} className="text-[#76558F]" />
            <span>Update Profile</span>
          </button>

          {/* User badge with Proof of Authentication */}
          <div className="flex items-center gap-2.5 pl-2 border-l border-[#E2D7C9]">
            <div className="relative">
              <div className="w-8 h-8 rounded-full bg-[#76558F] flex items-center justify-center text-xs font-bold text-white shadow-xs">
                {initials}
              </div>
              <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-600 border border-[#FAF6EF]" />
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-bold text-[#302438] leading-tight truncate max-w-[130px]">
                {resolvedName}
              </p>
              <p className="text-[10px] text-[#776F77] leading-tight truncate max-w-[130px]">
                {displayEmail || (user?.email ?? "Verified Member")}
              </p>
            </div>
          </div>

          {/* Logout */}
          <button
            onClick={handleLogout}
            title="Log out of CrediWise"
            className="flex items-center gap-1.5 py-1.5 px-2.5 rounded-lg text-[#776F77] hover:text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors text-xs font-medium cursor-pointer"
          >
            <LogOut size={15} />
            <span className="hidden md:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
