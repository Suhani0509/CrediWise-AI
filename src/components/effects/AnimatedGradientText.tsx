"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface AnimatedGradientTextProps extends React.HTMLProps<HTMLSpanElement> {
  children: React.ReactNode;
  colors?: string[];
  speed?: number;
}

export const AnimatedGradientText = ({
  children,
  colors = ["#7C3AED", "#EC4899", "#3B82F6", "#7C3AED"],
  speed = 8,
  className,
  ...props
}: AnimatedGradientTextProps) => {
  return (
    <span
      className={cn(
        "bg-clip-text text-transparent bg-[length:300%_auto] font-bold",
        className
      )}
      style={{
        backgroundImage: `linear-gradient(to right, ${colors.join(", ")})`,
        animation: `gradient-shift ${speed}s ease infinite`,
      }}
      {...props}
    >
      {children}
    </span>
  );
};
