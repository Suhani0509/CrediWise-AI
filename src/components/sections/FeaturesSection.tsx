"use client";

import React from "react";
import { motion } from "framer-motion";
import { features } from "@/constants";
import { GlassCard } from "@/components/cards";

export const FeaturesSection: React.FC = () => {
  return (
    <section
      id="features"
      className="relative w-full py-32 px-4 md:px-8 bg-[#050816] overflow-hidden"
    >
      {/* Background Glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-40 left-20 h-80 w-80 rounded-full bg-purple-500/10 blur-[150px]" />
        <div className="absolute bottom-20 right-20 h-80 w-80 rounded-full bg-pink-500/10 blur-[150px]" />
      </div>

      {/* Header */}
      <div className="max-w-7xl mx-auto text-center mb-20 relative z-10">
        <span className="text-sm uppercase tracking-[0.3em] text-purple-400 mb-4 block">
          Features
        </span>

        <h2 className="text-4xl sm:text-5xl md:text-6xl font-bold text-white mb-6">
          Everything you need to{" "}
          <span className="bg-gradient-to-r from-violet-400 to-pink-500 bg-clip-text text-transparent">
            ship AI faster
          </span>
        </h2>

        <p className="max-w-2xl mx-auto text-lg text-zinc-400 leading-relaxed">
          A complete toolkit for building, deploying, and scaling intelligent
          applications — from prototype to production.
        </p>
      </div>

      {/* Cards */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 relative z-10 perspective-[1000px]">
        {features.map((feature, index) => (
          <motion.div
            key={feature.id}
            initial={{
              opacity: 0,
              y: 100,
              rotateX: 60,
              rotateY: index % 2 === 0 ? -20 : 20,
              scale: 0.85,
            }}
            whileInView={{
              opacity: 1,
              y: 0,
              rotateX: 0,
              rotateY: 0,
              scale: 1,
            }}
            viewport={{
              once: true,
              amount: 0.25,
            }}
            transition={{
              duration: 0.9,
              delay: index * 0.12,
              ease: "easeOut",
            }}
            whileHover={{
              y: -12,
              scale: 1.03,
              rotateX: 4,
              rotateY: 4,
            }}
            className="transform-gpu"
          >
            <GlassCard className="group h-full border border-white/10 bg-white/[0.03] backdrop-blur-2xl hover:border-purple-500/40 transition-all duration-500 overflow-hidden relative">
              {/* Glow */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition duration-700 bg-gradient-to-br from-purple-500/10 via-transparent to-pink-500/10" />

              {/* Icon */}
              <motion.div
                whileHover={{
                  rotate: 360,
                  scale: 1.2,
                }}
                transition={{
                  duration: 0.8,
                }}
                className="text-5xl mb-6 relative z-10"
              >
                {feature.icon}
              </motion.div>

              {/* Title */}
              <h3 className="text-2xl font-semibold text-white mb-4 relative z-10">
                {feature.title}
              </h3>

              {/* Description */}
              <p className="text-zinc-400 leading-relaxed relative z-10">
                {feature.description}
              </p>
            </GlassCard>
          </motion.div>
        ))}
      </div>
    </section>
  );
};