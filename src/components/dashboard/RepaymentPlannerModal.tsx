"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Calendar,
  X,
  Plus,
  Trash2,
  Edit2,
  Clock,
  IndianRupee,
  ShieldCheck,
  AlertCircle,
  Bell,
  CheckCircle2,
  Sparkles,
  Info,
  Loader2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  getUserLoans,
  addLoan,
  updateLoan,
  deleteLoan,
  recordPayment,
  calculateReminderDate,
  calculateDaysRemaining,
  type UserLoan,
  type LoanType,
  type LoanStatus,
} from "@/services/loans/loanService";

interface RepaymentPlannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoansUpdated?: () => void;
  fallbackActiveLoans?: string;
}

const LOAN_TYPES: LoanType[] = [
  "Home",
  "Personal",
  "Education",
  "Vehicle",
  "Credit Card",
  "Other",
];

const QUICK_INTERVALS = [1, 3, 5, 7];

export function RepaymentPlannerModal({
  isOpen,
  onClose,
  onLoansUpdated,
  fallbackActiveLoans,
}: RepaymentPlannerModalProps) {
  const [loans, setLoans] = useState<UserLoan[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"schedule" | "add" | "edit">("schedule");
  const [editingLoan, setEditingLoan] = useState<UserLoan | null>(null);

  // Form states
  const [lenderName, setLenderName] = useState("");
  const [loanType, setLoanType] = useState<LoanType>("Personal");
  const [emiAmount, setEmiAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [reminderDays, setReminderDays] = useState<number>(3);
  const [customDays, setCustomDays] = useState("");
  const [principal, setPrincipal] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [tenure, setTenure] = useState("");
  const [autoDebit, setAutoDebit] = useState(false);

  // Action status / feedback
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Load loans from Supabase
  const loadLoans = useCallback(async () => {
    setLoading(true);
    const data = await getUserLoans();
    setLoans(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadLoans();
      setActiveTab("schedule");
      setEditingLoan(null);
      setFormError(null);
      setStatusMessage(null);
    }
  }, [isOpen, loadLoans]);

  const resetForm = () => {
    setLenderName("");
    setLoanType("Personal");
    setEmiAmount("");
    setDueDate("");
    setReminderDays(3);
    setCustomDays("");
    setPrincipal("");
    setInterestRate("");
    setTenure("");
    setAutoDebit(false);
    setFormError(null);
    setEditingLoan(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    setActiveTab("add");
  };

  const handleOpenEdit = (loan: UserLoan) => {
    setEditingLoan(loan);
    setLenderName(loan.lender_name);
    setLoanType(loan.loan_type);
    setEmiAmount(String(loan.emi));
    setDueDate(loan.due_date);
    setReminderDays(loan.reminder_days_before || 3);
    setPrincipal(loan.principal ? String(loan.principal) : "");
    setInterestRate(loan.interest_rate ? String(loan.interest_rate) : "");
    setTenure(loan.tenure ? String(loan.tenure) : "");
    setAutoDebit(loan.auto_debit || false);
    setFormError(null);
    setActiveTab("edit");
  };

  // Submit Add Loan
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!lenderName.trim()) {
      setFormError("Lender or loan name is required.");
      return;
    }
    const numEmi = parseFloat(emiAmount);
    if (isNaN(numEmi) || numEmi <= 0) {
      setFormError("Please enter a valid monthly EMI amount.");
      return;
    }
    if (!dueDate) {
      setFormError("Please select the next EMI payment due date.");
      return;
    }

    const intervalDays = customDays ? parseInt(customDays, 10) : reminderDays;
    if (isNaN(intervalDays) || intervalDays < 1 || intervalDays > 30) {
      setFormError("Reminder interval must be between 1 and 30 days.");
      return;
    }

    setSubmitting(true);
    const { loan, error } = await addLoan({
      lender_name: lenderName.trim(),
      loan_type: loanType,
      emi: numEmi,
      due_date: dueDate,
      reminder_days_before: intervalDays,
      principal: principal ? parseFloat(principal) : null,
      remaining_amount: principal ? parseFloat(principal) : null,
      interest_rate: interestRate ? parseFloat(interestRate) : null,
      tenure: tenure ? parseInt(tenure, 10) : null,
      auto_debit: autoDebit,
    });

    setSubmitting(false);

    if (error || !loan) {
      setFormError(error || "Could not save loan. Please check your connection.");
      return;
    }

    setStatusMessage(`Loan "${lenderName}" added to repayment schedule.`);
    setTimeout(() => setStatusMessage(null), 4000);
    resetForm();
    setActiveTab("schedule");
    loadLoans();
    if (onLoansUpdated) onLoansUpdated();
  };

  // Submit Edit Loan
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLoan) return;
    setFormError(null);

    if (!lenderName.trim()) {
      setFormError("Lender name is required.");
      return;
    }
    const numEmi = parseFloat(emiAmount);
    if (isNaN(numEmi) || numEmi <= 0) {
      setFormError("Please enter a valid EMI amount.");
      return;
    }
    if (!dueDate) {
      setFormError("Due date is required.");
      return;
    }

    const intervalDays = customDays ? parseInt(customDays, 10) : reminderDays;

    setSubmitting(true);
    const { success, error } = await updateLoan(editingLoan.id, {
      lender_name: lenderName.trim(),
      loan_type: loanType,
      emi: numEmi,
      due_date: dueDate,
      reminder_days_before: intervalDays,
      principal: principal ? parseFloat(principal) : null,
      interest_rate: interestRate ? parseFloat(interestRate) : null,
      tenure: tenure ? parseInt(tenure, 10) : null,
      auto_debit: autoDebit,
    });
    setSubmitting(false);

    if (!success) {
      setFormError(error || "Failed to update loan details.");
      return;
    }

    setStatusMessage("Loan details successfully updated.");
    setTimeout(() => setStatusMessage(null), 4000);
    resetForm();
    setActiveTab("schedule");
    loadLoans();
    if (onLoansUpdated) onLoansUpdated();
  };

  // Delete Loan
  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to remove "${name}" from your repayment schedule?`)) {
      return;
    }
    setFormError(null);
    const { success, error } = await deleteLoan(id);
    if (success) {
      setStatusMessage(`Removed "${name}" from schedule.`);
      setTimeout(() => setStatusMessage(null), 3000);
      loadLoans();
      if (onLoansUpdated) onLoansUpdated();
    } else {
      setFormError(error || `Could not delete "${name}". Please try again.`);
    }
  };

  // Mark Paid
  const handleMarkPaid = async (id: string, name: string) => {
    setFormError(null);
    const { success, error } = await recordPayment(id);
    if (success) {
      setStatusMessage(`Recorded EMI payment for "${name}". Status marked as Paid.`);
      setTimeout(() => setStatusMessage(null), 4000);
      loadLoans();
      if (onLoansUpdated) onLoansUpdated();
    } else {
      setFormError(error || `Could not record payment for "${name}". Please try again.`);
    }
  };

  // Status badge styling helper
  const getStatusBadge = (status: LoanStatus) => {
    switch (status) {
      case "paid":
        return { label: "Paid", bg: "bg-emerald-100", text: "text-emerald-800", border: "border-emerald-300" };
      case "due_soon":
        return { label: "Due Soon", bg: "bg-amber-100", text: "text-amber-900", border: "border-amber-300" };
      case "overdue":
        return { label: "Overdue", bg: "bg-rose-100", text: "text-rose-900", border: "border-rose-300" };
      case "missed":
        return { label: "Missed", bg: "bg-red-100", text: "text-red-950", border: "border-red-300" };
      case "upcoming":
      default:
        return { label: "Upcoming", bg: "bg-[#EAE1F1]", text: "text-[#76558F]", border: "border-[#E2D7C9]" };
    }
  };

  // Any triggered reminders for in-app banner
  const activeReminders = loans.filter((l) => {
    if (l.status === "paid") return false;
    const days = calculateDaysRemaining(l.due_date);
    return days <= (l.reminder_days_before || 3);
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="repayment-planner-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/30 backdrop-blur-[2px] cursor-pointer"
            aria-hidden="true"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-2xl bg-[#FAF6EF] border border-[#E2D7C9] rounded-3xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[92vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4.5 border-b border-[#E2D7C9] bg-[#EAE0D3]/50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#76558F] text-white flex items-center justify-center shadow-xs">
                  <Calendar size={20} />
                </div>
                <div>
                  <h2 id="repayment-planner-title" className="text-base sm:text-lg font-bold text-[#302438] tracking-tight">
                    Repayment Planner &amp; Schedule
                  </h2>
                  <p className="text-xs text-[#776F77]">
                    Manual loan schedule, verified reminder dates &amp; payment tracking
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {activeTab === "schedule" ? (
                  <button
                    type="button"
                    onClick={handleOpenAdd}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#76558F] hover:bg-[#64467C] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Add Loan</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab("schedule")}
                    className="px-3 py-1.5 rounded-xl border border-[#E2D7C9] bg-[#FAF6EF] hover:bg-[#EAE0D3] text-[#302438] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Back to Schedule
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Repayment Planner"
                  className="w-9 h-9 rounded-xl border border-[#E2D7C9] bg-[#FAF6EF] hover:bg-[#EAE0D3] flex items-center justify-center text-[#776F77] hover:text-[#302438] transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Notification / Feedback Banner */}
            {statusMessage && (
              <div className="px-6 py-2.5 bg-emerald-50 border-b border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2 animate-fadeIn">
                <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                <span>{statusMessage}</span>
              </div>
            )}

            {/* Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">

              {/* ─── IN-APP ACTIVE REMINDER ALERT (If any reminder date is reached) ─── */}
              {activeReminders.length > 0 && activeTab === "schedule" && (
                <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-300 text-amber-950 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-xs text-amber-900 uppercase tracking-wider">
                    <Bell size={15} className="text-amber-700 animate-bounce" />
                    <span>Active In-App Payment Alerts</span>
                  </div>
                  {activeReminders.map((rem) => {
                    const days = calculateDaysRemaining(rem.due_date);
                    return (
                      <div key={rem.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs pt-1 border-t border-amber-200">
                        <div>
                          <strong>{rem.lender_name} ({rem.loan_type})</strong>: EMI of ₹{rem.emi.toLocaleString()} is due on {rem.due_date} ({days < 0 ? `${Math.abs(days)} days overdue` : days === 0 ? "Due today" : `in ${days} days`}).
                        </div>
                        <button
                          type="button"
                          onClick={() => handleMarkPaid(rem.id, rem.lender_name)}
                          className="self-start sm:self-auto px-2.5 py-1 rounded-lg bg-amber-200 hover:bg-amber-300 text-amber-950 font-bold text-[11px] transition-colors cursor-pointer shrink-0"
                        >
                          Mark Paid
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ─── VIEW 1: REPAYMENT SCHEDULE LIST ─── */}
              {activeTab === "schedule" && (
                <>
                  {loading ? (
                    <div className="py-16 flex flex-col items-center justify-center gap-3">
                      <Loader2 size={24} className="animate-spin text-[#76558F]" />
                      <p className="text-xs text-[#776F77] font-medium">Loading repayment records...</p>
                    </div>
                  ) : loans.length === 0 ? (
                    <div className="py-10 flex flex-col items-center justify-center text-center space-y-4">
                      <div className="w-14 h-14 rounded-3xl bg-[#EAE1F1] border border-[#E2D7C9] flex items-center justify-center text-[#76558F]">
                        <ShieldCheck size={28} />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#302438]">
                          No Loan Repayments Registered Yet
                        </h3>
                        <p className="text-xs text-[#776F77] mt-1.5 max-w-sm leading-relaxed">
                          {fallbackActiveLoans && fallbackActiveLoans !== "None"
                            ? `Your profile mentions ${fallbackActiveLoans}. Add your verified lender and due date below to generate your repayment schedule and active reminders.`
                            : "Add your active loans (Home, Personal, Vehicle, Card EMI) to track due dates, set automated reminder alerts, and protect your CIBIL standing."}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleOpenAdd}
                        className="px-5 py-2.5 rounded-xl bg-[#76558F] hover:bg-[#64467C] text-white text-xs font-semibold shadow-xs transition-all flex items-center gap-2 cursor-pointer"
                      >
                        <Plus size={16} />
                        <span>Add Your First Loan</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {loans.map((loan) => {
                        const days = calculateDaysRemaining(loan.due_date);
                        const reminderDate = calculateReminderDate(loan.due_date, loan.reminder_days_before || 3);
                        const badge = getStatusBadge(loan.status);

                        return (
                          <div
                            key={loan.id}
                            className="p-4 rounded-2xl border border-[#E2D7C9] bg-[#EAE0D3]/40 space-y-3 transition-all hover:bg-[#EAE0D3]/70"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <h4 className="text-sm font-bold text-[#302438]">
                                    {loan.lender_name}
                                  </h4>
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#FAF6EF] border border-[#E2D7C9] text-[#776F77]">
                                    {loan.loan_type}
                                  </span>
                                </div>
                                <p className="text-xs text-[#776F77] mt-0.5">
                                  Reminder alert set {loan.reminder_days_before} days before (on {reminderDate})
                                </p>
                              </div>

                              <div className="flex items-center gap-2 self-start sm:self-auto">
                                <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${badge.bg} ${badge.text} ${badge.border}`}>
                                  {badge.label}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(loan)}
                                  aria-label={`Edit ${loan.lender_name}`}
                                  className="w-7 h-7 rounded-lg border border-[#E2D7C9] bg-[#FAF6EF] hover:bg-[#EAE0D3] flex items-center justify-center text-[#776F77] hover:text-[#302438] transition-colors cursor-pointer"
                                >
                                  <Edit2 size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(loan.id, loan.lender_name)}
                                  aria-label={`Delete ${loan.lender_name}`}
                                  className="w-7 h-7 rounded-lg border border-[#E2D7C9] bg-[#FAF6EF] hover:bg-rose-50 hover:text-rose-700 flex items-center justify-center text-[#776F77] transition-colors cursor-pointer"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>

                            {/* Details Grid */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs pt-1">
                              {/* EMI Amount */}
                              <div className="p-2.5 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9]">
                                <span className="text-[10px] uppercase font-bold text-[#776F77] block mb-0.5 flex items-center gap-1">
                                  <IndianRupee size={11} /> Monthly EMI
                                </span>
                                <span className="text-sm font-bold text-[#302438]">
                                  ₹{loan.emi.toLocaleString()}
                                </span>
                              </div>

                              {/* Due Date & Remaining */}
                              <div className="p-2.5 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9]">
                                <span className="text-[10px] uppercase font-bold text-[#776F77] block mb-0.5 flex items-center gap-1">
                                  <Clock size={11} /> Next Due Date
                                </span>
                                <span className="text-sm font-bold text-[#302438]">
                                  {loan.due_date}
                                </span>
                                <span className="text-[10px] text-[#776F77] block mt-0.5">
                                  {loan.status === "paid"
                                    ? `Paid on ${loan.last_paid_date || "date"}`
                                    : days < 0
                                    ? `${Math.abs(days)} days overdue`
                                    : days === 0
                                    ? "Due today"
                                    : `${days} days remaining`}
                                </span>
                              </div>

                              {/* Principal & Rate */}
                              <div className="p-2.5 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9]">
                                <span className="text-[10px] uppercase font-bold text-[#776F77] block mb-0.5">
                                  Balance &amp; Rate
                                </span>
                                <span className="text-xs font-bold text-[#302438] block">
                                  {loan.remaining_amount ? `₹${loan.remaining_amount.toLocaleString()}` : "Not entered"}
                                </span>
                                <span className="text-[10px] text-[#776F77] block mt-0.5">
                                  {loan.interest_rate ? `${loan.interest_rate}% p.a.` : "Rate unset"}
                                </span>
                              </div>

                              {/* Auto-Debit & Payment Action */}
                              <div className="p-2.5 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9] flex flex-col justify-between">
                                <span className="text-[10px] uppercase font-bold text-[#776F77] block mb-0.5">
                                  {loan.auto_debit ? "Self-Reported Autopay" : "Manual Transfer"}
                                </span>
                                {loan.status !== "paid" ? (
                                  <button
                                    type="button"
                                    onClick={() => handleMarkPaid(loan.id, loan.lender_name)}
                                    className="w-full py-1 px-2 rounded-lg bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 text-emerald-900 font-bold text-[10px] transition-colors cursor-pointer text-center"
                                  >
                                    Mark as Paid
                                  </button>
                                ) : (
                                  <span className="text-[10px] font-bold text-emerald-700">
                                    ✓ Settled this month
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {/* ─── VIEW 2 & 3: ADD / EDIT LOAN FORM ─── */}
              {(activeTab === "add" || activeTab === "edit") && (
                <form
                  onSubmit={activeTab === "add" ? handleAddSubmit : handleEditSubmit}
                  className="space-y-4"
                >
                  <div className="border-b border-[#E2D7C9] pb-3">
                    <h3 className="text-sm font-bold text-[#302438]">
                      {activeTab === "add" ? "Register New Loan Obligation" : `Edit Loan: ${editingLoan?.lender_name}`}
                    </h3>
                    <p className="text-xs text-[#776F77]">
                      Enter your loan repayment details accurately. CrediWise will calculate your reminder alerts.
                    </p>
                  </div>

                  {formError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-800 flex items-center gap-2">
                      <AlertCircle size={15} className="shrink-0 text-red-600" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {/* Required Fields Section */}
                  <div className="space-y-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#76558F] block">
                      Required Details
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Lender Name */}
                      <div>
                        <label className="text-xs font-semibold text-[#302438] block mb-1">
                          Lender / Loan Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={lenderName}
                          onChange={(e) => setLenderName(e.target.value)}
                          placeholder="e.g. HDFC Bank, SBI, ICICI"
                          className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9] text-xs text-[#302438] focus:border-[#76558F] outline-none"
                        />
                      </div>

                      {/* Loan Type */}
                      <div>
                        <label className="text-xs font-semibold text-[#302438] block mb-1">
                          Loan Type *
                        </label>
                        <select
                          value={loanType}
                          onChange={(e) => setLoanType(e.target.value as LoanType)}
                          className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9] text-xs text-[#302438] focus:border-[#76558F] outline-none"
                        >
                          {LOAN_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t} Loan
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Monthly EMI */}
                      <div>
                        <label className="text-xs font-semibold text-[#302438] block mb-1">
                          Monthly EMI Amount (₹) *
                        </label>
                        <input
                          type="number"
                          required
                          min="1"
                          step="1"
                          value={emiAmount}
                          onChange={(e) => setEmiAmount(e.target.value)}
                          placeholder="e.g. 15000"
                          className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9] text-xs text-[#302438] focus:border-[#76558F] outline-none"
                        />
                      </div>

                      {/* Next EMI Due Date */}
                      <div>
                        <label className="text-xs font-semibold text-[#302438] block mb-1">
                          Next EMI Due Date *
                        </label>
                        <input
                          type="date"
                          required
                          value={dueDate}
                          onChange={(e) => setDueDate(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9] text-xs text-[#302438] focus:border-[#76558F] outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Reminder Configuration Section */}
                  <div className="space-y-2 pt-2 border-t border-[#E2D7C9]">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-[#302438]">
                        Reminder Alert Interval (Days Before Due Date) *
                      </label>
                      {dueDate && (
                        <span className="text-[11px] text-[#76558F] font-bold">
                          Alert Date: {calculateReminderDate(dueDate, customDays ? parseInt(customDays, 10) || 3 : reminderDays)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {QUICK_INTERVALS.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            setReminderDays(d);
                            setCustomDays("");
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                            !customDays && reminderDays === d
                              ? "bg-[#76558F] text-white border-[#76558F]"
                              : "bg-[#FAF6EF] border-[#E2D7C9] text-[#776F77] hover:bg-[#EAE0D3]"
                          }`}
                        >
                          {d} {d === 1 ? "day" : "days"} before
                        </button>
                      ))}

                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min="1"
                          max="30"
                          value={customDays}
                          onChange={(e) => setCustomDays(e.target.value)}
                          placeholder="Custom"
                          className="w-20 px-2.5 py-1.5 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9] text-xs text-[#302438] focus:border-[#76558F] outline-none text-center"
                        />
                        <span className="text-[11px] text-[#776F77]">days</span>
                      </div>
                    </div>
                  </div>

                  {/* Optional Fields Section */}
                  <div className="space-y-3 pt-2 border-t border-[#E2D7C9]">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#776F77] block">
                      Optional Loan Details
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-xs font-medium text-[#776F77] block mb-1">
                          Remaining Principal (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={principal}
                          onChange={(e) => setPrincipal(e.target.value)}
                          placeholder="e.g. 500000"
                          className="w-full px-3 py-1.5 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9] text-xs text-[#302438] focus:border-[#76558F] outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-medium text-[#776F77] block mb-1">
                          Interest Rate (% p.a.)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          value={interestRate}
                          onChange={(e) => setInterestRate(e.target.value)}
                          placeholder="e.g. 8.75"
                          className="w-full px-3 py-1.5 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9] text-xs text-[#302438] focus:border-[#76558F] outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-medium text-[#776F77] block mb-1">
                          Tenure (Months)
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={tenure}
                          onChange={(e) => setTenure(e.target.value)}
                          placeholder="e.g. 60"
                          className="w-full px-3 py-1.5 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9] text-xs text-[#302438] focus:border-[#76558F] outline-none"
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={autoDebit}
                        onChange={(e) => setAutoDebit(e.target.checked)}
                        className="rounded border-[#E2D7C9] text-[#76558F] focus:ring-0"
                      />
                      <span className="text-xs text-[#302438] font-medium">
                        Auto-Debit enabled with bank (self-reported status only)
                      </span>
                    </label>
                  </div>

                  {/* Form Action Buttons */}
                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E2D7C9]">
                    <button
                      type="button"
                      onClick={() => setActiveTab("schedule")}
                      disabled={submitting}
                      className="px-4 py-2 rounded-xl border border-[#E2D7C9] bg-[#FAF6EF] hover:bg-[#EAE0D3] text-xs font-semibold text-[#776F77] transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-2 rounded-xl bg-[#76558F] hover:bg-[#64467C] text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {submitting ? (
                        <>
                          <Loader2 size={13} className="animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <span>{activeTab === "add" ? "Save Loan Schedule" : "Update Loan"}</span>
                      )}
                    </button>
                  </div>
                </form>
              )}

            </div>

            {/* Footer with safety note */}
            <div className="px-6 py-3.5 border-t border-[#E2D7C9] bg-[#EAE0D3]/40 flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] text-[#776F77] flex items-center gap-1.5">
                <Info size={13} className="text-[#76558F] shrink-0" />
                <span>CrediWise does not execute money transfers or connect bank accounts. Reminders are in-app alerts.</span>
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9] hover:bg-[#EAE0D3] text-[#302438] text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
