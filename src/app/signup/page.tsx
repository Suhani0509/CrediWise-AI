"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
  Lock,
  Mail,
  User,
  ShieldCheck,
  CheckCircle2,
  TrendingUp,
  AlertCircle,
  ArrowLeft,
  LogOut,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { createProfile } from "@/services/profile/profile";

export default function SignupPage() {
  const router = useRouter();
  const {
    user,
    displayName,
    displayEmail,
    initials,
    signUp,
    signOut,
    signInWithOAuth,
  } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);

  function update(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!form.name.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!form.email.trim()) {
      setError("Please enter a valid email address.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (!agreeTerms) {
      setError("Please agree to the Terms of Service to continue.");
      return;
    }

    setLoading(true);

    const { user: createdUser, error: signUpError } = await signUp(
      form.email,
      form.password,
      form.name
    );

    if (signUpError) {
      setError(signUpError);
      setLoading(false);
      return;
    }

    if (createdUser) {
      try {
        await createProfile({
          id: createdUser.id,
          full_name: form.name.trim(),
          email: form.email.trim(),
        });
      } catch (profileErr) {
        console.warn("Profile creation warning:", profileErr);
      }
    }

    setSignupSuccess(true);
    setTimeout(() => {
      router.push("/onboarding");
      router.refresh();
    }, 700);
  }

  async function handleOAuth(provider: "google" | "github") {
    setError(null);
    const { error } = await signInWithOAuth(provider);
    if (error) {
      setError(error);
    }
  }

  const strength = (() => {
    const p = form.password;
    if (p.length === 0) return 0;
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  })();

  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][strength];
  const strengthColor = ["", "#ef4444", "#f59e0b", "#60a5fa", "#22c55e"][strength];

  return (
    <main className="min-h-screen bg-[#050816] flex items-center justify-center p-4 sm:p-6 lg:p-10 relative overflow-hidden font-sans">
      {/* Background Ambience */}
      <div className="absolute -top-48 -right-48 w-[650px] h-[650px] rounded-full bg-violet-600/12 blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-48 -left-48 w-[600px] h-[600px] rounded-full bg-fuchsia-600/10 blur-[140px] pointer-events-none" />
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
        {/* Left Side: Product Showcase (Desktop) */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="hidden lg:flex lg:col-span-6 flex-col justify-between h-full pr-4"
        >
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
                <span>Start Free · 100% Secure</span>
              </div>

              <h1 className="text-4xl font-extrabold text-white tracking-tight leading-[1.15]">
                Take command of your{" "}
                <span className="bg-gradient-to-r from-violet-400 via-purple-300 to-fuchsia-400 bg-clip-text text-transparent">
                  credit future.
                </span>
              </h1>

              <p className="text-sm text-zinc-400 leading-relaxed max-w-md">
                Join thousands of individuals boosting their credit scores,
                eliminating high interest rates, and unlocking prime loan rates.
              </p>
            </div>

            {/* Perks Cards */}
            <div className="mt-8 space-y-3">
              {[
                {
                  title: "Autonomous Credit Health Audit",
                  desc: "Comprehensive diagnostic of utilization, debt, and payment history.",
                },
                {
                  title: "Predictive CIBIL Score Simulator",
                  desc: "Interactive modeling showing exact score increases before you pay.",
                },
                {
                  title: "Bank-Grade Privacy & 256-bit TLS",
                  desc: "Zero-knowledge encryption protects your personal financial data.",
                },
              ].map((perk, i) => (
                <div
                  key={i}
                  className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.07] backdrop-blur-xl flex items-start gap-3.5"
                >
                  <div className="w-7 h-7 rounded-lg bg-violet-500/15 flex items-center justify-center text-violet-400 shrink-0 mt-0.5">
                    <CheckCircle2 size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">
                      {perk.title}
                    </h4>
                    <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                      {perk.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-8 border-t border-white/[0.06] mt-8 flex items-center gap-6 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-emerald-400" />
              <span>SOC2 & ISO 27001 Compliant Architecture</span>
            </div>
          </div>
        </motion.div>

        {/* Right Side: Registration Portal */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="w-full lg:col-span-6 max-w-md mx-auto"
        >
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
                Create your account
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Start your credit journey in less than 2 minutes
              </p>
            </div>

            {/* ACTIVE SESSION PROOF (IF USER IS ALREADY LOGGED IN) */}
            {user ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-left">
                  <div className="flex items-center justify-between mb-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      Already Signed In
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
                    href="/dashboard"
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-semibold text-sm shadow-[0_8px_30px_rgba(139,92,246,0.4)] hover:scale-[1.01] transition-transform"
                  >
                    <span>Proceed to Dashboard</span>
                    <ArrowRight size={15} />
                  </Link>

                  <button
                    onClick={async () => {
                      await signOut();
                      router.refresh();
                    }}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <LogOut size={14} />
                    <span>Sign Out & Create New Account</span>
                  </button>
                </div>
              </div>
            ) : (
              /* REGISTRATION FORM */
              <div className="space-y-4">
                {/* Social Buttons */}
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
                    or register with email
                  </span>
                  <div className="flex-1 h-px bg-white/[0.08]" />
                </div>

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
                        <p className="font-semibold">Registration Issue</p>
                        <p className="mt-0.5 text-zinc-400 text-[11px] leading-relaxed">
                          {error}
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {/* Full Name */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="signup-name"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400"
                    >
                      Full Name
                    </label>
                    <div className="relative">
                      <User
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
                      />
                      <input
                        id="signup-name"
                        type="text"
                        value={form.name}
                        onChange={update("name")}
                        placeholder="Alex Morgan"
                        required
                        disabled={loading}
                        className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] pl-10 pr-4 py-3 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 transition-all"
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="signup-email"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400"
                    >
                      Work or Personal Email
                    </label>
                    <div className="relative">
                      <Mail
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
                      />
                      <input
                        id="signup-email"
                        type="email"
                        value={form.email}
                        onChange={update("email")}
                        placeholder="alex@company.com"
                        required
                        disabled={loading}
                        className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] pl-10 pr-4 py-3 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 transition-all"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="signup-password"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400"
                    >
                      Create Password
                    </label>
                    <div className="relative">
                      <Lock
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
                      />
                      <input
                        id="signup-password"
                        type={showPassword ? "text" : "password"}
                        value={form.password}
                        onChange={update("password")}
                        placeholder="Min 8 characters"
                        required
                        minLength={8}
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

                    {/* Strength Indicator */}
                    {form.password.length > 0 && (
                      <div className="space-y-1 pt-1">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4].map((i) => (
                            <div
                              key={i}
                              className="flex-1 h-1 rounded-full transition-all duration-300"
                              style={{
                                background:
                                  i <= strength
                                    ? strengthColor
                                    : "rgba(255,255,255,0.06)",
                              }}
                            />
                          ))}
                        </div>
                        <p
                          className="text-[11px] font-medium"
                          style={{ color: strengthColor }}
                        >
                          Password Strength: {strengthLabel}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Terms Checkbox */}
                  <div className="pt-1">
                    <label className="flex items-start gap-2.5 text-xs text-zinc-400 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={agreeTerms}
                        onChange={(e) => setAgreeTerms(e.target.checked)}
                        className="w-4 h-4 mt-0.5 rounded border-white/20 bg-white/5 text-violet-600 focus:ring-violet-500/30 accent-violet-600 cursor-pointer"
                      />
                      <span>
                        I agree to CrediWise AI&apos;s Terms of Service and Privacy
                        Policy.
                      </span>
                    </label>
                  </div>

                  {/* Submit Button */}
                  <motion.button
                    id="signup-submit"
                    type="submit"
                    disabled={loading || signupSuccess}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 text-white font-semibold text-sm shadow-[0_8px_30px_rgba(139,92,246,0.35)] hover:shadow-[0_8px_40px_rgba(139,92,246,0.55)] transition-all disabled:opacity-70 disabled:cursor-not-allowed mt-3 cursor-pointer"
                  >
                    {signupSuccess ? (
                      <span className="flex items-center gap-2 text-emerald-200">
                        <CheckCircle2 size={16} />
                        Account Created! Setting up workspace...
                      </span>
                    ) : loading ? (
                      <span className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Creating Account...
                      </span>
                    ) : (
                      <>
                        <span>Get Started Free</span>
                        <ArrowRight size={15} />
                      </>
                    )}
                  </motion.button>
                </form>

                {/* Footer Link */}
                <div className="pt-4 border-t border-white/[0.06] text-center">
                  <p className="text-xs text-zinc-400">
                    Already have an account?{" "}
                    <Link
                      href="/login"
                      className="text-violet-400 font-bold hover:text-violet-300 transition-colors ml-1"
                    >
                      Sign in here →
                    </Link>
                  </p>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </main>
  );
}
