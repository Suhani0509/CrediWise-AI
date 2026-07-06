/**
 * MouseParallaxLayer
 * Purpose: A wrapper that applies subtle parallax movement to its children
 * based on the cursor position. Creates a sense of depth and responsiveness.
 * Client component — tracks mouse position via the useParallax hook.
 */

"use client";

import React from "react";
import { useParallax } from "@/hooks";

interface MouseParallaxLayerProps {
  /** Content to apply the parallax effect to */
  children: React.ReactNode;
  /** Movement intensity multiplier (default: 20) */
  intensity?: number;
  /** Optional additional CSS classes */
  className?: string;
}

export const MouseParallaxLayer: React.FC<MouseParallaxLayerProps> = ({
  children,
  intensity = 20,
  className = "",
}) => {
  const { x, y } = useParallax(intensity);

  return (
    <div
      className={`will-change-transform ${className}`}
      style={{
        transform: `translate(${x}px, ${y}px)`,
        transition: "transform 0.15s ease-out",
      }}
    >
      {children}
    </div>
  );
};
