"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { navbarLinks } from "@/constants";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { LayoutDashboard, Sparkles, LogOut, ShieldCheck } from "lucide-react";

export const MobileMenu: React.FC = () => {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { user, displayName, displayEmail, initials, signOut } = useAuth();

  const handleLogout = async () => {
    setOpen(false);
    await signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="md:hidden">
      {/* Hamburger Toggle */}
      <button
        onClick={() => setOpen(!open)}
        className="relative z-50 flex flex-col items-center justify-center w-10 h-10 gap-1.5 focus:outline-none cursor-pointer"
        aria-label="Toggle menu"
      >
        <span
          className={`block w-5 h-0.5 bg-white transition-all duration-300 ${
            open ? "rotate-45 translate-y-2" : ""
          }`}
        />
        <span
          className={`block w-5 h-0.5 bg-white transition-all duration-300 ${
            open ? "opacity-0" : ""
          }`}
        />
        <span
          className={`block w-5 h-0.5 bg-white transition-all duration-300 ${
            open ? "-rotate-45 -translate-y-2" : ""
          }`}
        />
      </button>

      {/* Slide/Fade Overlay */}
      {open && (
        <div className="fixed inset-0 z-40 bg-[#050816]/98 backdrop-blur-3xl flex flex-col justify-between p-6 pt-24 overflow-y-auto">
          {/* Main Links */}
          <div className="flex flex-col items-center gap-6">
            <ul className="flex flex-col items-center gap-5 w-full">
              {navbarLinks.map((link) => (
                <li key={link.id} className="w-full text-center">
                  <a
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="block text-xl font-medium text-zinc-300 hover:text-white transition-colors py-2"
                  >
                    {link.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Auth Section / Proof */}
          <div className="w-full max-w-sm mx-auto my-6 pt-6 border-t border-white/[0.08]">
            {user ? (
              <div className="space-y-4">
                {/* User Info Capsule */}
                <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center gap-3.5">
                  <div className="relative shrink-0">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-violet-600 to-fuchsia-600 flex items-center justify-center text-sm font-bold text-white shadow-lg shadow-violet-500/30">
                      {initials}
                    </div>
                    <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#050816]" />
                  </div>
                  <div className="overflow-hidden">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-white truncate">
                        {displayName}
                      </p>
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                        LIVE
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 truncate">
                      {displayEmail}
                    </p>
                  </div>
                </div>

                {/* Authenticated Links */}
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/dashboard"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl bg-violet-600/20 border border-violet-500/30 text-xs font-semibold text-violet-300 hover:bg-violet-600/30 transition-colors"
                  >
                    <LayoutDashboard size={14} />
                    <span>Dashboard</span>
                  </Link>

                  <Link
                    href="/onboarding"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl bg-white/[0.05] border border-white/[0.1] text-xs font-semibold text-zinc-200 hover:bg-white/[0.1] transition-colors"
                  >
                    <Sparkles size={14} className="text-fuchsia-400" />
                    <span>Onboarding</span>
                  </Link>
                </div>

                {/* Sign Out */}
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-rose-500/15 border border-rose-500/25 text-xs font-semibold text-rose-300 hover:bg-rose-500/25 transition-colors cursor-pointer"
                >
                  <LogOut size={15} />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <Link href="/login" onClick={() => setOpen(false)} className="w-full">
                  <Button
                    variant="outline"
                    className="w-full h-12 rounded-2xl border border-white/10 bg-white/5 text-sm font-semibold text-white"
                  >
                    Sign In
                  </Button>
                </Link>
                <Link href="/signup" onClick={() => setOpen(false)} className="w-full">
                  <Button className="w-full h-12 rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 text-sm font-semibold text-white shadow-lg shadow-violet-600/30">
                    Get Started Free
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
