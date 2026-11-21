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
    <DashboardCard className="p-6 sm:p-8 flex flex-col justify-between h-full" glowColor="blue" delay={delay}>
      {/* Header */}
      <div>
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20 text-blue-400">
              <TrendingUp size={20} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white">
                Credit Score Forecast
              </h3>
              <p className="text-xs text-zinc-400">
                AI projection based on your simulated financial trajectory
              </p>
            </div>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
            90-Day Window
          </span>
        </div>

        {/* Big Score Comparison */}
        <div className="grid grid-cols-3 items-center my-6 p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
          {/* Current Score */}
          <div className="text-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
              Current
            </span>
            <div className="text-3xl sm:text-4xl font-black text-white leading-none font-heading">
              <CountUp end={currentScore} duration={1.5} delay={delay} />
            </div>
            <span className="text-[11px] text-zinc-500 font-medium mt-1 block">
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
                  <ArrowRight size={16} className="text-violet-400" />
                </motion.div>
              ))}
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-violet-400 px-2 py-0.5 rounded-full bg-violet-500/10">
              +{diff} Pts
            </span>
          </div>

          {/* Potential Score */}
          <div className="text-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-fuchsia-400 block mb-1">
              Target Score
            </span>
            <div
              className="text-3xl sm:text-4xl font-black text-fuchsia-400 leading-none font-heading"
              style={{ textShadow: "0 0 20px rgba(217, 70, 239, 0.3)" }}
            >
              <CountUp end={potentialScore} duration={1.8} delay={delay + 0.1} />
            </div>
            <span className="text-[11px] text-fuchsia-400/80 font-medium mt-1 block">
              Prime Tier
            </span>
          </div>
        </div>

        <p className="text-xs text-zinc-300 leading-relaxed">
          Reaching <strong>{potentialScore}</strong> puts you into the top tier of borrowers, qualifying you for the lowest loan interest rates and pre-approved credit cards.
        </p>
      </div>

      {/* Improvement Summary Badge */}
      <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-violet-500/10 flex items-center justify-center text-violet-400">
            <Zap size={15} />
          </div>
          <div>
            <span className="text-xs font-bold text-white block">
              +{diff} Points Opportunity
            </span>
            <span className="text-[11px] text-zinc-400 block">
              {improvement}
            </span>
          </div>
        </div>
        <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 flex items-center gap-1">
          <Sparkles size={11} /> Achievable
        </span>
      </div>
    </DashboardCard>
  );
}