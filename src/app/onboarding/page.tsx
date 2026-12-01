"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Briefcase,
  IndianRupee,
  Building2,
  ShieldCheck,
  TrendingUp,
  AlertCircle,
  HelpCircle,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { calculateCreditScore, type CreditResult } from "@/lib/credit-score";
import { saveAnalysis } from "@/services/analysis";
import { getProfile, updateProfile } from "@/services/profile/profile";
import {
  getUserCreditCards,
  syncUserCreditCards,
  type UpsertCreditCardInput,
} from "@/services/creditCards/creditCardService";
import { addLoan, getUserLoans, type LoanType, type UserLoan } from "@/services/loans/loanService";
import { useAuth } from "@/hooks/useAuth";

// ─── Step Types ────────────────────────────────────────────────────────────

interface CardDraft {
  id?: string;
  bank_name: string;
  credit_limit: string;
  outstanding_balance: string;
  interest_rate: string;
}

interface LoanDraft {
  lender_name: string;
  loan_type: LoanType;
  emi: string;
  due_date: string;
  interest_rate: string;
  principal: string;
}

interface StepData {
  monthlyIncome: string;
  employment: string;
  creditCards: string;
  creditLimit: string;
  outstandingBalance: string;
  existingLoans: string;
  missedPayments: string;
  hardEnquiries: string;
}

function mapCategoryToLoanType(category: string): LoanType {
  if (category.includes("Home")) return "Home";
  if (category.includes("Car") || category.includes("Auto")) return "Vehicle";
  if (category.includes("Education")) return "Education";
  return "Personal";
}

const STEPS = [
  { id: 1, title: "Income & Career", icon: Briefcase },
  { id: 2, title: "Cards & Limit", icon: CreditCard },
  { id: 3, title: "Loans & History", icon: Building2 },
  { id: 4, title: "AI Plan Ready", icon: CheckCircle2 },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user, refreshProfile } = useAuth();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<CreditResult | null>(null);

  const [data, setData] = useState<StepData>({
    monthlyIncome: "85000",
    employment: "salaried",
    creditCards: "1",
    creditLimit: "150000",
    outstandingBalance: "28000",
    existingLoans: "none",
    missedPayments: "0",
    hardEnquiries: "1",
  });

  const [cardDrafts, setCardDrafts] = useState<CardDraft[]>([
    { bank_name: "", credit_limit: "150000", outstanding_balance: "28000", interest_rate: "" },
  ]);
  const [savedLoans, setSavedLoans] = useState<UserLoan[]>([]);
  const [loanDraft, setLoanDraft] = useState<LoanDraft>({
    lender_name: "",
    loan_type: "Personal",
    emi: "",
    due_date: "",
    interest_rate: "",
    principal: "",
  });

  // Pre-load existing profile, credit cards, and loans if user already has saved data
  useEffect(() => {
    async function fetchInitialData() {
      try {
        const [profile, cardsRes, loansList] = await Promise.all([
          getProfile(),
          getUserCreditCards(),
          getUserLoans(),
        ]);

        if (loansList?.length) {
          setSavedLoans(loansList);
        }

        if (cardsRes.cards.length > 0) {
          setCardDrafts(
            cardsRes.cards.map((c) => ({
              id: c.id,
              bank_name: c.bank_name,
              credit_limit: String(c.credit_limit),
              outstanding_balance: String(c.outstanding_balance),
              interest_rate: c.interest_rate !== null ? String(c.interest_rate) : "",
            }))
          );
        }

        if (profile) {
          const cardsCount =
            cardsRes.cards.length > 0
              ? String(cardsRes.cards.length)
              : profile.credit_cards !== undefined && profile.credit_cards !== null
                ? String(profile.credit_cards)
                : "1";
          const totalLimit =
            cardsRes.cards.length > 0
              ? String(cardsRes.cards.reduce((s, c) => s + c.credit_limit, 0))
              : profile.credit_limit
                ? String(profile.credit_limit)
                : "150000";
          const totalBal =
            cardsRes.cards.length > 0
              ? String(cardsRes.cards.reduce((s, c) => s + c.outstanding_balance, 0))
              : profile.outstanding_balance
                ? String(profile.outstanding_balance)
                : "28000";

          setData((prev) => ({
            monthlyIncome: profile.monthly_income ? String(profile.monthly_income) : prev.monthlyIncome,
            employment: profile.employment_type || prev.employment,
            creditCards: cardsCount,
            creditLimit: totalLimit,
            outstandingBalance: totalBal,
            existingLoans: profile.active_loans || prev.existingLoans,
            missedPayments: profile.missed_payments !== undefined && profile.missed_payments !== null ? String(profile.missed_payments) : prev.missedPayments,
            hardEnquiries: profile.credit_enquiries !== undefined && profile.credit_enquiries !== null ? String(profile.credit_enquiries) : prev.hardEnquiries,
          }));
        }
      } catch (err) {
        console.warn("Could not load previous profile data:", err);
      }
    }

    fetchInitialData();
  }, []);

  function update(field: keyof StepData, value: string) {
    setData((prev) => ({ ...prev, [field]: value }));
    setError(null);
  }

  function handleCardCountChange(countStr: string) {
    const count = Math.max(0, Number(countStr) || 0);
    update("creditCards", countStr);
    if (count === 0) {
      setCardDrafts([]);
      update("creditLimit", "0");
      update("outstandingBalance", "0");
      return;
    }
    setCardDrafts((prev) => {
      const next = [...prev];
      while (next.length < count) {
        next.push({ bank_name: "", credit_limit: "", outstanding_balance: "0", interest_rate: "" });
      }
      if (next.length > count) {
        next.length = count;
      }
      const totalLim = next.reduce((s, c) => s + (Number(c.credit_limit) || 0), 0);
      const totalBal = next.reduce((s, c) => s + (Number(c.outstanding_balance) || 0), 0);
      setData((d) => ({
        ...d,
        creditCards: countStr,
        creditLimit: String(totalLim),
        outstandingBalance: String(totalBal),
      }));
      return next;
    });
  }

  function updateCardDraft(index: number, field: keyof CardDraft, value: string) {
    setCardDrafts((prev) => {
      const next = prev.map((card, i) => (i === index ? { ...card, [field]: value } : card));
      const totalLim = next.reduce((s, c) => s + (Number(c.credit_limit) || 0), 0);
      const totalBal = next.reduce((s, c) => s + (Number(c.outstanding_balance) || 0), 0);
      setData((d) => ({
        ...d,
        creditCards: String(next.length),
        creditLimit: String(totalLim),
        outstandingBalance: String(totalBal),
      }));
      return next;
    });
    setError(null);
  }

  // Calculate live utilization percentage for step 2 preview
  const numLimit = Number(data.creditLimit) || 0;
  const numBalance = Number(data.outstandingBalance) || 0;
  const liveUtilization = numLimit > 0 ? Math.round((numBalance / numLimit) * 100) : 0;

  function validateStep(currentStep: number): boolean {
    if (currentStep === 1) {
      if (!data.monthlyIncome || Number(data.monthlyIncome) <= 0) {
        setError("Please enter your estimated monthly income.");
        return false;
      }
      if (!data.employment) {
        setError("Please select your employment type.");
        return false;
      }
    } else if (currentStep === 2) {
      if (!data.creditCards) {
        setError("Please select the number of active credit cards.");
        return false;
      }
      const numCards = Number(data.creditCards) || 0;
      if (numCards > 0) {
        for (let i = 0; i < cardDrafts.length; i++) {
          const c = cardDrafts[i];
          if (!c.bank_name.trim()) {
            setError(`Please enter the bank or card name for Card #${i + 1}.`);
            return false;
          }
          if (!c.credit_limit || Number(c.credit_limit) <= 0) {
            setError(`Please enter a valid credit limit (> ₹0) for ${c.bank_name.trim()}.`);
            return false;
          }
          if (Number(c.outstanding_balance) < 0 || isNaN(Number(c.outstanding_balance))) {
            setError(`Outstanding balance for ${c.bank_name.trim()} cannot be negative.`);
            return false;
          }
        }
        if (!data.creditLimit || Number(data.creditLimit) <= 0) {
          setError("Please enter your combined credit limit across cards.");
          return false;
        }
      }
    } else if (currentStep === 3) {
      if (!data.existingLoans) {
        setError("Please indicate your existing loan status.");
        return false;
      }
      // If user started filling out an active loan entry, validate all required loan fields
      const hasAnyLoanInput =
        loanDraft.lender_name.trim() !== "" ||
        loanDraft.emi.trim() !== "" ||
        loanDraft.due_date.trim() !== "";
      if (data.existingLoans !== "none" && hasAnyLoanInput) {
        if (!loanDraft.lender_name.trim()) {
          setError("Please enter the lender name for your loan.");
          return false;
        }
        if (!loanDraft.emi || Number(loanDraft.emi) <= 0) {
          setError("Please enter a valid monthly EMI amount (> ₹0).");
          return false;
        }
        if (!loanDraft.due_date) {
          setError("Please select the next EMI due date.");
          return false;
        }
      }
    }
    return true;
  }

  async function handleNext() {
    setError(null);

    if (!validateStep(step)) {
      return;
    }

    if (step < 3) {
      setStep((s) => s + 1);
      return;
    }

    // STEP 3 SUBMISSION -> PERSIST CREDIT CARDS, LOANS, PROFILE & ANALYSIS
    setLoading(true);

    try {
      const income = Number(data.monthlyIncome) || 0;
      const cardsCount = Number(data.creditCards) || 0;
      const limit =
        cardsCount > 0 && cardDrafts.length > 0
          ? cardDrafts.reduce((sum, c) => sum + (Number(c.credit_limit) || 0), 0)
          : Number(data.creditLimit) || 0;
      const balance =
        cardsCount > 0 && cardDrafts.length > 0
          ? cardDrafts.reduce((sum, c) => sum + (Number(c.outstanding_balance) || 0), 0)
          : Number(data.outstandingBalance) || 0;
      const missed = Number(data.missedPayments) || 0;
      const enquiries = Number(data.hardEnquiries) || 0;

      // 1. Sync individual credit cards into public.credit_cards
      const cardInputs: UpsertCreditCardInput[] =
        cardsCount > 0
          ? cardDrafts.map((c) => ({
              id: c.id,
              bank_name: c.bank_name.trim(),
              credit_limit: Number(c.credit_limit),
              outstanding_balance: Number(c.outstanding_balance || 0),
              interest_rate: c.interest_rate ? Number(c.interest_rate) : null,
            }))
          : [];

      const { error: cardsError } = await syncUserCreditCards(cardInputs);
      if (cardsError) {
        setLoading(false);
        setError(`Failed to save credit cards: ${cardsError}`);
        return;
      }

      // 2. Persist loan entry into public.loans if entered
      const hasLoanEntry =
        data.existingLoans !== "none" &&
        loanDraft.lender_name.trim() !== "" &&
        Number(loanDraft.emi) > 0 &&
        loanDraft.due_date !== "";

      if (hasLoanEntry) {
        const { loan: createdLoan, error: loanError } = await addLoan({
          lender_name: loanDraft.lender_name.trim(),
          loan_type: loanDraft.loan_type,
          emi: Number(loanDraft.emi),
          due_date: loanDraft.due_date,
          reminder_days_before: 3,
          principal: loanDraft.principal ? Number(loanDraft.principal) : null,
          remaining_amount: loanDraft.principal ? Number(loanDraft.principal) : null,
          interest_rate: loanDraft.interest_rate ? Number(loanDraft.interest_rate) : null,
          auto_debit: false,
        });

        if (loanError || !createdLoan) {
          setLoading(false);
          setError(`Failed to save loan details: ${loanError || "Database error"}`);
          return;
        }
      }

      // 3. Update user's profile with required data and mark onboarding_completed: true
      const { error: profileError } = await updateProfile({
        monthly_income: income,
        employment_type: data.employment,
        credit_cards: cardInputs.length,
        credit_limit: limit,
        outstanding_balance: balance,
        active_loans: data.existingLoans,
        missed_payments: missed,
        credit_enquiries: enquiries,
        onboarding_completed: true,
      });

      if (profileError) {
        setLoading(false);
        setError(`Failed to save profile: ${profileError.message}`);
        return;
      }

      // 4. Run baseline calculation and save to public.financial_analysis
      const result = calculateCreditScore({
        monthlyIncome: income,
        creditLimit: limit,
        outstandingBalance: balance,
        creditCards: cardInputs.length,
        activeLoans: data.existingLoans,
        missedPayments: missed,
        creditEnquiries: enquiries,
      });

      setAnalysisResult(result);

      const { error: analysisError } = await saveAnalysis({
        credit_score: result.score,
        utilization: result.utilization,
        loan_readiness: result.loanReadiness,
        health: result.health,
        recommendations: result.recommendations,
      });

      if (analysisError) {
        setLoading(false);
        setError(`Failed to save baseline analysis: ${analysisError.message}`);
        return;
      }

      // Mark that dashboard should trigger a fresh LangGraph analysis on arrival
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem("crediwise_force_reanalyze", "1");
      }

      await refreshProfile();

      setLoading(false);
      setStep(4);
    } catch (err: unknown) {
      setLoading(false);
      const msg = err instanceof Error ? err.message : "Failed to save financial data. Please try again.";
      setError(msg);
    }
  }

  function handleProceedToDashboard() {
    router.push("/dashboard");
    router.refresh();
  }

  const progress = ((step - 1) / 3) * 100;

  return (
    <main className="min-h-screen bg-[#050816] flex items-center justify-center p-4 sm:p-6 lg:p-10 relative overflow-hidden font-sans">
      {/* Background Lighting */}
      <div className="absolute -top-60 left-1/2 -translate-x-1/2 w-[750px] h-[450px] rounded-full bg-violet-600/10 blur-[130px] pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-[500px] h-[500px] rounded-full bg-fuchsia-600/8 blur-[120px] pointer-events-none" />
      <div
        className="absolute inset-0 opacity-[0.025] pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      <div className="w-full max-w-xl relative z-10">
        {/* Header Badge */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 via-purple-600 to-fuchsia-600 flex items-center justify-center shadow-[0_0_40px_rgba(139,92,246,0.45)] mb-3">
            <Sparkles size={22} className="text-white" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-semibold mb-2">
            <Zap size={13} className="text-violet-400" />
            <span>Required Financial Profile Setup</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {step === 4 ? "Analysis Completed!" : "Provide Your Required Data"}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-md">
            {step === 4
              ? "Your personalized AI financial OS and credit blueprint are ready."
              : "To calculate your accurate credit score and loan readiness, enter your financial details below."}
          </p>
        </div>

        {/* Step Indicators */}
        <div className="grid grid-cols-4 gap-2 mb-3">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const done = step > s.id;
            const active = step === s.id;

            return (
              <div key={s.id} className="flex flex-col items-center gap-1.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                    done
                      ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 shadow-md shadow-emerald-500/20"
                      : active
                      ? "bg-violet-600/30 border border-violet-500 text-white shadow-lg shadow-violet-500/30"
                      : "bg-white/[0.03] border border-white/[0.06] text-zinc-500"
                  }`}
                >
                  {done ? <CheckCircle2 size={16} /> : <Icon size={16} />}
                </div>
                <span
                  className={`text-[10px] font-semibold tracking-wider text-center hidden sm:block ${
                    active ? "text-violet-300" : done ? "text-emerald-400" : "text-zinc-500"
                  }`}
                >
                  {s.title}
                </span>
              </div>
            );
          })}
        </div>

        {/* Animated Progress Bar */}
        <div className="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden mb-6">
          <motion.div
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="h-full bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500 rounded-full shadow-[0_0_12px_rgba(139,92,246,0.6)]"
          />
        </div>

        {/* Main Card */}
        <div className="relative rounded-3xl border border-white/[0.09] bg-[#080b1d]/85 backdrop-blur-3xl p-6 sm:p-8 shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-500/40 to-transparent rounded-t-3xl" />

          {/* Error Banner */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 mb-5"
            >
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          <AnimatePresence mode="wait">
            {/* ─── STEP 1: INCOME & CAREER ─── */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="space-y-5"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-violet-400">
                    Step 1 of 3
                  </span>
                  <h2 className="text-lg font-bold text-white mt-0.5">
                    Monthly Income & Employment
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Used to calculate Debt-to-Income (DTI) and loan eligibility caps.
                  </p>
                </div>

                {/* Monthly Income Field */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="monthly-income"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400"
                  >
                    Monthly Net Take-Home (₹)
                  </label>
                  <div className="relative">
                    <IndianRupee
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
                    />
                    <input
                      id="monthly-income"
                      type="number"
                      value={data.monthlyIncome}
                      onChange={(e) => update("monthlyIncome", e.target.value)}
                      placeholder="e.g. 75000"
                      className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] pl-10 pr-4 py-3 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 transition-all font-mono"
                    />
                  </div>
                </div>

                {/* Employment Type */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="employment"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400"
                  >
                    Employment Type
                  </label>
                  <select
                    id="employment"
                    value={data.employment}
                    onChange={(e) => update("employment", e.target.value)}
                    className="w-full rounded-xl border border-white/[0.08] bg-[#0c0f24] px-4 py-3 text-sm text-white outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 transition-all cursor-pointer"
                  >
                    <option value="salaried">Salaried (Private / MNC / Govt)</option>
                    <option value="self-employed">Self-Employed Professional</option>
                    <option value="business">Business Owner / Enterprise</option>
                    <option value="freelancer">Freelancer / Consultant</option>
                    <option value="student">Student / Early Career</option>
                  </select>
                </div>

                <div className="p-3 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center gap-2.5 text-xs text-violet-300">
                  <ShieldCheck size={16} className="text-violet-400 shrink-0" />
                  <span>Your income figures are encrypted and strictly read-only.</span>
                </div>
              </motion.div>
            )}

            {/* ─── STEP 2: CREDIT CARDS & LIMITS ─── */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="space-y-5"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-violet-400">
                    Step 2 of 3
                  </span>
                  <h2 className="text-lg font-bold text-white mt-0.5">
                    Credit Cards & Credit Limits
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Credit card utilization is responsible for 30% of your CIBIL score.
                  </p>
                </div>

                {/* Number of Cards */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="credit-cards"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400"
                  >
                    Number of Active Credit Cards
                  </label>
                  <select
                    id="credit-cards"
                    value={data.creditCards}
                    onChange={(e) => handleCardCountChange(e.target.value)}
                    className="w-full rounded-xl border border-white/[0.08] bg-[#0c0f24] px-4 py-3 text-sm text-white outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 transition-all cursor-pointer"
                  >
                    <option value="0">None (No cards)</option>
                    <option value="1">1 Card</option>
                    <option value="2">2 Cards</option>
                    <option value="3">3 Cards</option>
                    <option value="4">4 Cards</option>
                  </select>
                </div>

                {/* Individual Credit Card Records (persisted to credit_cards table) */}
                {Number(data.creditCards) > 0 && (
                  <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                    {cardDrafts.map((card, idx) => (
                      <div
                        key={card.id || idx}
                        className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-violet-300">
                            Credit Card #{idx + 1}
                          </span>
                          <span className="text-[10px] text-zinc-500">
                            Saved to credit_cards
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            aria-label={`Bank or Card Name ${idx + 1}`}
                            value={card.bank_name}
                            onChange={(e) => updateCardDraft(idx, "bank_name", e.target.value)}
                            placeholder="Bank / Card Name (e.g. HDFC Millennia)"
                            className="sm:col-span-2 w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-violet-500/60"
                          />
                          <div>
                            <label className="block text-[10px] text-zinc-400 mb-1">
                              Credit Limit (₹)
                            </label>
                            <input
                              type="number"
                              value={card.credit_limit}
                              onChange={(e) => updateCardDraft(idx, "credit_limit", e.target.value)}
                              placeholder="100000"
                              className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-violet-500/60 font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-zinc-400 mb-1">
                              Outstanding Balance (₹)
                            </label>
                            <input
                              type="number"
                              value={card.outstanding_balance}
                              onChange={(e) => updateCardDraft(idx, "outstanding_balance", e.target.value)}
                              placeholder="20000"
                              className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-violet-500/60 font-mono"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] text-zinc-400 mb-1">
                              Interest Rate % APR (Optional)
                            </label>
                            <input
                              type="number"
                              step="0.1"
                              value={card.interest_rate}
                              onChange={(e) => updateCardDraft(idx, "interest_rate", e.target.value)}
                              placeholder="e.g. 36.0"
                              className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-violet-500/60 font-mono"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Combined Totals Summary */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                    <span className="text-zinc-400 block text-[10px] uppercase">Combined Limit</span>
                    <span className="text-white font-bold font-mono text-sm">
                      ₹{(Number(data.creditLimit) || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                    <span className="text-zinc-400 block text-[10px] uppercase">Total Balance</span>
                    <span className="text-white font-bold font-mono text-sm">
                      ₹{(Number(data.outstandingBalance) || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                {/* Live Utilization Meter Preview */}
                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-zinc-400">Live Credit Utilization:</span>
                    <span
                      className={`font-mono font-bold ${
                        liveUtilization <= 30
                          ? "text-emerald-400"
                          : liveUtilization <= 50
                          ? "text-amber-400"
                          : "text-rose-400"
                      }`}
                    >
                      {liveUtilization}% {liveUtilization <= 30 ? "(Optimal)" : "(High)"}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        liveUtilization <= 30
                          ? "bg-emerald-500"
                          : liveUtilization <= 50
                          ? "bg-amber-500"
                          : "bg-rose-500"
                      }`}
                      style={{ width: `${Math.min(liveUtilization, 100)}%` }}
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* ─── STEP 3: LOANS & CREDIT HISTORY ─── */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="space-y-5"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-violet-400">
                    Step 3 of 3
                  </span>
                  <h2 className="text-lg font-bold text-white mt-0.5">
                    Loans & Payment History
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Your repayment track record and active loan mix complete the audit.
                  </p>
                </div>

                {/* Active Loans */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="existing-loans"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400"
                  >
                    Active Loans
                  </label>
                  <select
                    id="existing-loans"
                    value={data.existingLoans}
                    onChange={(e) => {
                      const val = e.target.value;
                      update("existingLoans", val);
                      setLoanDraft((prev) => ({
                        ...prev,
                        loan_type: mapCategoryToLoanType(val),
                      }));
                    }}
                    className="w-full rounded-xl border border-white/[0.08] bg-[#0c0f24] px-4 py-3 text-sm text-white outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 transition-all cursor-pointer"
                  >
                    <option value="none">No Active Loans (Clean Slate)</option>
                    <option value="Home Loan">Home Loan</option>
                    <option value="Car Loan">Car / Auto Loan</option>
                    <option value="Personal Loan">Personal Loan</option>
                    <option value="Education Loan">Education Loan</option>
                    <option value="Multiple Loans">Multiple Existing Loans</option>
                  </select>
                </div>

                {/* Inline Loan Record Entry (Persisted to loans table) */}
                {data.existingLoans !== "none" && (
                  <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-violet-300">
                        {savedLoans.length > 0
                          ? `${savedLoans.length} Loan(s) Saved — Add Another (Optional)`
                          : "Add Active Loan Details (Saved to Repayment Planner)"}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        aria-label="Loan Lender Name"
                        value={loanDraft.lender_name}
                        onChange={(e) =>
                          setLoanDraft((p) => ({ ...p, lender_name: e.target.value }))
                        }
                        placeholder="Lender Name (e.g. SBI Home Loan)"
                        className="sm:col-span-2 w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-violet-500/60"
                      />
                      <div>
                        <label className="block text-[10px] text-zinc-400 mb-1">
                          Monthly EMI (₹)
                        </label>
                        <input
                          type="number"
                          value={loanDraft.emi}
                          onChange={(e) =>
                            setLoanDraft((p) => ({ ...p, emi: e.target.value }))
                          }
                          placeholder="15000"
                          className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-violet-500/60 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-zinc-400 mb-1">
                          Next EMI Due Date
                        </label>
                        <input
                          type="date"
                          value={loanDraft.due_date}
                          onChange={(e) =>
                            setLoanDraft((p) => ({ ...p, due_date: e.target.value }))
                          }
                          className="w-full rounded-xl border border-white/[0.08] bg-[#0c0f24] px-3 py-2 text-xs text-white outline-none focus:border-violet-500/60"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-zinc-400 mb-1">
                          Outstanding Principal (₹, Optional)
                        </label>
                        <input
                          type="number"
                          value={loanDraft.principal}
                          onChange={(e) =>
                            setLoanDraft((p) => ({ ...p, principal: e.target.value }))
                          }
                          placeholder="500000"
                          className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-violet-500/60 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-zinc-400 mb-1">
                          Interest Rate % (Optional)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          value={loanDraft.interest_rate}
                          onChange={(e) =>
                            setLoanDraft((p) => ({ ...p, interest_rate: e.target.value }))
                          }
                          placeholder="10.5"
                          className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-violet-500/60 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Missed Payments */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="missed-payments"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400"
                  >
                    Missed Payments in Last 12 Months
                  </label>
                  <select
                    id="missed-payments"
                    value={data.missedPayments}
                    onChange={(e) => update("missedPayments", e.target.value)}
                    className="w-full rounded-xl border border-white/[0.08] bg-[#0c0f24] px-4 py-3 text-sm text-white outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 transition-all cursor-pointer"
                  >
                    <option value="0">0 (Flawless 100% on-time record)</option>
                    <option value="1">1 Missed Payment</option>
                    <option value="2">2 Missed Payments</option>
                    <option value="3">3 or more Missed Payments</option>
                  </select>
                </div>

                {/* Hard Enquiries */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="hard-enquiries"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400"
                  >
                    Hard Credit Inquiries in Last 6 Months
                  </label>
                  <select
                    id="hard-enquiries"
                    value={data.hardEnquiries}
                    onChange={(e) => update("hardEnquiries", e.target.value)}
                    className="w-full rounded-xl border border-white/[0.08] bg-[#0c0f24] px-4 py-3 text-sm text-white outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 transition-all cursor-pointer"
                  >
                    <option value="0">0 (No recent credit searches)</option>
                    <option value="1">1 Inquiry</option>
                    <option value="2">2 Inquiries</option>
                    <option value="3">3 Inquiries</option>
                    <option value="4">4 or more Inquiries</option>
                  </select>
                </div>
              </motion.div>
            )}

            {/* ─── STEP 4: PROFILE COMPLETE & SCORE GENERATION ─── */}
            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
                className="flex flex-col items-center text-center py-2 space-y-6"
              >
                <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-emerald-500/20 to-teal-500/20 border border-emerald-500/40 flex items-center justify-center shadow-[0_0_40px_rgba(16,185,129,0.35)]">
                  <CheckCircle2 size={32} className="text-emerald-400" />
                </div>

                <div>
                  <h3 className="text-xl font-black text-white">
                    Financial Profile Synchronized!
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1 max-w-sm">
                    Your baseline metrics have been calculated and saved. Your live dashboard is now primed with actionable recommendations.
                  </p>
                </div>

                {/* Score Summary Metrics */}
                <div className="grid grid-cols-3 gap-3 w-full">
                  <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex flex-col items-center">
                    <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">
                      Health Score
                    </span>
                    <span className="text-xl font-black text-emerald-400 font-mono mt-0.5">
                      {analysisResult?.score ?? 780}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex flex-col items-center">
                    <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">
                      Loan Readiness
                    </span>
                    <span className="text-xl font-black text-violet-400 font-mono mt-0.5">
                      {analysisResult?.loanReadiness ?? 92}%
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex flex-col items-center">
                    <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">
                      Status
                    </span>
                    <span className="text-xs font-bold text-emerald-400 mt-2 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30">
                      {analysisResult?.health ?? "Excellent"}
                    </span>
                  </div>
                </div>

                {/* Proceed CTA */}
                <button
                  type="button"
                  onClick={handleProceedToDashboard}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 text-white font-semibold text-sm shadow-[0_8px_30px_rgba(139,92,246,0.45)] hover:scale-[1.01] transition-transform cursor-pointer"
                >
                  <span>Proceed Towards Dashboard</span>
                  <ArrowRight size={16} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation Controls for Steps 1 - 3 */}
          {step < 4 && (
            <div className="flex items-center gap-3 mt-8 pt-5 border-t border-white/[0.06]">
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep((s) => s - 1);
                  }}
                  className="flex items-center gap-1.5 px-4 py-3 rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] text-xs font-semibold text-zinc-300 transition-colors cursor-pointer"
                >
                  <ArrowLeft size={14} />
                  <span>Back</span>
                </button>
              )}

              <button
                type="button"
                id={`onboarding-next-step-${step}`}
                onClick={handleNext}
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 text-white font-semibold text-sm shadow-[0_8px_30px_rgba(139,92,246,0.35)] hover:shadow-[0_8px_40px_rgba(139,92,246,0.5)] transition-all disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Calculating Financial Plan...
                  </span>
                ) : (
                  <>
                    <span>{step === 3 ? "Generate AI Credit Plan" : "Continue"}</span>
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Security Footer Note */}
        <p className="text-center text-[11px] text-zinc-400 mt-5 flex items-center justify-center gap-1.5">
          <ShieldCheck size={14} className="text-emerald-400" />
          <span>Bank-grade 256-bit encryption · Data is never shared or sold</span>
        </p>
      </div>
    </main>
  );
}
