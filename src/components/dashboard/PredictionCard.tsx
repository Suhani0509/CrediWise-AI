"use client";

import { DashboardCard } from "./DashboardCard";
import { motion } from "framer-motion";
import CountUp from "react-countup";
import { ArrowRight, TrendingUp, Zap, Sparkles } from "lucide-react";

interface PredictionCardProps {
  currentScore: number;
  potentialScore: number;
  delay?: number;
}

export function PredictionCard({
  currentScore,
  potentialScore,
  delay = 0,
}: PredictionCardProps) {
  const diff = potentialScore - currentScore;

  const improvement =
    diff > 60
      ? "High Score Growth"
      : diff > 30
        ? "Strong Potential Improvement"
        : "Steady Score Growth";

  return (
    <DashboardCard className="p-6 sm:p-8 flex flex-col justify-between h-full" delay={delay}>
      {/* Header */}
      <div>
        <div className="flex items-center justify-between border-b border-[#E2D7C9] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 flex items-center justify-center border border-blue-200 text-blue-700">
              <TrendingUp size={20} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#302438]">
                Credit Score Forecast
              </h3>
              <p className="text-xs text-[#776F77]">
                AI projection based on your simulated financial trajectory
              </p>
            </div>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#EAE1F1] text-[#76558F] border border-[#E2D7C9]">
            90-Day Window
          </span>
        </div>

        {/* Big Score Comparison */}
        <div className="grid grid-cols-3 items-center my-6 p-5 rounded-2xl bg-[#EAE0D3]/40 border border-[#E2D7C9]">
          {/* Current Score */}
          <div className="text-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#776F77] block mb-1">
              Current
            </span>
            <div className="text-3xl sm:text-4xl font-black text-[#302438] leading-none font-heading">
              <CountUp end={currentScore} duration={1.5} delay={delay} />
            </div>
            <span className="text-[11px] text-[#776F77] font-medium mt-1 block">
              Estimated CIBIL
            </span>
          </div>

          {/* Transition Arrows */}
          <div className="flex flex-col items-center justify-center gap-1.5">
            <div className="flex items-center">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  animate={{ opacity: [0.2, 1, 0.2] }}
                  transition={{
                    duration: 1.5,
                    delay: i * 0.15,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                >
                  <ArrowRight size={16} className="text-[#76558F]" />
                </motion.div>
              ))}
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#76558F] px-2 py-0.5 rounded-full bg-[#EAE1F1] border border-[#E2D7C9]">
              +{diff} Pts
            </span>
          </div>

          {/* Potential Score */}
          <div className="text-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#76558F] block mb-1">
              Target Score
            </span>
            <div
              className="text-3xl sm:text-4xl font-black text-[#76558F] leading-none font-heading"
            >
              <CountUp end={potentialScore} duration={1.8} delay={delay + 0.1} />
            </div>
            <span className="text-[11px] text-[#76558F] font-medium mt-1 block">
              Prime Tier
            </span>
          </div>
        </div>

        <p className="text-xs text-[#776F77] leading-relaxed">
          Reaching <strong className="text-[#302438]">{potentialScore}</strong> puts you into the top tier of borrowers, qualifying you for the lowest loan interest rates and pre-approved credit cards.
        </p>
      </div>

      {/* Improvement Summary Badge */}
      <div className="mt-5 pt-4 border-t border-[#E2D7C9] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#EAE1F1] flex items-center justify-center text-[#76558F]">
            <Zap size={15} />
          </div>
          <div>
            <span className="text-xs font-bold text-[#302438] block">
              +{diff} Points Opportunity
            </span>
            <span className="text-[11px] text-[#776F77] block">
              {improvement}
            </span>
          </div>
        </div>
        <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300 flex items-center gap-1">
          <Sparkles size={11} /> Achievable
        </span>
      </div>
    </DashboardCard>
  );
}