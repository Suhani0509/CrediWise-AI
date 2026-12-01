"use client";

import { useEffect } from "react";
import {
  Calendar,
  X,
  Clock,
  IndianRupee,
  ShieldCheck,
  AlertCircle,
  FileQuestion,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { EMIItem } from "@/services/dashboard/dashboard";

interface EMIScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  emiTimeline: EMIItem[];
  activeLoans: string;
}

export function EMIScheduleModal({
  isOpen,
  onClose,
  emiTimeline,
  activeLoans,
}: EMIScheduleModalProps) {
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

  const hasConfiguredSchedule = emiTimeline.some(
    (item) => item.dueDate !== null || item.amount !== null
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="emi-schedule-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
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

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-lg bg-[#FAF6EF] border border-[#E2D7C9] rounded-3xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#E2D7C9] bg-[#EAE0D3]/40">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700">
                  <Calendar size={18} />
                </div>
                <div>
                  <h2 id="emi-schedule-title" className="text-base font-bold text-[#302438] tracking-tight">
                    EMI Repayment Schedule
                  </h2>
                  <p className="text-xs text-[#776F77]">
                    Live repayment timeline and verified due dates
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Schedule"
                className="w-9 h-9 rounded-xl border border-[#E2D7C9] bg-[#FAF6EF] hover:bg-[#EAE0D3] flex items-center justify-center text-[#776F77] hover:text-[#302438] transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-4">
              {emiTimeline.length === 0 ? (
                <div className="py-8 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700">
                    <ShieldCheck size={24} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#302438]">
                      No Outstanding Loans Registered
                    </h3>
                    <p className="text-xs text-[#776F77] mt-1 max-w-sm">
                      Your financial profile currently has no active loans. When you take or link a loan, repayment schedules and automated calendar reminders will be displayed here.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {emiTimeline.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-2xl border border-[#E2D7C9] bg-[#EAE0D3]/40 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-[#302438] capitalize">
                            {item.title}
                          </span>
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full border bg-amber-50 text-amber-800 border-amber-200">
                            {item.autoDebit === true
                              ? "Auto-Debit Enrolled"
                              : item.daysLeft !== null && item.daysLeft <= 5
                              ? "Due Soon"
                              : "Schedule Unlinked"}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs">
                          {/* Amount */}
                          <div className="p-2.5 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9]">
                            <span className="text-[10px] uppercase font-bold text-[#776F77] block mb-0.5 flex items-center gap-1">
                              <IndianRupee size={11} /> EMI Installment
                            </span>
                            <span className="text-sm font-bold text-[#302438]">
                              {item.amount !== null
                                ? `₹${item.amount.toLocaleString()}`
                                : "Amount unconfigured"}
                            </span>
                          </div>

                          {/* Due Date & Days Remaining */}
                          <div className="p-2.5 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9]">
                            <span className="text-[10px] uppercase font-bold text-[#776F77] block mb-0.5 flex items-center gap-1">
                              <Clock size={11} /> Due Date
                            </span>
                            <span className="text-sm font-bold text-[#302438]">
                              {item.dueDate
                                ? item.dueDate
                                : "Due date unavailable"}
                            </span>
                            <span className="text-[10px] text-[#776F77] block mt-0.5">
                              {item.daysLeft !== null
                                ? `${item.daysLeft} days remaining`
                                : "No schedule set"}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {!hasConfiguredSchedule && (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                      <AlertCircle size={15} className="text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <strong className="block font-bold">
                          Repayment Dates Not Configured
                        </strong>
                        <span>
                          Your profile lists active credit lines ({activeLoans}), but individual lender repayment due dates and auto-debit mandates have not been configured. To ensure exact schedule accuracy, connect your bank account or specify loan due dates in profile settings.
                        </span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-[#E2D7C9] bg-[#EAE0D3]/40 flex items-center justify-between">
              <span className="text-[11px] text-[#776F77] flex items-center gap-1">
                <FileQuestion size={13} className="text-[#76558F]" />
                Strict verified data only · No estimates
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-[#76558F] hover:bg-[#64467C] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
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
