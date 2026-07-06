"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface GridBackgroundProps extends React.HTMLProps<HTMLDivElement> {
  gridSize?: number;
  gridColor?: string;
  fade?: boolean;
}

export const GridBackground = ({
  className,
  gridSize = 40,
  gridColor = "rgba(255, 255, 255, 0.05)",
  fade = true,
  ...props
}: GridBackgroundProps) => {
  return (
    <div
      className={cn(
        "absolute inset-0 pointer-events-none z-0 overflow-hidden w-full h-full",
        className
      )}
      style={{
        backgroundImage: `
          linear-gradient(to right, ${gridColor} 1px, transparent 1px),
          linear-gradient(to bottom, ${gridColor} 1px, transparent 1px)
        `,
        backgroundSize: `${gridSize}px ${gridSize}px`,
        maskImage: fade ? "radial-gradient(circle at 50% 50%, black 30%, transparent 80%)" : undefined,
        WebkitMaskImage: fade ? "radial-gradient(circle at 50% 50%, black 30%, transparent 80%)" : undefined,
      }}
      {...props}
    />
  );
};
