/**
 * PricingSection
 * Purpose: Displays tiered pricing plans for the product.
 * Each tier is rendered as a glassmorphism card with feature lists and a CTA button.
 * The "Pro" tier is visually highlighted as the recommended option.
 */

import React from "react";
import { GlassCard } from "@/components/cards";
import { Button } from "@/components/ui/button";

const plans = [
  {
    id: "plan-free",
    name: "Starter",
    price: "$0",
    period: "forever",
    description: "Perfect for exploring and personal projects.",
    features: [
      "1,000 API requests / month",
      "Community support",
      "2 model deployments",
      "Basic analytics",
    ],
    cta: "Get Started",
    highlighted: false,
  },
  {
    id: "plan-pro",
    name: "Pro",
    price: "$49",
    period: "per month",
    description: "For teams building production-grade AI products.",
    features: [
      "100,000 API requests / month",
      "Priority support",
      "Unlimited deployments",
      "Advanced analytics",
      "Fine-tuning studio",
      "Team workspaces",
    ],
    cta: "Start Free Trial",
    highlighted: true,
  },
  {
    id: "plan-enterprise",
    name: "Enterprise",
    price: "Custom",
    period: "per contract",
    description: "Dedicated infrastructure and premium SLAs.",
    features: [
      "Unlimited requests",
      "Dedicated support engineer",
      "Custom model hosting",
      "SOC 2 & HIPAA compliance",
      "On-premise deployment",
      "SSO & RBAC",
    ],
    cta: "Contact Sales",
    highlighted: false,
  },
];

export const PricingSection: React.FC = () => {
  return (
    <section
      id="pricing"
      className="relative w-full py-32 px-4 md:px-8 bg-[#050816]"
    >
      {/* Section Header */}
      <div className="max-w-7xl mx-auto text-center mb-20">
        <span className="text-sm uppercase tracking-widest text-purple-400 mb-4 block">
          Pricing
        </span>
        <h2 className="text-4xl sm:text-5xl md:text-6xl font-bold text-white mb-6">
          Simple,{" "}
          <span className="bg-gradient-to-r from-violet-400 to-pink-500 bg-clip-text text-transparent">
            transparent
          </span>{" "}
          pricing
        </h2>
        <p className="max-w-2xl mx-auto text-lg text-zinc-400 leading-relaxed">
          Start for free. Scale when you&apos;re ready. No hidden fees.
        </p>
      </div>

      {/* Pricing Cards */}
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
        {plans.map((plan) => (
          <GlassCard
            key={plan.id}
            className={`flex flex-col ${
              plan.highlighted
                ? "border-purple-500/40 shadow-[0_0_60px_rgba(168,85,247,0.15)] scale-[1.02]"
                : ""
            }`}
          >
            {plan.highlighted && (
              <span className="self-start rounded-full bg-purple-500/20 text-purple-300 text-xs font-medium px-3 py-1 mb-4">
                Most Popular
              </span>
            )}
            <h3 className="text-xl font-semibold text-white">{plan.name}</h3>
            <div className="mt-4 mb-2">
              <span className="text-4xl font-bold text-white">
                {plan.price}
              </span>
              <span className="text-zinc-500 ml-2 text-sm">
                / {plan.period}
              </span>
            </div>
            <p className="text-sm text-zinc-400 mb-6">{plan.description}</p>
            <ul className="flex-1 space-y-3 mb-8">
              {plan.features.map((feature) => (
                <li
                  key={feature}
                  className="flex items-center gap-2 text-sm text-zinc-300"
                >
                  <span className="text-purple-400">✓</span>
                  {feature}
                </li>
              ))}
            </ul>
            <Button
              className={`w-full h-12 rounded-full font-medium transition-all duration-300 ${
                plan.highlighted
                  ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white hover:scale-105 shadow-[0_0_30px_rgba(168,85,247,0.3)]"
                  : "bg-white/5 border border-white/10 text-zinc-200 hover:bg-white/10"
              }`}
            >
              {plan.cta}
            </Button>
          </GlassCard>
        ))}
      </div>
    </section>
  );
};
