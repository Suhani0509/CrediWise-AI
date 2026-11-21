/**
 * HeroShell
 * Purpose: The top-level shell/layout component for the hero section.
 * Composes all hero sub-components (badge, heading, subtitle, actions, scroll indicator)
 * and wraps them with visual effect layers (aurora, cursor spotlight, floating particles).
 * Client component — required by interactive effect wrappers.
 */

"use client";

import React from "react";
import {
  AuroraBackground,
  CursorSpotlight,
  FloatingParticles,
} from "@/components/effects";
import { HeroBadge } from "./HeroBadge";
import { HeroHeading } from "./HeroHeading";
import { HeroSubtitle } from "./HeroSubtitle";
import { HeroActions } from "./HeroActions";
import { HeroScrollIndicator } from "./HeroScrollIndicator";

export const HeroShell = () => {
  return (
    <AuroraBackground>
      <CursorSpotlight
        spotlightColor="rgba(168,85,247,0.20)"
        spotlightSize={500}
      >
        <FloatingParticles
          quantity={80}
          color="#a855f7"
          className="absolute inset-0 z-10"
        />

        <section className="relative w-full min-h-screen flex flex-col items-center justify-center px-4 md:px-8 py-20 text-center overflow-hidden">
          {/* Grid Overlay */}
          <div
            className="absolute inset-0 pointer-events-none z-0"
            style={{
              backgroundImage: `
                linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px),
                linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)
              `,
              backgroundSize: "56px 56px",
              maskImage:
                "radial-gradient(circle at center, black 30%, transparent 80%)",
              WebkitMaskImage:
                "radial-gradient(circle at center, black 30%, transparent 80%)",
            }}
          />

          {/* Hero Content */}
          <div className="relative z-30 max-w-5xl mx-auto flex flex-col items-center gap-8">
            <HeroBadge label="AI Financial Operating System" />
            <HeroHeading />
            <HeroSubtitle text="Redefining credit building and financial intelligence with deep-learning predictions, automated alerts, and personalized CIBIL strategies." />
            <HeroActions />
          </div>

          <HeroScrollIndicator />
        </section>
      </CursorSpotlight>
    </AuroraBackground>
  );
};