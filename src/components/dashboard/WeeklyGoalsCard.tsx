"use client";

import { useState } from "react";
import { DashboardCard } from "./DashboardCard";
import { motion } from "framer-motion";
import { CheckCircle2, Circle, Target, Sparkles } from "lucide-react";

interface WeeklyGoalsCardProps {
  goals: string[];
  healthScore: number;
  delay?: number;
}

export function WeeklyGoalsCard({ goals, healthScore, delay = 0 }: WeeklyGoalsCardProps) {
  const [completedMap, setCompletedMap] = useState<Record<number, boolean>>({});

  const toggleGoal = (index: number) => {
    setCompletedMap((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const totalGoals = goals.length || 1;
  const completedCount = Object.values(completedMap).filter(Boolean).length;
  const progressPercent = Math.min(100, Math.round((completedCount / totalGoals) * 100));

  return (
    <DashboardCard className="p-6 sm:p-8 flex flex-col justify-between h-full" glowColor="purple" delay={delay}>
      {/* Header */}
      <div>
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-fuchsia-500/10 flex items-center justify-center border border-fuchsia-500/20 text-fuchsia-400">
              <Target size={20} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white">
                Weekly Financial Habits
              </h3>
              <p className="text-xs text-zinc-400">
                Actionable micro-goals to build your score week-by-week
              </p>
            </div>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-violet-500/10 text-violet-300 border border-violet-500/20">
            {completedCount} of {goals.length} Completed
          </span>
        </div>

        {/* Progress bar */}
        <div className="my-5 p-4 rounded-2xl bg-white/[0.02] border border-white/[0.04]">
          <div className="flex justify-between text-xs text-zinc-400 font-medium mb-2">
            <span>Overall Weekly Target</span>
            <span className="text-fuchsia-400 font-bold">{progressPercent}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.5 }}
              className="h-full rounded-full bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600"
            />
          </div>
        </div>

        {/* Goal Checklist */}
        <div className="space-y-3">
          {goals.map((goal, index) => {
            const isDone = !!completedMap[index];
            return (
              <motion.div
                key={index}
                onClick={() => toggleGoal(index)}
                className={`flex items-start gap-3 p-3.5 rounded-2xl border transition-all cursor-pointer ${
                  isDone
                    ? "bg-emerald-500/[0.04] border-emerald-500/30 text-zinc-300"
                    : "bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.05] text-white"
                }`}
              >
                <button
                  type="button"
                  className="mt-0.5 text-zinc-400 hover:text-white transition-colors"
                >
                  {isDone ? (
                    <CheckCircle2 size={18} className="text-emerald-400" />
                  ) : (
                    <Circle size={18} className="text-zinc-500" />
                  )}
                </button>

                <div className="flex-1">
                  <p
                    className={`text-xs sm:text-sm font-medium leading-relaxed ${
                      isDone ? "line-through text-zinc-400" : "text-zinc-200"
                    }`}
                  >
                    {goal}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      <div className="mt-5 pt-3.5 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-400">
        <span>Click any habit to mark completed</span>
        <span className="text-fuchsia-400 font-semibold flex items-center gap-1">
          <Sparkles size={12} /> Builds Good Habits
        </span>
      </div>
    </DashboardCard>
  );
}