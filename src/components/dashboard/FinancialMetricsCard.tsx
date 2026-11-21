"use client";

import { DashboardCard } from "./DashboardCard";
import { motion } from "framer-motion";
import CountUp from "react-countup";
import {
  CreditCard,
  PiggyBank,
  Search,
  Clock,
  CheckCircle,
  HelpCircle,
} from "lucide-react";

interface FinancialMetricsCardProps {
  utilization: number;
  debtRatio: number;
  enquiries: number;
  paymentHistory: number;
  creditAge: number;
  delay?: number;
}

export function FinancialMetricsCard({
  utilization,
  debtRatio,
  enquiries,
  paymentHistory,
  creditAge,
  delay = 0,
}: FinancialMetricsCardProps) {
  const metrics = [
    {
      label: "Credit Card Utilization",
      value: utilization,
      suffix: "%",
      weight: "30% Impact",
      icon: CreditCard,
      color: "#D946EF",
      status: utilization < 30 ? "Optimal" : utilization < 50 ? "Moderate" : "Elevated",
      statusColor: utilization < 30 ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" : "text-amber-400 bg-amber-500/10 border-amber-500/20",
      description: "Balance vs total limit across all cards",
      target: "Keep below 30%",
    },
    {
      label: "Debt-to-Income Ratio",
      value: debtRatio,
      suffix: "%",
      weight: "15% Impact",
      icon: PiggyBank,
      color: "#3B82F6",
      status: debtRatio < 35 ? "Healthy" : debtRatio < 50 ? "Moderate" : "High Debt",
      statusColor: debtRatio < 35 ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" : "text-amber-400 bg-amber-500/10 border-amber-500/20",
      description: "Total liabilities vs monthly earnings",
      target: "Healthy threshold <35%",
    },
    {
      label: "Payment Track Record",
      value: paymentHistory,
      suffix: "%",
      weight: "35% Impact",
      icon: CheckCircle,
      color: "#10B981",
      status: paymentHistory >= 95 ? "Excellent" : paymentHistory >= 80 ? "Good" : "Needs Work",
      statusColor: paymentHistory >= 95 ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" : "text-amber-400 bg-amber-500/10 border-amber-500/20",
      description: "On-time EMI & card bill payment rate",
      target: "Aim for 100% on-time",
    },
    {
      label: "Recent Credit Inquiries",
      value: enquiries,
      suffix: "",
      weight: "10% Impact",
      icon: Search,
      color: "#EF4444",
      status: enquiries <= 1 ? "Minimal" : enquiries <= 3 ? "Normal" : "Excessive",
      statusColor: enquiries <= 2 ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" : "text-red-400 bg-red-500/10 border-red-500/20",
      description: "Hard checks in past 12 months",
      target: "Limit to <2 per year",
    },
    {
      label: "Average Account Age",
      value: creditAge,
      suffix: " Yrs",
      weight: "10% Impact",
      icon: Clock,
      color: "#F59E0B",
      status: creditAge >= 5 ? "Mature" : creditAge >= 3 ? "Healthy" : "Building",
      statusColor: creditAge >= 3 ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" : "text-blue-400 bg-blue-500/10 border-blue-500/20",
      description: "Length of open credit trade lines",
      target: "Longer history is better",
    },
  ];

  return (
    <DashboardCard className="p-6 sm:p-8 flex flex-col justify-between" glowColor="blue" delay={delay}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-white">
            The 5 Core Credit Scoring Factors
          </h3>
          <p className="text-xs text-zinc-400">
            How bureaus like CIBIL and Experian evaluate your financial profile
          </p>
        </div>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 self-start sm:self-auto">
          Bureau Weighted Metrics
        </span>
      </div>

      {/* 5 Spacious Columns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mt-6">
        {metrics.map((metric, index) => {
          const Icon = metric.icon;

          return (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                duration: 0.4,
                delay: index * 0.05 + delay,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 flex flex-col justify-between hover:bg-white/[0.04] transition-all group"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: `${metric.color}18` }}
                  >
                    <Icon size={16} style={{ color: metric.color }} />
                  </div>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${metric.statusColor}`}>
                    {metric.status}
                  </span>
                </div>

                <div className="text-3xl font-black leading-none font-heading mt-2" style={{ color: metric.color }}>
                  <CountUp
                    end={metric.value}
                    decimals={metric.suffix.includes("Yr") ? 1 : 0}
                    duration={1.5}
                  />
                  <span className="text-sm ml-0.5 font-bold">{metric.suffix}</span>
                </div>

                <h4 className="text-xs font-bold text-white mt-2 leading-tight">
                  {metric.label}
                </h4>

                <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
                  {metric.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-white/[0.04] flex items-center justify-between text-[10px] text-zinc-500 font-medium">
                <span className="text-zinc-400 font-semibold">{metric.target}</span>
                <span className="text-zinc-500">{metric.weight}</span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </DashboardCard>
  );
}