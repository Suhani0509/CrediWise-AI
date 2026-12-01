"use client";

import { useState } from "react";
import { DashboardCard } from "./DashboardCard";
import { motion } from "framer-motion";
import { CheckCircle2, Circle, Target, Sparkles } from "lucide-react";

interface WeeklyGoalsCardProps {
  goals: string[];
  healthScore?: number;
  delay?: number;
}

export function WeeklyGoalsCard({ goals, healthScore: _healthScore, delay = 0 }: WeeklyGoalsCardProps) {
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
    <DashboardCard className="p-6 sm:p-8 flex flex-col justify-between h-full" delay={delay}>
      {/* Header */}
      <div>
        <div className="flex items-center justify-between border-b border-[#E2D7C9] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#EAE1F1] flex items-center justify-center border border-[#E2D7C9] text-[#76558F]">
              <Target size={20} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#302438]">
                Weekly Financial Habits
              </h3>
              <p className="text-xs text-[#776F77]">
                Actionable micro-goals to build your score week-by-week
              </p>
            </div>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#EAE1F1] text-[#76558F] border border-[#E2D7C9]">
            {completedCount} of {goals.length} Completed
          </span>
        </div>

        {/* Progress bar */}
        <div className="my-5 p-4 rounded-2xl bg-[#EAE0D3]/40 border border-[#E2D7C9]">
          <div className="flex justify-between text-xs text-[#776F77] font-medium mb-2">
            <span>Overall Weekly Target</span>
            <span className="text-[#76558F] font-bold">{progressPercent}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#E2D7C9] overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.5 }}
              className="h-full rounded-full bg-[#76558F]"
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
                    ? "bg-emerald-50 border-emerald-200 text-[#776F77]"
                    : "bg-[#EAE0D3]/40 border-[#E2D7C9] hover:bg-[#EAE0D3] text-[#302438]"
                }`}
              >
                <button
                  type="button"
                  className="mt-0.5 text-[#776F77] hover:text-[#302438] transition-colors"
                >
                  {isDone ? (
                    <CheckCircle2 size={18} className="text-emerald-600" />
                  ) : (
                    <Circle size={18} className="text-[#776F77]" />
                  )}
                </button>

                <div className="flex-1">
                  <p
                    className={`text-xs sm:text-sm font-medium leading-relaxed ${
                      isDone ? "line-through text-[#776F77]/70" : "text-[#302438]"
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

      <div className="mt-5 pt-3.5 border-t border-[#E2D7C9] flex items-center justify-between text-xs text-[#776F77]">
        <span>Click any habit to mark completed</span>
        <span className="text-[#76558F] font-semibold flex items-center gap-1">
          <Sparkles size={12} /> Builds Good Habits
        </span>
      </div>
    </DashboardCard>
  );
}