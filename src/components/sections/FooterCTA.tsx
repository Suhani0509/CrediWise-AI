/**
 * FooterCTA
 * Purpose: A compact call-to-action strip placed directly above the footer.
 * Acts as a final conversion prompt with a single-line headline and inline button.
 * Lighter weight than the full CTASection — suitable for secondary emphasis.
 */

import React from "react";
import { Button } from "@/components/ui/button";

export const FooterCTA: React.FC = () => {
  return (
    <section className="relative w-full py-16 px-4 md:px-8 bg-[#050816] border-t border-white/[0.06]">
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <h3 className="text-2xl font-semibold text-white mb-1">
            Start your AI journey today
          </h3>
          <p className="text-sm text-zinc-500">
            No credit card required. Free tier available forever.
          </p>
        </div>
        <Button className="shrink-0 h-12 rounded-full px-8 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white hover:scale-105 transition-all duration-300 shadow-[0_0_30px_rgba(168,85,247,0.3)]">
          Get Started Free
        </Button>
      </div>
    </section>
  );
};
