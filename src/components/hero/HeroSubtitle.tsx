/**
 * HeroSubtitle
 * Purpose: A supporting subtitle paragraph beneath the hero heading.
 * Provides additional context or a brief value proposition.
 * This is a purely presentational server component.
 */

import React from "react";

interface HeroSubtitleProps {
  /** The subtitle text content */
  text: string;
}

export const HeroSubtitle: React.FC<HeroSubtitleProps> = ({ text }) => {
  return (
    <p className="max-w-2xl text-lg md:text-2xl text-zinc-400 leading-relaxed">
      {text}
    </p>
  );
};
