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

export function DashboardCard({
  children,
  className,
  delay = 0,
}: DashboardCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.35,
        delay,
        ease: "easeOut",
      }}
      className={cn(
        "rounded-2xl border border-[#E2D7C9] bg-[#FAF6EF] text-[#302438] shadow-xs p-6 sm:p-7 relative transition-all",
        className
      )}
    >
      {children}
    </motion.div>
  );
}
