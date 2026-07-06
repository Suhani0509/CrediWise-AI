"use client";

import React from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useMagnetic } from "@/hooks/useMagnetic";

export const HeroActions: React.FC = () => {
  const magnetic = useMagnetic();

  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 30,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        delay: 0.7,
        duration: 0.8,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="flex flex-col sm:flex-row gap-5 mt-2"
    >
      {/* Primary CTA */}
      <motion.div
        whileTap={{
          scale: 0.97,
        }}
      >
        <Button
          ref={magnetic.ref}
          onMouseMove={magnetic.handleMouseMove}
          onMouseLeave={magnetic.handleMouseLeave}
          className="
            group
            relative
            h-14
            rounded-full
            px-8
            overflow-hidden
            bg-gradient-to-r
            from-violet-600
            via-purple-600
            to-fuchsia-600
            text-white
            font-medium
            glow-button
            premium-transition
            hover:scale-[1.03]
            hover:shadow-[0_0_60px_rgba(168,85,247,0.45)]
          "
        >
          {/* Light Sweep */}
          <span
            className="
              absolute
              inset-0
              -translate-x-full
              bg-gradient-to-r
              from-transparent
              via-white/20
              to-transparent
              group-hover:translate-x-full
              duration-1000
            "
          />

          <span className="relative z-10">
            Analyze My Credit
          </span>
        </Button>
      </motion.div>

      {/* Secondary CTA */}
      <motion.div
        whileTap={{
          scale: 0.97,
        }}
      >
        <Button
          variant="outline"
          className="
            group
            relative
            h-14
            rounded-full
            px-8
            overflow-hidden
            border
            border-white/10
            bg-white/[0.05]
            backdrop-blur-2xl
            text-zinc-200
            premium-transition
            hover:bg-white/[0.08]
            hover:border-white/20
            hover:-translate-y-1
            hover:shadow-[0_20px_50px_rgba(255,255,255,0.05)]
          "
        >
          <span
            className="
              absolute
              inset-0
              opacity-0
              group-hover:opacity-100
              bg-gradient-to-r
              from-transparent
              via-white/10
              to-transparent
              -translate-x-full
              group-hover:translate-x-full
              duration-1000
            "
          />

          <span className="relative z-10">
            Start Demo
          </span>
        </Button>
      </motion.div>
    </motion.div>
  );
};