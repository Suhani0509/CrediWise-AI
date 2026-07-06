"use client";

import React from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface GradientOrbProps extends Omit<HTMLMotionProps<"div">, "size"> {
  color?: string;
  size?: number | string;
  blur?: number;
  opacity?: number;
  animate?: boolean;
}

export const GradientOrb = ({
  className,
  color = "rgba(124, 58, 237, 0.4)",
  size = "35vw",
  blur = 100,
  opacity = 0.5,
  animate = true,
  ...props
}: GradientOrbProps) => {
  const styles = {
    width: size,
    height: size,
    backgroundColor: color,
    filter: `blur(${blur}px)`,
    opacity,
  };

  if (!animate) {
    return (
      <motion.div
        className={cn("rounded-full pointer-events-none absolute z-0", className)}
        style={styles}
        {...props}
      />
    );
  }

  return (
    <motion.div
      animate={{
        y: [0, -30, 20, 0],
        x: [0, 20, -30, 0],
        scale: [1, 1.1, 0.9, 1],
      }}
      transition={{
        duration: 10 + Math.random() * 5,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className={cn("rounded-full pointer-events-none absolute z-0", className)}
      style={styles}
      {...props}
    />
  );
};
