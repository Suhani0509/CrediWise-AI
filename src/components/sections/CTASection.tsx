/**
 * CTASection
 * Purpose: A prominent call-to-action section encouraging users to sign up or get started.
 * Positioned towards the bottom of the page to capture engaged visitors.
 * Features a gradient background, compelling headline, and action buttons.
 */

import React from "react";
import { Button } from "@/components/ui/button";

export const CTASection: React.FC = () => {
  return (
    <section className="relative w-full py-32 px-4 md:px-8 bg-[#050816] overflow-hidden">
      {/* Background gradient accent */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[60vw] h-[40vw] rounded-full bg-purple-500/10 blur-[160px]" />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto text-center flex flex-col items-center gap-8">
        <h2 className="text-4xl sm:text-5xl md:text-6xl font-bold text-white leading-tight">
          Ready to build the{" "}
          <span className="bg-gradient-to-r from-violet-400 via-purple-400 to-pink-500 bg-clip-text text-transparent">
            future
          </span>
          ?
        </h2>
        <p className="max-w-xl text-lg text-zinc-400 leading-relaxed">
          Join thousands of users improving their financial health with CrediWise AI —
          the AI-powered credit operating system.
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <Button className="h-14 rounded-full px-10 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white hover:scale-105 transition-all duration-300 shadow-[0_0_40px_rgba(168,85,247,0.4)]">
            Start Building — Free
          </Button>
          <Button
            variant="outline"
            className="h-14 rounded-full px-10 border border-white/10 bg-white/5 backdrop-blur-xl text-zinc-200 hover:bg-white/10 hover:border-white/20 transition-all duration-300"
          >
            Talk to Sales
          </Button>
        </div>
      </div>
    </section>
  );
};
