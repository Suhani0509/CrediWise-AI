"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useMagnetic } from "@/hooks/useMagnetic";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Play } from "lucide-react";

export const HeroActions: React.FC = () => {
  const magnetic = useMagnetic<HTMLButtonElement>();
  const { user } = useAuth();
  const router = useRouter();
  const [analyzing, setAnalyzing] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const handleAnalyzeClick = () => {
    setAnalyzing(true);
    if (user) {
      router.push("/dashboard");
    } else {
      router.push("/signup");
    }
  };

  const handleDemoClick = () => {
    setDemoLoading(true);
    router.push("/dashboard");
  };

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
          onClick={handleAnalyzeClick}
          disabled={analyzing}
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
            disabled:opacity-80
            cursor-pointer
          "
        >
          {/* Light Sweep */}
          <span
            className="
              pointer-events-none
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

          <span className="relative z-10 flex items-center gap-2">
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Redirecting...</span>
              </>
            ) : (
              <>
                <span>Analyze My Credit</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </>
            )}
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
          onClick={handleDemoClick}
          disabled={demoLoading}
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
            disabled:opacity-80
            cursor-pointer
          "
        >
          <span
            className="
              pointer-events-none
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

          <span className="relative z-10 flex items-center gap-2">
            {demoLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading Demo...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current opacity-80" />
                <span>Start Demo</span>
              </>
            )}
          </span>
        </Button>
      </motion.div>
    </motion.div>
  );
};