"use client";

import React from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface FloatingElementsProps extends HTMLMotionProps<"div"> {
  children: React.ReactNode;
  floatRange?: number;
  duration?: number;
}

export const FloatingElements = ({
  children,
  floatRange = 15,
  duration = 6,
  className,
  ...props
}: FloatingElementsProps) => {
  return (
    <motion.div
      animate={{
        y: [0, -floatRange, floatRange / 2, 0],
        x: [0, floatRange / 2, -floatRange / 2, 0],
        rotate: [0, 2, -2, 0],
      }}
      transition={{
        duration: duration,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className={cn("inline-block", className)}
      {...props}
    >
      {children}
    </motion.div>
  );
};
