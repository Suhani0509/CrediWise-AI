/**
 * BentoCard
 * Purpose: An individual card within a BentoGrid.
 * Supports spanning multiple columns/rows for asymmetric layouts.
 * Styled with glassmorphism and hover border glow.
 */

import React from "react";

interface BentoCardProps {
  /** Card content */
  children: React.ReactNode;
  /** Number of columns to span (default: 1) */
  colSpan?: 1 | 2 | 3;
  /** Number of rows to span (default: 1) */
  rowSpan?: 1 | 2;
  /** Optional additional CSS classes */
  className?: string;
}

const colSpanMap: Record<number, string> = {
  1: "col-span-1",
  2: "md:col-span-2",
  3: "lg:col-span-3",
};

const rowSpanMap: Record<number, string> = {
  1: "row-span-1",
  2: "row-span-2",
};

export const BentoCard: React.FC<BentoCardProps> = ({
  children,
  colSpan = 1,
  rowSpan = 1,
  className = "",
}) => {
  return (
    <div
      className={`${colSpanMap[colSpan]} ${rowSpanMap[rowSpan]} rounded-2xl border border-white/[0.08] bg-gradient-to-b from-white/[0.06] to-transparent backdrop-blur-xl p-6 hover:border-purple-500/20 transition-colors duration-300 ${className}`}
    >
      {children}
    </div>
  );
};
