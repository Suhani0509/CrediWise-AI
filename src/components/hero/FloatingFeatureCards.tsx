"use client";

import React from "react";
import { motion } from "framer-motion";

const cards = [
  {
    id: 1,
    icon: "⚡",
    label: "100+ AI Integrations",
    position:
      "top-28 left-[8%] xl:left-[12%] animate-float-slow",
  },
  {
    id: 2,
    icon: "🤖",
    label: "GPT Powered",
    position:
      "bottom-40 left-[10%] xl:left-[16%] animate-float-reverse",
  },
  {
    id: 3,
    icon: "🚀",
    label: "Build Faster",
    position:
      "top-1/2 right-[8%] xl:right-[12%] animate-float-small",
  },
];

export const FloatingFeatureCards = () => {
  return (
    <div className="absolute inset-0 pointer-events-none z-[15] hidden lg:block">
      {cards.map((card, index) => (
        <motion.div
          key={card.id}
          initial={{
            opacity: 0,
            y: 40,
            scale: 0.9,
          }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
          }}
          transition={{
            delay: 1 + index * 0.2,
            duration: 0.8,
            ease: [0.22, 1, 0.36, 1],
          }}
          className={`absolute ${card.position}`}
        >
          <motion.div
            whileHover={{
              scale: 1.05,
              y: -5,
            }}
            className="
              group
              flex
              items-center
              gap-3
              rounded-2xl
              border
              border-white/10
              bg-white/[0.05]
              backdrop-blur-2xl
              px-5
              py-4
              text-sm
              font-medium
              text-zinc-200
              glow-card
              premium-transition
            "
          >
            {/* Glow */}
            <div
              className="
                absolute
                inset-0
                rounded-2xl
                bg-gradient-to-r
                from-violet-500/5
                via-fuchsia-500/5
                to-blue-500/5
              "
            />

            {/* Icon */}
            <div className="relative z-10 text-xl">
              {card.icon}
            </div>

            {/* Text */}
            <div className="relative z-10 whitespace-nowrap">
              {card.label}
            </div>
          </motion.div>
        </motion.div>
      ))}
    </div>
  );
};