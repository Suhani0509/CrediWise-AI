"use client";

import Link from "next/link";
import React, { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { navbarLinks } from "@/constants";
import { MobileMenu } from "./MobileMenu";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Sparkles,
  ArrowRight,
  Play,
} from "lucide-react";
import { useProductTour } from "@/context/ProductTourContext";

export const Navbar: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { user, displayName, displayEmail, initials, signOut } = useAuth();
  const { openTour } = useProductTour();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
      }
    }

    if (profileOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [profileOpen]);

  async function handleLogout() {
    setProfileOpen(false);
    await signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 transition-all duration-300">
      <nav
        className={`w-full flex items-center justify-between px-6 md:px-12 py-3.5 transition-all duration-300 ${
          scrolled
            ? "bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E8E0F0] shadow-sm"
            : "bg-[#FAF8F5]/80 backdrop-blur-sm border-b border-transparent"
        }`}
      >
        {/* Logo */}
        <Link
          href={user ? "/dashboard" : "/"}
          className="group flex items-center gap-3"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-700 text-white font-black text-sm shadow-sm transition-transform group-hover:scale-105">
            C
          </div>

          <div className="flex flex-col">
            <span className="text-base font-bold text-[#1C1028] tracking-tight">
              CrediWise <span className="text-violet-700">AI</span>
            </span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#7A6E8A] font-semibold">
              Credit OS
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <ul className="hidden md:flex items-center gap-8">
          {navbarLinks.map((link) => (
            <li key={link.id}>
              <a
                href={link.href}
                className="text-sm font-medium text-[#4A4458] hover:text-violet-700 transition-colors"
              >
                {link.title}
              </a>
            </li>
          ))}
        </ul>

        {/* Desktop Auth Controls */}
        <div className="hidden md:flex items-center gap-3">
          <button
            type="button"
            onClick={() => openTour(1)}
            className="h-10 px-3.5 flex items-center justify-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50/80 hover:bg-violet-100 text-xs font-bold text-violet-700 transition-colors shadow-2xs cursor-pointer"
          >
            <Play size={12} className="fill-violet-700 text-violet-700" />
            <span>Take a Tour</span>
          </button>

          {!user ? (
            <>
              <Link
                href="/login"
                className="h-10 px-4 flex items-center justify-center rounded-lg border border-[#D6CDE6] bg-white text-sm font-semibold text-[#1C1028] hover:bg-[#F3EFF9] hover:border-violet-300 transition-colors"
              >
                Sign In
              </Link>

              <Link
                href="/signup"
                className="h-10 px-5 flex items-center justify-center rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-semibold transition-colors shadow-sm shadow-violet-200"
              >
                Get Started
              </Link>
            </>
          ) : (
            <div className="flex items-center gap-3 relative" ref={profileMenuRef}>
              <Link
                href="/dashboard"
                className="h-9 px-4 flex items-center justify-center gap-2 rounded-lg bg-violet-50 border border-violet-200 text-xs font-semibold text-violet-700 hover:bg-violet-100 transition-colors"
              >
                <LayoutDashboard size={14} />
                <span>Dashboard</span>
              </Link>

              <button
                onClick={() => setProfileOpen((prev) => !prev)}
                className="flex items-center gap-2.5 py-1 pl-1 pr-3 rounded-full border border-[#E8E0F0] bg-white hover:border-violet-300 transition-all cursor-pointer"
              >
                <div className="w-7 h-7 rounded-full bg-violet-700 flex items-center justify-center text-xs font-bold text-white">
                  {initials}
                </div>
                <span className="text-xs font-semibold text-[#1C1028] max-w-[100px] truncate">
                  {displayName}
                </span>
                <ChevronDown
                  size={14}
                  className={`text-[#7A6E8A] transition-transform duration-200 ${
                    profileOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-12 w-64 rounded-xl border border-[#E8E0F0] bg-white p-2 shadow-lg shadow-violet-100/80 z-50"
                  >
                    <div className="p-3 rounded-lg bg-[#FAF8F5] mb-2 border border-[#F0EBF8]">
                      <p className="text-xs font-bold text-[#1C1028] truncate">{displayName}</p>
                      <p className="text-[11px] text-[#7A6E8A] truncate">{displayEmail}</p>
                    </div>

                    <div className="space-y-1">
                      <Link
                        href="/dashboard"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#4A4458] hover:bg-violet-50 hover:text-violet-700 transition-colors"
                      >
                        <LayoutDashboard size={14} className="text-violet-600" />
                        <span>Financial Dashboard</span>
                      </Link>

                      <Link
                        href="/onboarding"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#4A4458] hover:bg-violet-50 hover:text-violet-700 transition-colors"
                      >
                        <Sparkles size={14} className="text-violet-600" />
                        <span>Edit Financial Profile</span>
                      </Link>
                    </div>

                    <div className="my-1 border-t border-[#F0EBF8]" />

                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <LogOut size={14} />
                        <span>Sign Out</span>
                      </span>
                      <ArrowRight size={12} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Mobile menu */}
        <MobileMenu />
      </nav>
    </header>
  );
};
