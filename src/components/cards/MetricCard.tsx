/**
 * MetricCard
 * Purpose: A compact glassmorphism card optimized for displaying a single metric.
 * Ideal for stats sections, dashboards, or key performance indicators.
 * Accepts children for flexible content, or use the typed props for structured layout.
 */

import React from "react";

interface MetricCardProps {
  /** Card content (overrides label/value if provided) */
  children?: React.ReactNode;
  /** Metric label (e.g. "Active Users") */
  label?: string;
  /** Metric value (e.g. "12.4K") */
  value?: string;
  /** Optional additional CSS classes */
  className?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  children,
  label,
  value,
  className = "",
}) => {
  return (
    <div
      className={`rounded-xl border border-white/[0.08] bg-white/5 backdrop-blur-xl p-5 flex flex-col gap-2 ${className}`}
    >
      {children ?? (
        <>
          {label && (
            <span className="text-xs uppercase tracking-widest text-zinc-500">
              {label}
            </span>
          )}
          {value && (
            <span className="text-3xl font-bold text-white">{value}</span>
          )}
        </>
      )}
    </div>
  );
};
