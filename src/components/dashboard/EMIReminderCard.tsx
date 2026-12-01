"use client";

import { DashboardCard } from "./DashboardCard";
import { motion } from "framer-motion";
import { Bell, Clock, CheckCircle2, Calendar, AlertCircle } from "lucide-react";
import type { EMIItem } from "@/services/dashboard/dashboard";

interface EMIReminderCardProps {
  emiTimeline: EMIItem[];
  delay?: number;
  onOpenSchedule?: () => void;
}

export function EMIReminderCard({
  emiTimeline,
  delay = 0,
  onOpenSchedule,
}: EMIReminderCardProps) {
  const hasIncompleteSchedule = emiTimeline.some(
    (item) => item.dueDate === null || item.amount === null
  );

  return (
    <DashboardCard className="p-6 sm:p-8 flex flex-col justify-between h-full" delay={delay}>
      {/* Header */}
      <div>
        <div className="flex items-center justify-between border-b border-[#E2D7C9] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center border border-amber-200 text-amber-700">
              <Bell size={20} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#302438]">
                Upcoming EMI Timeline
              </h3>
              <p className="text-xs text-[#776F77]">
                Loan repayment calendar & automated due-date alerts
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenSchedule}
            aria-label="Manage Repayment Schedule"
            className="text-xs font-semibold px-3.5 py-1.5 rounded-full bg-[#EAE1F1] hover:bg-[#DDD2E8] text-[#76558F] border border-[#D5C6E2] flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs shrink-0"
          >
            <Calendar size={13} className="text-[#76558F]" />
            <span>Manage Repayment Schedule</span>
          </button>
        </div>

        {/* In-App Active Reminder Notification Banner */}
        {(() => {
          const triggeredReminders = emiTimeline.filter(
            (item) => item.isReminderTriggered || (item.daysLeft !== null && item.daysLeft <= (item.reminderDaysBefore ?? 3) && item.status !== "paid")
          );

          if (triggeredReminders.length === 0) return null;

          return (
            <div className="mt-4 p-3.5 rounded-2xl bg-amber-50/90 border border-amber-300/80 shadow-2xs">
              <div className="flex items-start gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-900 flex items-center justify-center shrink-0 mt-0.5">
                  <Bell size={13} className="animate-bounce" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                      Upcoming Repayment Alert
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200/70 text-amber-900 border border-amber-300">
                      {triggeredReminders.length} Due Soon
                    </span>
                  </div>
                  <div className="mt-1 space-y-1">
                    {triggeredReminders.map((r, idx) => (
                      <p key={idx} className="text-xs text-amber-900 leading-snug">
                        <strong>{r.title}</strong>
                        {r.amount !== null && ` (₹${r.amount.toLocaleString("en-IN")})`} is due in{" "}
                        <span className="font-bold text-amber-950 underline decoration-amber-400">
                          {r.daysLeft === 0 ? "today" : `${r.daysLeft} days`}
                        </span>
                        {r.dueDate && ` on ${new Date(r.dueDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}.
                      </p>
                    ))}
                  </div>
                  <p className="text-[10px] text-amber-800/80 mt-1.5 italic">
                    Note: CrediWise reminders are notification alerts only. CrediWise does not execute money transfers.
                  </p>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Content */}
        <div className="my-5">
          {emiTimeline.length === 0 ? (
            <div className="py-8 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 border border-emerald-200 flex items-center justify-center mb-3">
                <CheckCircle2 size={24} className="text-emerald-700" />
              </div>
              <h4 className="text-sm font-bold text-[#302438]">
                No Active Loan EMIs Due
              </h4>
              <p className="text-xs text-[#776F77] mt-1 max-w-xs">
                Your profile has no active outstanding loans. Maintain this record or add existing loans anytime in your profile.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {emiTimeline.map((emi, index) => {
                const isUrgent = emi.daysLeft !== null && emi.daysLeft <= 5;
                const statusBadge =
                  emi.autoDebit === true
                    ? "Auto-Debit Scheduled"
                    : isUrgent
                    ? "Pay Soon"
                    : "Schedule Pending";

                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      delay: index * 0.05 + delay,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="rounded-2xl border border-[#E2D7C9] bg-[#EAE0D3]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#EAE0D3] transition-all"
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isUrgent ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                          }`}
                      >
                        <Clock size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#302438] capitalize leading-tight">
                          {emi.title}
                        </p>
                        <p className="text-xs text-[#776F77] mt-0.5">
                          {emi.daysLeft !== null ? (
                            <>
                              Due in{" "}
                              <strong className={isUrgent ? "text-red-700" : "text-amber-800"}>
                                {emi.daysLeft} days
                              </strong>
                            </>
                          ) : (
                            <span className="text-[#776F77]">Due date unavailable</span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-base font-black text-[#302438] font-heading">
                        {emi.amount !== null
                          ? `₹${emi.amount.toLocaleString()}`
                          : "Amount unconfigured"}
                      </p>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border inline-block mt-0.5 ${
                          emi.autoDebit === true
                            ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                            : isUrgent
                            ? "bg-red-100 text-red-800 border-red-200"
                            : "bg-amber-100 text-amber-800 border-amber-200"
                        }`}
                      >
                        {statusBadge}
                      </span>
                    </div>
                  </motion.div>
                );
              })}

              {hasIncompleteSchedule && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50/60 border border-amber-200 text-xs text-amber-900 mt-2">
                  <AlertCircle size={14} className="text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    Repayment dates are not yet configured for your active credit lines. Click <strong>Manage Repayment Schedule</strong> above to add loans or set up reminder alerts.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="pt-3.5 border-t border-[#E2D7C9] flex items-center justify-between text-xs text-[#776F77]">
        <span>Payment Rule: Paying 2 days before due date protects CIBIL</span>
        <span className="text-emerald-700 font-semibold">100% On-Time Goal</span>
      </div>
    </DashboardCard>
  );
}