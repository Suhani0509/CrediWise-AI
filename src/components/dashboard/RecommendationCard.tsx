"use client";

import { DashboardCard } from "./DashboardCard";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  TrendingUp,
  ChevronRight,
} from "lucide-react";

interface RecommendationCardProps {
  recommendations: string[];
  utilization: number;
  delay?: number;
}

export function RecommendationCard({
  recommendations,
  utilization,
  delay = 0,
}: RecommendationCardProps) {

  const items = recommendations.map((text, index) => {

    let priority: "High" | "Medium" | "Low" = "Low";
    let gain = 5;

    if (
      text.toLowerCase().includes("utilization")
    ) {
      priority = utilization > 60 ? "High" : "Medium";
      gain = 22;
    }

    if (
      text.toLowerCase().includes("emi")
    ) {
      priority = "High";
      gain = 18;
    }

    if (
      text.toLowerCase().includes("loan")
    ) {
      priority = "Medium";
      gain = 10;
    }

    return {
      id: index,
      priority,
      title: text,
      description:
        priority === "High"
          ? "Immediate action recommended."
          : priority === "Medium"
            ? "Improving this can positively affect your credit profile."
            : "Maintain this habit to keep your score healthy.",
      gain,
    };

  });

  const priorityConfig = {
    High: {
      color: "#f87171",
      bg: "bg-red-500/10",
      border: "border-red-500/20",
      label: "HIGH",
    },
    Medium: {
      color: "#f59e0b",
      bg: "bg-amber-500/10",
      border: "border-amber-500/20",
      label: "MED",
    },
    Low: {
      color: "#60a5fa",
      bg: "bg-blue-500/10",
      border: "border-blue-500/20",
      label: "LOW",
    },
  };

  return (
    <DashboardCard
      className="p-7"
      glowColor="pink"
      delay={delay}
    >

      <div className="flex items-center justify-between mb-5">

        <div>

          <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">

            AI Recommendations

          </p>

          <h3 className="text-base font-bold text-white">

            Personalized Strategy

          </h3>

        </div>

        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20">

          <AlertTriangle
            size={12}
            className="text-red-400"
          />

          <span className="text-[11px] text-red-400 font-bold">

            {items.filter(
              (i) => i.priority === "High"
            ).length}{" "}
            Critical

          </span>

        </div>

      </div>

      <div className="space-y-3">

        {items.map((item, index) => {

          const cfg =
            priorityConfig[item.priority];

          return (

            <motion.div

              key={item.id}

              initial={{
                opacity: 0,
                x: -20,
              }}

              whileInView={{
                opacity: 1,
                x: 0,
              }}

              viewport={{
                once: true,
              }}

              transition={{
                duration: .5,
                delay: index * .1 + delay,
              }}

              className="group flex items-start gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.05]"

            >

              <div
                className={`${cfg.bg} ${cfg.border} border rounded-lg px-2 py-1 text-[10px] font-black`}
                style={{
                  color: cfg.color,
                }}
              >
                {cfg.label}
              </div>

              <div className="flex-1">

                <p className="text-sm font-semibold text-white">

                  {item.title}

                </p>

                <p className="text-xs text-zinc-400 mt-1">

                  {item.description}

                </p>

              </div>

              <div className="flex items-center gap-1">

                <TrendingUp
                  size={12}
                  className="text-emerald-400"
                />

                <span className="text-xs font-bold text-emerald-400">

                  +{item.gain}

                </span>

                <ChevronRight
                  size={12}
                  className="text-zinc-500"
                />

              </div>

            </motion.div>

          );

        })}

      </div>

    </DashboardCard>
  );
}