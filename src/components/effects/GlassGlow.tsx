/**
 * GlassGlow
 * Purpose: A reusable ambient glow orb with glassmorphism styling.
 * Use to place soft, diffused color accents behind content sections.
 * Purely decorative — non-interactive.
 */

import React from "react";

interface GlassGlowProps {
  /** The glow color (any CSS color value) */
  color?: string;
  /** The size of the glow orb (CSS value, e.g. "400px" or "30vw") */
  size?: string;
  /** Optional additional CSS classes */
  className?: string;
}

export const GlassGlow: React.FC<GlassGlowProps> = ({
  color = "rgba(168, 85, 247, 0.15)",
  size = "400px",
  className = "",
}) => {
  return (
    <div
      className={`absolute rounded-full pointer-events-none blur-[120px] ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: color,
      }}
    />
  );
};
