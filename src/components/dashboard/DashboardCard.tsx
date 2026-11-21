"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface DashboardCardProps {
  children: ReactNode;
  className?: string;
  glowColor?: "purple" | "blue" | "green" | "orange" | "pink";
  delay?: number;
  span?: "1" | "2";
}

const glowMap = {
  purple: "hover:shadow-[0_20px_80px_rgba(139,92,246,0.20)] hover:border-violet-500/30",
  blue:   "hover:shadow-[0_20px_80px_rgba(59,130,246,0.20)] hover:border-blue-500/30",
  green:  "hover:shadow-[0_20px_80px_rgba(34,197,94,0.20)]  hover:border-emerald-500/30",
  orange: "hover:shadow-[0_20px_80px_rgba(249,115,22,0.20)] hover:border-orange-500/30",
  pink:   "hover:shadow-[0_20px_80px_rgba(236,72,153,0.20)] hover:border-fuchsia-500/30",
};

export function DashboardCard({
  children,
  className,
  glowColor = "purple",
  delay = 0,
}: DashboardCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{
        duration: 0.5,
        delay,
        ease: [0.16, 1, 0.3, 1], // premium ease-out
      }}
      whileHover={{ y: -4, scale: 1.01 }}
      className={cn(
        "relative overflow-hidden rounded-[24px]",
        "border border-[rgba(255,255,255,0.08)]",
        "bg-[rgba(17,18,33,0.82)] backdrop-blur-[18px]",
        "shadow-[0_20px_60px_rgba(0,0,0,0.45)]",
        "transition-all duration-[350ms] ease-out cursor-default",
        "p-[28px]",
        "before:absolute before:inset-0 before:rounded-[24px]",
        "before:bg-[radial-gradient(circle_at_top_left,rgba(139,92,246,0.04),transparent_60%)]",
        "before:pointer-events-none",
        glowMap[glowColor],
        className
      )}
    >
      {/* Subtle inner top border */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/5 to-transparent pointer-events-none" />
      {children}
    </motion.div>
  );
}
