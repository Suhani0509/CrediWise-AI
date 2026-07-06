/**
 * BentoGrid
 * Purpose: A CSS Grid container for bento-style layouts.
 * Renders children in a responsive, asymmetric grid inspired by Linear/Vercel.
 */

import React from "react";

interface BentoGridProps {
  /** Grid items */
  children: React.ReactNode;
  /** Optional additional CSS classes */
  className?: string;
}

export const BentoGrid: React.FC<BentoGridProps> = ({
  children,
  className = "",
}) => {
  return (
    <div
      className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-[minmax(180px,auto)] ${className}`}
    >
      {children}
    </div>
  );
};
