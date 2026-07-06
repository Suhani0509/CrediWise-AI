/**
 * FloatingCard
 * Purpose: A card with a subtle floating/hovering visual effect.
 * Designed for use in hero sections or feature showcases where cards
 * appear to levitate above the background. Includes glassmorphism styling.
 */

import React from "react";

interface FloatingCardProps {
  /** Card content */
  children: React.ReactNode;
  /** Optional additional CSS classes */
  className?: string;
}

export const FloatingCard: React.FC<FloatingCardProps> = ({
  children,
  className = "",
}) => {
  return (
    <div
      className={`rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl shadow-2xl shadow-black/20 p-6 transition-transform duration-500 hover:-translate-y-1 ${className}`}
    >
      {children}
    </div>
  );
};
