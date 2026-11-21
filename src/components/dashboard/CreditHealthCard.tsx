"use client";

import { DashboardCard } from "./DashboardCard";
import { ScoreGauge } from "./ScoreGauge";
import { motion } from "framer-motion";
import { TrendingUp, ShieldCheck } from "lucide-react";

interface CreditHealthCardProps {
  score: number;
  trend: number;
  grade: string;
  utilization: number;
  paymentHistory: number;
  loanReadiness: number;
  delay?: number;
}

export function CreditHealthCard({
  score,
  trend,
  grade,
  utilization,
  paymentHistory,
  delay = 0,
}: CreditHealthCardProps) {
  // Estimate credit age based on score calculation mapping
  const estimatedCreditAge = score >= 85 ? 8 : score >= 70 ? 6 : score >= 55 ? 4 : 2;
  
  // Estimate debt ratio from utilization and score metrics
  const estimatedDebtRatio = Math.max(10, Math.min(95, Math.round(utilization * 0.8 + (100 - score) * 0.2)));

  const metricBars = [
    {
      label: "Payment History",
      value: paymentHistory,
      displayValue: `${paymentHistory}%`,
      color: "#10B981", // Green
    },
    {
      label: "Credit Utilization",
      value: utilization,
      displayValue: `${utilization}%`,
      color: "#7C3AED", // Purple
    },
    {
      label: "Debt Ratio",
      value: estimatedDebtRatio,
      displayValue: `${estimatedDebtRatio}%`,
      color: "#F59E0B", // Orange
    },
    {
      label: "Credit Age",
      value: Math.round((estimatedCreditAge / 10) * 100),
      displayValue: `${estimatedCreditAge} Yr`,
      color: "#3B82F6", // Blue
    },
  ];

  return (
    <DashboardCard
      className="h-full p-[28px] flex flex-col justify-between"
      glowColor="purple"
      delay={delay}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[12px] font-semibold tracking-[0.2em] uppercase text-[#9CA3AF]">
            Credit Health
          </p>
          <h3 className="text-[16px] font-bold text-white mt-0.5 leading-none">
            Score Analysis
          </h3>
        </div>

        <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#10B981]/15 border border-[#10B981]/25">
          <ShieldCheck size={11} className="text-[#10B981]" />
          <span className="text-[9px] font-bold text-[#10B981] uppercase tracking-wider">
            Verified
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-4 flex-1 mt-3 justify-center">
        {/* Score Gauge & badges */}
        <div className="flex items-center justify-between bg-white/[0.01] border border-white/[0.04] p-3 rounded-2xl">
          <ScoreGauge
            score={score}
            size={100}
            strokeWidth={8}
            label="Score"
          />

          <div className="flex flex-col gap-2 text-right">
            <span className="text-[12px] font-black text-white leading-none">
              Standing: <span className="text-[#D946EF]">{grade}</span>
            </span>
            <div className="flex items-center gap-1 justify-end">
              <div className="flex items-center gap-0.5 px-2 py-0.5 rounded bg-[#10B981]/10 text-[#10B981]">
                <TrendingUp size={10} />
                <span className="text-[9px] font-bold">
                  {trend >= 0 ? `+${trend}` : trend} pts
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Progress Bars */}
        <div className="space-y-2">
          {metricBars.map((metric, i) => (
            <div key={metric.label} className="flex flex-col">
              <div className="flex justify-between items-center mb-0.5 text-[10px]">
                <span className="text-[#9CA3AF] font-bold uppercase tracking-wider">
                  {metric.label}
                </span>
                <span className="font-bold text-white">
                  {metric.displayValue}
                </span>
              </div>
              <div className="w-full h-1 rounded-full bg-white/5 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  whileInView={{ width: `${metric.value}%` }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.8,
                    delay: delay + 0.1 + i * 0.05,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="h-full rounded-full"
                  style={{
                    backgroundColor: metric.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardCard>
  );
}