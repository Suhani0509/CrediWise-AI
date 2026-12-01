import React from "react";
import Link from "next/link";

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-[#150B20] text-white border-t border-white/[0.08] pt-16 pb-12 px-6 md:px-12 lg:px-20">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center text-white font-bold text-sm">
                C
              </div>
              <span className="text-lg font-bold text-white tracking-tight">
                CrediWise <span className="text-violet-400">AI</span>
              </span>
            </div>
            <p className="text-sm text-[#B8A9CC] leading-relaxed max-w-sm mb-4">
              AI-driven credit intelligence, financial roadmap generation, and loan readiness insights
              designed to help individuals make confident, informed financial decisions.
            </p>
            <p className="text-xs text-[#8A799E] leading-relaxed max-w-md">
              Disclaimer: CrediWise estimates credit health based on user-provided profile data.
              CrediWise is not a credit bureau and does not pull official bureau reports.
            </p>
          </div>

          {/* Product links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-violet-300 mb-4">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="#features" className="text-[#B8A9CC] hover:text-white transition-colors">
                  Core Features
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="text-[#B8A9CC] hover:text-white transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#problem" className="text-[#B8A9CC] hover:text-white transition-colors">
                  Why CrediWise
                </a>
              </li>
              <li>
                <a href="#security" className="text-[#B8A9CC] hover:text-white transition-colors">
                  Trust & Security
                </a>
              </li>
            </ul>
          </div>

          {/* Quick Access */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-violet-300 mb-4">
              Account
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/signup" className="text-[#B8A9CC] hover:text-white transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-[#B8A9CC] hover:text-white transition-colors">
                  Member Login
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="text-[#B8A9CC] hover:text-white transition-colors">
                  Financial Dashboard
                </Link>
              </li>
              <li>
                <Link href="/onboarding" className="text-[#B8A9CC] hover:text-white transition-colors">
                  Update Financial Profile
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/[0.08] pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8A799E]">
          <p>
            &copy; {new Date().getFullYear()} CrediWise AI. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Human-in-the-Loop Safe
            </span>
            <span>256-Bit SSL Encrypted</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
