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
      statusColor: utilization < 30 ? "text-emerald-800 bg-emerald-100 border-emerald-300" : "text-amber-800 bg-amber-100 border-amber-300",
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
      statusColor: debtRatio < 35 ? "text-emerald-800 bg-emerald-100 border-emerald-300" : "text-amber-800 bg-amber-100 border-amber-300",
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
      statusColor: paymentHistory >= 95 ? "text-emerald-800 bg-emerald-100 border-emerald-300" : "text-amber-800 bg-amber-100 border-amber-300",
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
      statusColor: enquiries <= 2 ? "text-emerald-800 bg-emerald-100 border-emerald-300" : "text-red-800 bg-red-100 border-red-300",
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
      statusColor: creditAge >= 3 ? "text-emerald-800 bg-emerald-100 border-emerald-300" : "text-blue-800 bg-blue-100 border-blue-300",
      description: "Length of open credit trade lines",
      target: "Longer history is better",
    },
  ];

  return (
    <DashboardCard className="p-6 sm:p-8 flex flex-col justify-between" delay={delay}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2D7C9] pb-4">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-[#302438]">
            The 5 Core Credit Scoring Factors
          </h3>
          <p className="text-xs text-[#776F77]">
            How bureaus like CIBIL and Experian evaluate your financial profile
          </p>
        </div>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#EAE1F1] text-[#76558F] border border-[#E2D7C9] self-start sm:self-auto">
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
              className="rounded-2xl border border-[#E2D7C9] bg-[#EAE0D3]/40 p-4 flex flex-col justify-between hover:bg-[#EAE0D3] transition-all group"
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

                <h4 className="text-xs font-bold text-[#302438] mt-2 leading-tight">
                  {metric.label}
                </h4>

                <p className="text-[11px] text-[#776F77] mt-1 leading-relaxed">
                  {metric.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E2D7C9] flex items-center justify-between text-[10px] text-[#776F77] font-medium">
                <span className="text-[#302438] font-semibold">{metric.target}</span>
                <span className="text-[#776F77]">{metric.weight}</span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </DashboardCard>
  );
}