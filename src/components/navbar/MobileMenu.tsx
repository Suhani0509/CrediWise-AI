"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { navbarLinks } from "@/constants";
import { useAuth } from "@/hooks/useAuth";
import { LayoutDashboard, Sparkles, LogOut, Play } from "lucide-react";
import { useProductTour } from "@/context/ProductTourContext";

export const MobileMenu: React.FC = () => {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { user, displayName, displayEmail, initials, signOut } = useAuth();
  const { openTour } = useProductTour();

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
          className={`block w-5 h-0.5 bg-[#1C1028] transition-all duration-300 ${
            open ? "rotate-45 translate-y-2" : ""
          }`}
        />
        <span
          className={`block w-5 h-0.5 bg-[#1C1028] transition-all duration-300 ${
            open ? "opacity-0" : ""
          }`}
        />
        <span
          className={`block w-5 h-0.5 bg-[#1C1028] transition-all duration-300 ${
            open ? "-rotate-45 -translate-y-2" : ""
          }`}
        />
      </button>

      {/* Slide/Fade Overlay */}
      {open && (
        <div className="fixed inset-0 z-40 bg-[#FAF8F5] flex flex-col justify-between p-6 pt-24 overflow-y-auto">
          {/* Main Links */}
          <div className="flex flex-col gap-6">
            <span className="text-xs uppercase tracking-widest text-[#7A6E8A] font-bold">
              Navigation
            </span>
            <ul className="flex flex-col gap-4">
              {navbarLinks.map((link) => (
                <li key={link.id}>
                  <a
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="block text-xl font-bold text-[#1C1028] hover:text-violet-700 transition-colors py-1"
                  >
                    {link.title}
                  </a>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                openTour(1);
              }}
              className="mt-2 w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-violet-200 bg-violet-50 hover:bg-violet-100 text-violet-700 text-sm font-bold shadow-2xs transition-colors cursor-pointer"
            >
              <Play size={14} className="fill-violet-700 text-violet-700" />
              <span>Take a Tour</span>
            </button>
          </div>

          {/* Auth Section */}
          <div className="w-full my-6 pt-6 border-t border-[#E8E0F0]">
            {user ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-white border border-[#E8E0F0] flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-violet-700 flex items-center justify-center text-sm font-bold text-white shrink-0">
                    {initials}
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-sm font-bold text-[#1C1028] truncate">{displayName}</p>
                    <p className="text-xs text-[#7A6E8A] truncate">{displayEmail}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href="/dashboard"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-center gap-2 py-3 rounded-lg bg-violet-700 text-white text-xs font-semibold"
                  >
                    <LayoutDashboard size={14} />
                    <span>Dashboard</span>
                  </Link>

                  <Link
                    href="/onboarding"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-center gap-2 py-3 rounded-lg border border-[#D6CDE6] bg-white text-xs font-semibold text-[#1C1028]"
                  >
                    <Sparkles size={14} />
                    <span>Profile</span>
                  </Link>
                </div>

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer"
                >
                  <LogOut size={14} />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="w-full h-12 flex items-center justify-center rounded-lg border border-[#D6CDE6] bg-white text-sm font-semibold text-[#1C1028]"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setOpen(false)}
                  className="w-full h-12 flex items-center justify-center rounded-lg bg-violet-700 text-sm font-semibold text-white shadow-sm"
                >
                  Create Free Account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
