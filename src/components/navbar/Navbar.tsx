"use client";

import Link from "next/link";
import React, { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { navbarLinks } from "@/constants";
import { Button } from "@/components/ui/button";
import { MobileMenu } from "./MobileMenu";
import { useMagnetic } from "@/hooks/useMagnetic";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Sparkles,
  ShieldCheck,
  User,
  ArrowRight,
} from "lucide-react";

export const Navbar: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const magnetic = useMagnetic<HTMLDivElement>();
  const router = useRouter();

  const { user, displayName, displayEmail, initials, signOut } = useAuth();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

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
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.8,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="fixed top-0 left-0 right-0 z-50"
    >
      <nav
        className={`
          w-full
          flex
          items-center
          justify-between
          px-6
          py-4
          premium-transition
          ${
            scrolled
              ? `
                border-b
                border-white/[0.08]
                bg-[#050816]/85
                backdrop-blur-2xl
                shadow-[0_4px_30px_rgba(0,0,0,0.45)]
              `
              : `
                border-b
                border-transparent
                bg-transparent
              `
          }
        `}
      >
        {/* Logo */}
        <Link
          href={user ? "/dashboard" : "/"}
          className="group flex items-center gap-3"
        >
          <div
            className="
              flex
              h-10
              w-10
              items-center
              justify-center
              rounded-xl
              bg-gradient-to-br
              from-violet-500
              via-purple-500
              to-fuchsia-500
              text-white
              font-bold
              glow-button
              premium-transition
              group-hover:rotate-6
              group-hover:scale-110
            "
          >
            C
          </div>

          <div className="flex flex-col">
            <span className="text-lg font-semibold text-white tracking-tight">
              CrediWise AI
            </span>

            <span className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">
              Financial OS
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <ul className="hidden md:flex items-center gap-10">
          {navbarLinks.map((link) => (
            <li key={link.id}>
              <Link
                href={link.href}
                className="
                  group
                  relative
                  text-sm
                  text-zinc-400
                  premium-transition
                  hover:text-white
                "
              >
                {link.title}

                <span
                  className="
                    absolute
                    left-0
                    -bottom-1
                    h-px
                    w-0
                    bg-gradient-to-r
                    from-violet-500
                    to-fuchsia-500
                    premium-transition
                    group-hover:w-full
                  "
                />
              </Link>
            </li>
          ))}
        </ul>

        {/* Desktop Auth Controls */}
        <div className="hidden md:flex items-center gap-3">
          {!user ? (
            <>
              <Link href="/login">
                <Button
                  variant="outline"
                  className="
                    h-10
                    rounded-full
                    border
                    border-white/10
                    bg-white/[0.04]
                    px-5
                    text-sm
                    font-medium
                    text-zinc-300
                    backdrop-blur-xl
                    premium-transition
                    hover:bg-white/[0.08]
                    hover:text-white
                    hover:border-white/20
                  "
                >
                  Sign In
                </Button>
              </Link>

              <div
                ref={magnetic.ref}
                onMouseMove={magnetic.handleMouseMove}
                onMouseLeave={magnetic.handleMouseLeave}
              >
                <Link href="/signup">
                  <Button
                    className="
                      h-10
                      rounded-full
                      bg-gradient-to-r
                      from-violet-600
                      via-purple-600
                      to-fuchsia-600
                      px-6
                      text-sm
                      font-medium
                      text-white
                      glow-button
                      premium-transition
                      hover:scale-[1.03]
                      hover:shadow-[0_0_60px_rgba(168,85,247,0.45)]
                    "
                  >
                    Get Started
                  </Button>
                </Link>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3 relative" ref={profileMenuRef}>
              {/* Quick Dashboard Link */}
              <Link href="/dashboard">
                <Button
                  variant="outline"
                  className="
                    h-10
                    rounded-full
                    border
                    border-violet-500/30
                    bg-violet-500/10
                    px-4
                    text-xs
                    font-semibold
                    text-violet-300
                    hover:bg-violet-500/20
                    hover:text-white
                    gap-2
                    transition-all
                  "
                >
                  <LayoutDashboard size={14} />
                  <span>Dashboard</span>
                </Button>
              </Link>

              {/* Profile Capsule & Proof of Login */}
              <button
                onClick={() => setProfileOpen((prev) => !prev)}
                className="
                  flex
                  items-center
                  gap-2.5
                  py-1.5
                  pl-1.5
                  pr-3.5
                  rounded-full
                  border
                  border-white/[0.1]
                  bg-white/[0.05]
                  hover:bg-white/[0.09]
                  hover:border-violet-500/30
                  transition-all
                  cursor-pointer
                  group
                "
              >
                {/* Avatar with Active Online Status */}
                <div className="relative">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-violet-600 to-fuchsia-600 flex items-center justify-center text-xs font-bold text-white shadow-md shadow-violet-500/25">
                    {initials}
                  </div>
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#050816] shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                </div>

                {/* User info snippet */}
                <div className="text-left hidden lg:block">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-white truncate max-w-[110px]">
                      {displayName}
                    </span>
                    <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      LIVE
                    </span>
                  </div>
                  <span className="text-[10px] text-zinc-400 block truncate max-w-[120px]">
                    {displayEmail}
                  </span>
                </div>

                <ChevronDown
                  size={14}
                  className={`text-zinc-400 group-hover:text-white transition-transform duration-200 ${
                    profileOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* Dropdown Menu */}
              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="
                      absolute
                      right-0
                      top-12
                      w-72
                      rounded-2xl
                      border
                      border-white/[0.1]
                      bg-[#090b1c]/95
                      backdrop-blur-3xl
                      p-2.5
                      shadow-[0_20px_60px_rgba(0,0,0,0.6)]
                      z-50
                    "
                  >
                    {/* User Proof Card Header */}
                    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.05] mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-violet-600 to-fuchsia-600 flex items-center justify-center text-sm font-bold text-white shadow-lg shadow-violet-500/30 shrink-0">
                          {initials}
                        </div>
                        <div className="overflow-hidden">
                          <p className="text-sm font-bold text-white truncate">
                            {displayName}
                          </p>
                          <p className="text-xs text-zinc-400 truncate">
                            {displayEmail}
                          </p>
                        </div>
                      </div>

                      {/* Verified Badge */}
                      <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          Authenticated Session
                        </span>
                        <span className="text-zinc-500 font-mono text-[10px]">
                          {user.id.slice(0, 8)}...
                        </span>
                      </div>
                    </div>

                    {/* Navigation Items */}
                    <div className="space-y-1">
                      <Link
                        href="/dashboard"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors"
                      >
                        <LayoutDashboard size={15} className="text-violet-400" />
                        <span>Financial Dashboard</span>
                      </Link>

                      <Link
                        href="/onboarding"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors"
                      >
                        <Sparkles size={15} className="text-fuchsia-400" />
                        <span>Update Financial Profile</span>
                      </Link>

                      <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-400">
                        <ShieldCheck size={15} className="text-emerald-400" />
                        <span>256-Bit SSL Encrypted</span>
                      </div>
                    </div>

                    <div className="my-1.5 border-t border-white/[0.06]" />

                    {/* Sign Out Button */}
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:text-white hover:bg-rose-500/20 border border-transparent hover:border-rose-500/30 transition-all cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <LogOut size={15} />
                        <span>Sign Out of CrediWise</span>
                      </span>
                      <ArrowRight size={13} className="opacity-70" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Mobile */}
        <MobileMenu />
      </nav>
    </motion.header>
  );
};