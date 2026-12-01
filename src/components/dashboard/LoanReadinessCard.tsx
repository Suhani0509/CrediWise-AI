"use client";

import { DashboardCard } from "./DashboardCard";
import { motion } from "framer-motion";
import {
  Home,
  Car,
  GraduationCap,
  ShieldCheck,
} from "lucide-react";

interface LoanReadinessCardProps {
  loanReadiness: number;
  monthlyIncome: number;
  activeLoans: string;
  healthScore?: number;
  utilization: number;
  delay?: number;
}

export function LoanReadinessCard({
  loanReadiness,
  monthlyIncome,
  activeLoans,
  healthScore: _healthScore,
  utilization,
  delay = 0,
}: LoanReadinessCardProps) {
  const estimatedHomeLoan = Math.round(monthlyIncome * 60);
  const estimatedCarLoan = Math.round(monthlyIncome * 12);
  const estimatedEducationLoan = Math.round(monthlyIncome * 20);

  const loans = [
    {
      type: "Home Loan",
      icon: Home,
      readiness: Math.max(0, loanReadiness - 5),
      eligible: `₹${estimatedHomeLoan.toLocaleString()}`,
      color: "#10B981", // Green
      description: "Based on 5-year income multiplier",
    },
    {
      type: "Car Loan",
      icon: Car,
      readiness: Math.min(100, loanReadiness + 8),
      eligible: `₹${estimatedCarLoan.toLocaleString()}`,
      color: "#3B82F6", // Blue
      description: "Standard vehicle finance eligibility",
    },
    {
      type: "Personal / Education Loan",
      icon: GraduationCap,
      readiness: Math.max(0, loanReadiness - 10),
      eligible: `₹${estimatedEducationLoan.toLocaleString()}`,
      color: "#7C3AED", // Purple
      description: "Unsecured credit line capacity",
    },
  ];

  function getStatus(score: number) {
    if (score >= 80) return { label: "Pre-Approved", color: "text-emerald-800", bg: "bg-emerald-100", border: "border-emerald-300" };
    if (score >= 65) return { label: "Eligible", color: "text-blue-800", bg: "bg-blue-100", border: "border-blue-300" };
    if (score >= 50) return { label: "Needs Work", color: "text-amber-800", bg: "bg-amber-100", border: "border-amber-300" };
    return { label: "High Risk", color: "text-red-800", bg: "bg-red-100", border: "border-red-300" };
  }

  return (
    <DashboardCard className="p-6 sm:p-8 flex flex-col justify-between h-full" delay={delay}>
      {/* Header */}
      <div>
        <div className="flex items-center justify-between border-b border-[#E2D7C9] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center border border-emerald-200 text-emerald-700">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#302438]">
                Bank Loan Eligibility
              </h3>
              <p className="text-xs text-[#776F77]">
                AI borrowing capacity estimate based on current leverage
              </p>
            </div>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#EAE0D3]/60 text-[#302438] border border-[#E2D7C9] capitalize">
            Active: {activeLoans || "None"}
          </span>
        </div>

        {/* Loan Product Breakdown */}
        <div className="space-y-4 my-5">
          {loans.map((loan, i) => {
            const Icon = loan.icon;
            const status = getStatus(loan.readiness);

            return (
              <div key={loan.type} className="p-3.5 rounded-2xl bg-[#EAE0D3]/40 border border-[#E2D7C9] hover:bg-[#EAE0D3] transition-all">
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                      style={{ background: `${loan.color}15` }}
                    >
                      <Icon size={16} style={{ color: loan.color }} />
                    </div>
                    <div>
                      <span className="text-sm font-bold text-[#302438] block leading-tight">
                        {loan.type}
                      </span>
                      <span className="text-xs text-[#776F77] block mt-0.5">
                        Capacity: <strong className="text-[#302438]">{loan.eligible}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="text-right flex items-center gap-2">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${status.bg} ${status.color} ${status.border}`}>
                      {status.label}
                    </span>
                    <span className="text-sm font-black text-[#302438]">
                      {loan.readiness}%
                    </span>
                  </div>
                </div>

                {/* Clean Progress Bar */}
                <div className="w-full h-1.5 rounded-full bg-[#E2D7C9] overflow-hidden mt-2">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${loan.readiness}%` }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.8,
                      delay: delay + i * 0.1,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: loan.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Summary */}
      <div className="mt-4 pt-3.5 border-t border-[#E2D7C9] flex items-center justify-between text-xs text-[#776F77]">
        <span>Overall Loan Readiness: <strong className="text-[#302438]">{loanReadiness}%</strong></span>
        <span>Utilization: <strong className={utilization > 30 ? "text-amber-800" : "text-emerald-800"}>{utilization}%</strong></span>
      </div>
    </DashboardCard>
  );
}