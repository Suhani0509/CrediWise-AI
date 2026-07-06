/**
 * GlassCard
 * Purpose: A general-purpose glassmorphism card.
 * Provides a frosted-glass container with a subtle border glow.
 * Use as a base card for features, testimonials, pricing, etc.
 */

import React from "react";

interface GlassCardProps {
  /** Card content */
  children: React.ReactNode;
  /** Optional additional CSS classes */
  className?: string;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = "",
}) => {
  return (
    <div
      className={`rounded-2xl border border-white/[0.08] bg-gradient-to-b from-white/10 to-white/[0.03] backdrop-blur-2xl p-6 shadow-lg shadow-black/10 ${className}`}
    >
      {children}
    </div>
  );
};
