"use client";

import { motion } from "framer-motion";

interface ScoreGaugeProps {
  score: number;
  maxScore?: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export function ScoreGauge({
  score,
  maxScore = 100,
  size = 180,
  strokeWidth = 14,
  label = "Health Score",
}: ScoreGaugeProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(score / maxScore, 1);
  const dashOffset = circumference * (1 - progress);

  // Determine color based on score
  const getColor = (s: number) => {
    if (s >= 80) return { stroke: "#22c55e", glow: "rgba(34,197,94,0.6)" };
    if (s >= 65) return { stroke: "#a78bfa", glow: "rgba(167,139,250,0.6)" };
    if (s >= 50) return { stroke: "#f59e0b", glow: "rgba(245,158,11,0.6)" };
    return { stroke: "#ef4444", glow: "rgba(239,68,68,0.6)" };
  };

  const { stroke, glow } = getColor(score);

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth={strokeWidth}
        />
        {/* Progress arc */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 2, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
          style={{ filter: `drop-shadow(0 0 10px ${glow})` }}
        />
      </svg>

      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.8 }}
          className="text-5xl font-bold text-white"
          style={{ textShadow: `0 0 20px ${glow}` }}
        >
          {score}
        </motion.span>
        <span className="text-xs text-zinc-400 uppercase tracking-widest mt-1">{label}</span>
      </div>
    </div>
  );
}
