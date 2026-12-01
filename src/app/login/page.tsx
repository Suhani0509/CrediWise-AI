"use client";

import { useState, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
  Lock,
  Mail,
  ShieldCheck,
  CheckCircle2,
  TrendingUp,
  AlertCircle,
  Zap,
  ArrowLeft,
  X,
  UserCheck,
  LogOut,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

function LoginPageContent() {
  const {
    user,
    displayName,
    displayEmail,
    initials,
    signIn,
    signOut,
    resetPassword,
    signInWithOAuth,
  } = useAuth();

  const router = useRouter();
  const searchParams = useSearchParams();
  // Flow requirement: When logging into the window, first ask for required data (/onboarding), then proceed towards dashboard
  const explicitRedirect = searchParams.get("redirectTo");
  const urlError = searchParams.get("error");
  const defaultTarget = "/onboarding";
  const targetDestination = explicitRedirect || defaultTarget;

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(
    urlError
      ? urlError === "oauth_exchange_failed"
        ? "Google sign-in could not be completed. Please try again."
        : urlError
      : null
  );
  const [loading, setLoading] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);

  // Forgot password modal state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Quick Demo credentials
  const DEMO_EMAIL = "demo.crediwise@example.com";
  const DEMO_PASSWORD = "Password@123";

  async function handleDemoLogin() {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setError(null);
    setLoading(true);

    const { error: signInError } = await signIn(DEMO_EMAIL, DEMO_PASSWORD);

    if (signInError) {
      setError(signInError);
      setLoading(false);
      return;
    }

    setLoginSuccess(true);
    setTimeout(() => {
      router.push(targetDestination);
      router.refresh();
    }, 600);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);

    const { error: signInError } = await signIn(email, password);

    if (signInError) {
      setError(signInError);
      setLoading(false);
      return;
    }

    setLoginSuccess(true);
    setTimeout(() => {
      router.push(targetDestination);
      router.refresh();
    }, 600);
  }

  async function handleOAuth(provider: "google" | "github") {
    setError(null);
    const { error } = await signInWithOAuth(provider, explicitRedirect || undefined);
    if (error) {
      setError(error);
    }
  }

  async function handleForgotPasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!forgotEmail.trim()) return;

    setForgotLoading(true);
    setForgotMessage(null);

    const { error } = await resetPassword(forgotEmail);
    setForgotLoading(false);

    if (error) {
      setForgotMessage({ type: "error", text: error });
    } else {
      setForgotMessage({
        type: "success",
        text: "Password reset link sent! Please check your inbox.",
      });
    }
  }

  async function handleSignOutCurrent() {
    await signOut();
    setEmail("");
    setPassword("");
    setLoginSuccess(false);
  }

  return (
    <main className="min-h-screen bg-[#050816] flex items-center justify-center p-4 sm:p-6 lg:p-10 relative overflow-hidden font-sans">
      {/* Background Ambience & Lighting */}
      <div className="absolute -top-48 -left-48 w-[650px] h-[650px] rounded-full bg-violet-600/12 blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-48 -right-48 w-[600px] h-[600px] rounded-full bg-fuchsia-600/10 blur-[140px] pointer-events-none" />
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(circle, white 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      {/* Main Dual-Pane Container */}
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
        {/* Left Side: Product Showcase & Social Proof (Desktop Only) */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="hidden lg:flex lg:col-span-6 flex-col justify-between h-full pr-4"
        >
          {/* Top Brand Link */}
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400 hover:text-white transition-colors mb-8 group"
            >
              <ArrowLeft
                size={14}
                className="group-hover:-translate-x-1 transition-transform"
              />
              Back to Home
            </Link>

            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-semibold">
                <Sparkles size={13} className="text-violet-400" />
                <span>Next-Gen Financial Intelligence</span>
              </div>

              <h1 className="text-4xl font-extrabold text-white tracking-tight leading-[1.15]">
                Master your credit with{" "}
                <span className="bg-gradient-to-r from-violet-400 via-purple-300 to-fuchsia-400 bg-clip-text text-transparent">
                  autonomous AI.
                </span>
              </h1>

              <p className="text-sm text-zinc-400 leading-relaxed max-w-md">
                Continuous financial auditing, smart debt optimization, and
                personalized CIBIL simulations designed to make you loan-ready.
              </p>
            </div>

            {/* Interactive Preview Simulation Card */}
            <div className="mt-8 p-5 rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-xl shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-violet-500/10 rounded-full blur-2xl group-hover:bg-violet-500/20 transition-all" />

              <div className="flex items-center justify-between pb-3.5 border-b border-white/[0.06]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                    <TrendingUp size={16} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">
                      Live Score Projection
                    </p>
                    <p className="text-[10px] text-zinc-400">
                      Calculated across 4 credit bureaus
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-lg font-black text-white font-mono">
                    785
                  </span>
                  <span className="text-[11px] font-bold text-emerald-400 block">
                    +34 pts
                  </span>
                </div>
              </div>

              <div className="mt-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Loan Readiness Score</span>
                  <span className="text-violet-300 font-semibold font-mono">
                    94% (Prime Tier)
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                  <div className="w-[94%] h-full bg-gradient-to-r from-violet-500 to-fuchsia-500 rounded-full" />
                </div>
                <p className="text-[11px] text-zinc-400 pt-1">
                  💡 Recommendation: Clear ₹14,200 on card to reduce utilization below 28%.
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Trust & Encryption Seals */}
          <div className="pt-8 border-t border-white/[0.06] mt-8 flex items-center gap-6 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-emerald-400" />
              <span>256-Bit TLS Encryption</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-violet-400" />
              <span>Read-Only Audit Protection</span>
            </div>
          </div>
        </motion.div>

        {/* Right Side: Authentication Portal */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="w-full lg:col-span-6 max-w-md mx-auto"
        >
          {/* Card Wrapper */}
          <div className="relative rounded-3xl border border-white/[0.09] bg-[#080b1d]/85 backdrop-blur-3xl p-6 sm:p-8 shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-500/40 to-transparent rounded-t-3xl" />

            {/* Mobile Back Link */}
            <div className="lg:hidden mb-4">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
              >
                <ArrowLeft size={13} />
                Back to Home
              </Link>
            </div>

            {/* Header / Logo */}
            <div className="flex flex-col items-center text-center mb-6">
              <Link
                href="/"
                className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 via-purple-600 to-fuchsia-600 flex items-center justify-center shadow-[0_0_40px_rgba(139,92,246,0.45)] mb-3 group hover:scale-105 transition-transform"
              >
                <Sparkles size={22} className="text-white" />
              </Link>
              <h2 className="text-2xl font-black text-white tracking-tight">
                Welcome back
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Access your real-time CrediWise AI account
              </p>
            </div>

            {/* SCENARIO A: USER IS ALREADY LOGGED IN (DEFINITIVE PROOF) */}
            {user ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-left">
                  <div className="flex items-center justify-between mb-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      Active Session Verified
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono">
                      {user.id.slice(0, 8)}...
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mt-3 pt-3 border-t border-emerald-500/20">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-violet-600 to-fuchsia-600 flex items-center justify-center text-sm font-bold text-white shadow-md shadow-violet-500/30 shrink-0">
                      {initials}
                    </div>
                    <div className="overflow-hidden">
                      <p className="text-sm font-bold text-white truncate">
                        {displayName}
                      </p>
                      <p className="text-xs text-zinc-300 truncate">
                        {displayEmail}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 pt-2">
                  <Link
                    href="/onboarding"
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-semibold text-sm shadow-[0_8px_30px_rgba(139,92,246,0.4)] hover:scale-[1.01] transition-transform"
                  >
                    <span>Complete Required Financial Data</span>
                    <ArrowRight size={15} />
                  </Link>

                  <Link
                    href="/dashboard"
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] text-xs font-semibold text-zinc-300 hover:text-white transition-colors"
                  >
                    <span>Direct to Dashboard</span>
                  </Link>

                  <button
                    onClick={handleSignOutCurrent}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <LogOut size={14} />
                    <span>Sign Out & Switch Account</span>
                  </button>
                </div>
              </div>
            ) : (
              /* SCENARIO B: SIGN IN FORM */
              <div className="space-y-4">
                {/* 1-Click Demo Access Banner */}
                <button
                  type="button"
                  onClick={handleDemoLogin}
                  disabled={loading}
                  className="w-full flex items-center justify-between p-3 rounded-2xl border border-violet-500/30 bg-violet-500/10 hover:bg-violet-500/20 transition-all text-left group cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-violet-500/20 flex items-center justify-center text-violet-300 group-hover:scale-110 transition-transform">
                      <Zap size={14} className="fill-violet-400" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">
                        One-Click Demo Access
                      </p>
                      <p className="text-[10px] text-zinc-400">
                        Instant sign in as verified reviewer
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-violet-300 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                    Try Demo <ArrowRight size={12} />
                  </span>
                </button>

                {/* Social Login Buttons */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleOAuth("google")}
                    disabled={loading}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] text-xs font-semibold text-zinc-300 hover:text-white transition-all cursor-pointer disabled:opacity-60"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    <span>Google</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOAuth("github")}
                    disabled={loading}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] text-xs font-semibold text-zinc-300 hover:text-white transition-all cursor-pointer disabled:opacity-60"
                  >
                    <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                    </svg>
                    <span>GitHub</span>
                  </button>
                </div>

                <div className="flex items-center gap-3 my-3">
                  <div className="flex-1 h-px bg-white/[0.08]" />
                  <span className="text-[11px] uppercase tracking-wider text-zinc-500">
                    or with email
                  </span>
                  <div className="flex-1 h-px bg-white/[0.08]" />
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Error Alert */}
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-400"
                    >
                      <AlertCircle size={16} className="shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="font-semibold">Authentication failed</p>
                        <p className="mt-0.5 text-zinc-400 text-[11px] leading-relaxed">
                          {error}
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {/* Email Input */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400"
                    >
                      Email address
                    </label>
                    <div className="relative">
                      <Mail
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
                      />
                      <input
                        id="login-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        required
                        disabled={loading}
                        className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] pl-10 pr-4 py-3 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 transition-all"
                      />
                    </div>
                  </div>

                  {/* Password Input */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400"
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotEmail(email);
                          setShowForgotModal(true);
                        }}
                        className="text-xs text-violet-400 hover:text-violet-300 transition-colors"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
                      />
                      <input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        required
                        disabled={loading}
                        className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] pl-10 pr-10 py-3 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  {/* Remember Me */}
                  <div className="flex items-center justify-between pt-1">
                    <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded border-white/20 bg-white/5 text-violet-600 focus:ring-violet-500/30 accent-violet-600 cursor-pointer"
                      />
                      <span>Keep me signed in</span>
                    </label>
                    <span className="text-[11px] text-zinc-400 flex items-center gap-1">
                      <ShieldCheck size={12} className="text-emerald-400" />
                      256-bit SSL
                    </span>
                  </div>

                  {/* Submit Button */}
                  <motion.button
                    id="login-submit"
                    type="submit"
                    disabled={loading || loginSuccess}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 text-white font-semibold text-sm shadow-[0_8px_30px_rgba(139,92,246,0.35)] hover:shadow-[0_8px_40px_rgba(139,92,246,0.55)] transition-all disabled:opacity-70 disabled:cursor-not-allowed mt-3 cursor-pointer"
                  >
                    {loginSuccess ? (
                      <span className="flex items-center gap-2 text-emerald-200">
                        <CheckCircle2 size={16} />
                        Verified! Loading Required Setup...
                      </span>
                    ) : loading ? (
                      <span className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Verifying Credentials...
                      </span>
                    ) : (
                      <>
                        <span>Sign In & Continue Setup</span>
                        <ArrowRight size={15} />
                      </>
                    )}
                  </motion.button>
                </form>

                {/* Footer Link */}
                <div className="pt-4 border-t border-white/[0.06] text-center">
                  <p className="text-xs text-zinc-400">
                    Don&apos;t have an account?{" "}
                    <Link
                      href="/signup"
                      className="text-violet-400 font-bold hover:text-violet-300 transition-colors ml-1"
                    >
                      Create one free →
                    </Link>
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Micro Legal & Security Disclaimer */}
          <div className="text-center mt-6 text-[11px] text-zinc-400 space-y-1">
            <p>Protected by reCAPTCHA & CrediWise Zero-Knowledge Security</p>
            <div className="flex items-center justify-center gap-3 text-zinc-400">
              <Link href="#" className="hover:underline">
                Terms
              </Link>
              <span>·</span>
              <Link href="#" className="hover:underline">
                Privacy
              </Link>
              <span>·</span>
              <Link href="#" className="hover:underline">
                Security Overview
              </Link>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {showForgotModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md p-6 rounded-3xl border border-white/[0.1] bg-[#090b1e] shadow-2xl relative"
            >
              <button
                onClick={() => {
                  setShowForgotModal(false);
                  setForgotMessage(null);
                }}
                className="absolute right-5 top-5 p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X size={18} />
              </button>

              <div className="mb-5">
                <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/25 flex items-center justify-center text-violet-400 mb-3">
                  <Lock size={18} />
                </div>
                <h3 className="text-lg font-bold text-white">Reset Password</h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Enter your account email to receive a password reset link.
                </p>
              </div>

              {forgotMessage && (
                <div
                  className={`p-3 rounded-xl mb-4 text-xs ${
                    forgotMessage.type === "success"
                      ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-300"
                      : "bg-red-500/15 border border-red-500/30 text-red-300"
                  }`}
                >
                  {forgotMessage.text}
                </div>
              )}

              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                    Email address
                  </label>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-3 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-semibold text-xs shadow-lg shadow-violet-600/30 hover:scale-[1.01] transition-transform disabled:opacity-60 cursor-pointer"
                >
                  {forgotLoading ? "Sending Link..." : "Send Reset Link"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#050816] flex flex-col items-center justify-center text-white gap-3">
          <div className="w-8 h-8 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
          <p className="text-xs text-zinc-400">Loading CrediWise Portal...</p>
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}
