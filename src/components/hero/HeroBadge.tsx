"use client";

import React from "react";
import { motion } from "framer-motion";

interface HeroBadgeProps {
  label: string;
}

export const HeroBadge: React.FC<HeroBadgeProps> = ({ label }) => {
  return (
    <motion.div
      initial={{
        opacity: 0,
        y: -20,
        scale: 0.9,
      }}
      animate={{
        opacity: 1,
        y: [0, -4, 0],
        scale: 1,
      }}
      transition={{
        opacity: {
          duration: 0.8,
        },
        scale: {
          duration: 0.8,
        },
        y: {
          duration: 4,
          repeat: Infinity,
          ease: "easeInOut",
        },
      }}
      whileHover={{
        y: -4,
        scale: 1.03,
      }}
      className="
        group
        relative
        flex
        items-center
        gap-3
        overflow-hidden
        rounded-full
        border
        border-white/10
        bg-white/[0.05]
        px-6
        py-2.5
        text-sm
        font-medium
        text-zinc-300
        backdrop-blur-2xl
        glow-card
        premium-transition
      "
    >
      {/* Animated shine */}
      <div
        className="
          absolute
          inset-0
          opacity-0
          group-hover:opacity-100
          premium-transition
          bg-gradient-to-r
          from-transparent
          via-white/10
          to-transparent
          -translate-x-full
          group-hover:translate-x-full
          duration-1000
        "
      />

      {/* Pulse Dot */}
      <div className="relative flex h-3 w-3 items-center justify-center">
        <span
          className="
            absolute
            h-3
            w-3
            rounded-full
            bg-violet-400/40
            animate-ping
          "
        />

        <span
          className="
            relative
            h-2
            w-2
            rounded-full
            bg-violet-400
            shadow-[0_0_12px_rgba(168,85,247,0.8)]
          "
        />
      </div>

      <span className="relative z-10">
        {label}
      </span>
    </motion.div>
  );
};