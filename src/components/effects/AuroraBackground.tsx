"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface AuroraBackgroundProps extends React.HTMLProps<HTMLDivElement> {
  children?: React.ReactNode;
}

export const AuroraBackground = ({
  className,
  children,
  ...props
}: AuroraBackgroundProps) => {
  return (
    <div
      className={cn(
        "relative min-h-screen w-full overflow-hidden bg-[#050816] text-white flex flex-col",
        className
      )}
      {...props}
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <motion.div
          animate={{
            x: [0, 80, -40, 0],
            y: [0, -50, 60, 0],
            scale: [1, 1.2, 0.9, 1],
          }}
          transition={{
            duration: 15,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -top-[20%] -left-[10%] w-[60vw] h-[60vw] rounded-full bg-purple-500/20 blur-[120px]"
        />
        <motion.div
          animate={{
            x: [0, -60, 50, 0],
            y: [0, 80, -40, 0],
            scale: [1, 0.85, 1.15, 1],
          }}
          transition={{
            duration: 18,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -bottom-[20%] -right-[10%] w-[55vw] h-[55vw] rounded-full bg-pink-500/20 blur-[120px]"
        />
        <motion.div
          animate={{
            x: [0, 100, -80, 0],
            y: [0, 40, -60, 0],
            scale: [1, 1.3, 0.8, 1],
          }}
          transition={{
            duration: 22,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute top-[20%] right-[10%] w-[50vw] h-[50vw] rounded-full bg-blue-500/20 blur-[120px]"
        />
      </div>
      <div className="relative z-10 flex-1 w-full flex flex-col">
        {children}
      </div>
    </div>
  );
};
