"use client";

import { DashboardCard } from "./DashboardCard";
import { motion } from "framer-motion";
import { Bell, Clock, CheckCircle2, Calendar } from "lucide-react";

interface EMIItem {
  title: string;
  amount: number;
  daysLeft: number;
}

interface EMIReminderCardProps {
  emiTimeline: EMIItem[];
  delay?: number;
}

export function EMIReminderCard({ emiTimeline, delay = 0 }: EMIReminderCardProps) {
  return (
    <DashboardCard className="p-6 sm:p-8 flex flex-col justify-between h-full" glowColor="orange" delay={delay}>
      {/* Header */}
      <div>
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20 text-amber-400">
              <Bell size={20} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white">
                Upcoming EMI Timeline
              </h3>
              <p className="text-xs text-zinc-400">
                Loan repayment calendar & automated due-date alerts
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1">
            <Calendar size={12} /> Live Schedule
          </span>
        </div>

        {/* Content */}
        <div className="my-5">
          {emiTimeline.length === 0 ? (
            <div className="py-8 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-3">
                <CheckCircle2 size={24} className="text-emerald-400" />
              </div>
              <h4 className="text-sm font-bold text-white">
                No Active Loan EMIs Due
              </h4>
              <p className="text-xs text-zinc-400 mt-1 max-w-xs">
                Your profile has no active outstanding loans. Maintain this record or add existing loans anytime in your profile.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {emiTimeline.map((emi, index) => {
                const isUrgent = emi.daysLeft <= 5;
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
                    className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 flex items-center justify-between hover:bg-white/[0.04] transition-all"
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isUrgent ? "bg-red-500/15 text-red-400" : "bg-amber-500/15 text-amber-400"
                        }`}
                      >
                        <Clock size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white capitalize leading-tight">
                          {emi.title}
                        </p>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          Due in <strong className={isUrgent ? "text-red-400" : "text-amber-400"}>{emi.daysLeft} days</strong>
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-base font-black text-white font-heading">
                        ₹{emi.amount.toLocaleString()}
                      </p>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          isUrgent
                            ? "bg-red-500/10 text-red-400 border-red-500/20"
                            : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                        }`}
                      >
                        {isUrgent ? "Pay Soon" : "Auto-Debit Scheduled"}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="pt-3.5 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-400">
        <span>Payment Rule: Paying 2 days before due date protects CIBIL</span>
        <span className="text-emerald-400 font-semibold">100% On-Time Goal</span>
      </div>
    </DashboardCard>
  );
}