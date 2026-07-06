"use client";

import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

export const HeroScrollIndicator = () => {
  return (
    <motion.div
      initial={{
        opacity: 0,
      }}
      animate={{
        opacity: 1,
        y: [0, 10, 0],
      }}
      transition={{
        opacity: {
          delay: 1.4,
          duration: 1,
        },
        y: {
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut",
        },
      }}
      className="
        absolute
        bottom-10
        left-1/2
        -translate-x-1/2
        flex
        flex-col
        items-center
        gap-2
        text-zinc-500
        z-30
      "
    >
      <span className="text-xs uppercase tracking-[0.25em]">
        Scroll
      </span>

      <ChevronDown size={22} />
    </motion.div>
  );
};