"use client";

import { useState } from "react";
import { Bot, Sparkles, MessageCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { AICoachDrawer } from "@/components/dashboard/AICoachDrawer";
import type { DashboardData } from "@/services/dashboard/dashboard";

const DEMO_VISITOR_DASHBOARD: DashboardData = {
  name: "Visitor",
  healthScore: 82,
  cibilScore: 750,
  trend: 12,
  loanReadiness: 78,
  utilization: 22,
  monthlyIncome: 85000,
  activeLoans: "Personal Loan (₹15,400 / mo)",
  recommendations: [
    "Keep revolving card utilization under 30% to maximize your credit standing.",
    "Pay revolving balances 3-5 days before the statement generation date.",
  ],
  aiMessage:
    "Hey! I'm Rollie 👋 I'm here to help you understand your credit health, make sense of your loans and work towards your financial goals. What would you like to figure out today?",
  emiTimeline: [
    {
      title: "HDFC Personal Loan",
      amount: 15400,
      dueDate: "2026-12-05",
      daysLeft: 6,
      autoDebit: true,
      status: "Upcoming",
    },
  ],
  metrics: {
    debtRatio: 25,
    creditAge: 4,
    enquiries: 1,
    paymentHistory: 100,
  },
  weeklyGoals: [
    "Maintain card balances under safe thresholds",
    "Review manual repayment timeline",
  ],
};

interface AskRollieBubbleProps {
  /**
   * If provided, clicking the bubble triggers this callback (e.g. In CreditDashboard
   * where the drawer is controlled at page level).
   */
  onClick?: () => void;
  /**
   * Controlled open state from parent. If true, the bubble is hidden to avoid overlapping the drawer.
   */
  isOpen?: boolean;
  /**
   * Optional custom dashboard context. Defaults to DEMO_VISITOR_DASHBOARD if not provided.
   */
  dashboard?: DashboardData | null;
}

export function AskRollieBubble({
  onClick,
  isOpen: parentIsOpen,
  dashboard,
}: AskRollieBubbleProps) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);

  const isDrawerOpen = parentIsOpen !== undefined ? parentIsOpen : internalIsOpen;

  const handleToggle = () => {
    if (onClick) {
      onClick();
    } else {
      setInternalIsOpen((prev) => !prev);
    }
  };

  const handleClose = () => {
    setInternalIsOpen(false);
  };

  return (
    <>
      <AnimatePresence>
        {!isDrawerOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 16 }}
            transition={{ type: "spring", stiffness: 350, damping: 25 }}
            className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-40 flex items-center"
          >
            <button
              type="button"
              onClick={handleToggle}
              aria-label="Open Ask Rollie AI Financial Assistant"
              className="group relative flex items-center gap-2.5 px-4 py-3 sm:px-4.5 sm:py-3.5 rounded-full bg-[#76558F] text-[#FAF6EF] shadow-lg shadow-[#76558F]/25 hover:bg-[#64467C] hover:shadow-xl hover:shadow-[#76558F]/35 active:scale-95 transition-all duration-200 border border-[#FAF6EF]/25 cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-[#76558F]/40 focus:ring-offset-2"
            >
              {/* Avatar with Live Indicator */}
              <div className="relative shrink-0">
                <div className="w-8 h-8 rounded-full bg-[#FAF6EF]/15 border border-[#FAF6EF]/20 flex items-center justify-center text-[#FAF6EF] group-hover:scale-105 transition-transform">
                  <Bot size={18} />
                </div>
                {/* Pulsing online status dot */}
                <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#EAE1F1] opacity-80" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400 border border-[#76558F]" />
                </span>
              </div>

              {/* Text Label */}
              <div className="flex flex-col text-left pr-0.5 select-none">
                <span className="text-xs font-bold tracking-tight text-[#FAF6EF] leading-tight flex items-center gap-1.5">
                  Ask Rollie
                  <Sparkles size={12} className="text-[#EAE1F1] group-hover:rotate-12 transition-transform duration-300" />
                </span>
                <span className="text-[10px] text-[#EAE1F1]/85 font-medium leading-tight hidden sm:inline">
                  AI Financial Assistant
                </span>
              </div>

              {/* Floating speech bubble indicator on hover / mobile */}
              <div className="hidden sm:flex items-center justify-center pl-0.5 text-[#EAE1F1]/70 group-hover:text-[#FAF6EF] transition-colors">
                <MessageCircle size={15} />
              </div>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* When standalone (no parent onClick provided), manage internal drawer */}
      {!onClick && (
        <AICoachDrawer
          isOpen={internalIsOpen}
          onClose={handleClose}
          dashboard={dashboard ?? DEMO_VISITOR_DASHBOARD}
        />
      )}
    </>
  );
}
