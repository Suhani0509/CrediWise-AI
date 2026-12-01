import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";

const steps = [
  {
    step: "01",
    title: "Complete your onboarding profile",
    description:
      "Enter your basic employment status, monthly income, credit limits, outstanding balances, and active loans. Takes less than two minutes.",
    detail: "Data is stored securely under your authenticated Supabase user profile.",
  },
  {
    step: "02",
    title: "Review automated credit health analysis",
    description:
      "CrediWise calculates your credit utilization, debt ratio, payment trajectory, and estimated score against standard financial benchmarks.",
    detail: "Transparent formulas with clear indicators distinguishing estimates from bureau data.",
  },
  {
    step: "03",
    title: "Evaluate AI roadmap & approve recommendations",
    description:
      "Our LangGraph-powered agent creates a tailored action plan with actionable financial steps. You review, approve, or reject each item on your terms.",
    detail: "Zero autonomous balance manipulation — human approval is strictly required.",
  },
  {
    step: "04",
    title: "Consult your AI Coach whenever you have questions",
    description:
      "Ask your read-only AI Coach questions like 'Can I afford an auto loan?' or 'How quickly will paying off ₹20,000 affect my utilization?'",
    detail: "Context-aware conversational answers strictly grounded in your actual numbers.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="w-full bg-[#F3EFF9]/60 border-y border-[#E8E0F0] py-24 px-6 md:px-12 lg:px-20"
    >
      <div className="max-w-6xl mx-auto">
        <div className="max-w-3xl mb-16">
          <span className="text-xs font-semibold text-violet-700 uppercase tracking-widest block mb-3">
            Product Walkthrough
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-[#1C1028] mb-4">
            How CrediWise works from day one
          </h2>
          <p className="text-[#4A4458] text-base leading-relaxed">
            A methodical four-step process designed to give you clarity and control over your credit profile,
            with safeguards at every point.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((item) => (
            <div
              key={item.step}
              className="flex flex-col justify-between p-6 rounded-2xl bg-white border border-[#E8E0F0] shadow-sm relative overflow-hidden group hover:border-violet-300 transition-colors"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-2xl font-black text-violet-700/80 font-mono">
                  {item.step}
                </span>
                <span className="w-2 h-2 rounded-full bg-violet-400" />
              </div>

              <div className="flex-1">
                <h3 className="text-base font-bold text-[#1C1028] mb-2 leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-[#4A4458] leading-relaxed mb-4">
                  {item.description}
                </p>
              </div>

              <div className="pt-3 border-t border-[#F0EBF8] flex items-start gap-1.5 text-[11px] text-[#7A6E8A]">
                <CheckCircle2 size={13} className="text-violet-600 shrink-0 mt-0.5" />
                <span>{item.detail}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 p-6 rounded-2xl bg-white border border-[#E8E0F0] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-[#1C1028]">
              Ready to see your estimated baseline?
            </p>
            <p className="text-xs text-[#7A6E8A]">
              Get your personalized credit health overview in less than 3 minutes.
            </p>
          </div>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold transition-colors shrink-0"
          >
            <span>Start Free Analysis</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}
