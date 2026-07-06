"use client";

import React from "react";
import { motion } from "framer-motion";

export const ShowcaseSection = () => {
  return (
    <section
      id="showcase"
      className="
        relative
        overflow-hidden
        py-40
        px-6
        bg-[#050816]
      "
    >
      {/* Ambient Glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="
            absolute
            top-1/2
            left-1/2
            -translate-x-1/2
            -translate-y-1/2
            h-[700px]
            w-[700px]
            rounded-full
            bg-violet-600/10
            blur-[180px]
          "
        />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Heading */}
        <motion.div
          initial={{
            opacity: 0,
            y: 40,
          }}
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="text-center mb-24"
        >
          <span
            className="
              text-sm
              uppercase
              tracking-[0.35em]
              text-violet-400
              block
              mb-6
            "
          >
            SHOWCASE
          </span>

          <h2
            className="
              text-5xl
              md:text-7xl
              font-black
              tracking-[-0.05em]
              text-white
            "
          >
            Experience AI
            <br />

            <span className="animated-gradient-text">
              in real time
            </span>
          </h2>

          <p
            className="
              max-w-2xl
              mx-auto
              mt-8
              text-lg
              text-zinc-400
              leading-relaxed
            "
          >
            Build, automate and deploy intelligent
            experiences with beautiful interfaces
            and lightning-fast performance.
          </p>
        </motion.div>

        {/* Dashboard */}
        <motion.div
          initial={{
            opacity: 0,
            scale: 0.95,
            y: 60,
          }}
          whileInView={{
            opacity: 1,
            scale: 1,
            y: 0,
          }}
          viewport={{ once: true }}
          transition={{
            duration: 1,
          }}
          className="
            relative
            mx-auto
            max-w-6xl
            rounded-[40px]
            border
            border-white/10
            bg-white/[0.04]
            backdrop-blur-3xl
            p-8
            md:p-12
            glow-card
            overflow-hidden
          "
        >
          {/* Grid */}
          <div
            className="
              absolute
              inset-0
              opacity-20
            "
            style={{
              backgroundImage: `
                linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px),
                linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)
              `,
              backgroundSize: "50px 50px",
            }}
          />

          {/* Fake Dashboard */}
          <div className="relative z-10">
            {/* Top Metrics */}
            <div className="grid md:grid-cols-3 gap-6 mb-8">
              {[
                "12K+ Models",
                "8B Requests",
                "99.99% Uptime",
              ].map((item) => (
                <div
                  key={item}
                  className="
                    rounded-2xl
                    border
                    border-white/10
                    bg-white/[0.04]
                    p-6
                    backdrop-blur-xl
                  "
                >
                  <div className="text-zinc-500 text-sm mb-3">
                    Metric
                  </div>

                  <div className="text-3xl font-bold text-white">
                    {item}
                  </div>
                </div>
              ))}
            </div>

            {/* Main Panel */}
            <div
              className="
                rounded-[32px]
                border
                border-white/10
                bg-gradient-to-b
                from-white/[0.06]
                to-transparent
                p-10
                min-h-[400px]
                flex
                items-center
                justify-center
                relative
                overflow-hidden
              "
            >
              {/* Glow Orb */}
              <div
                className="
                  absolute
                  h-[400px]
                  w-[400px]
                  rounded-full
                  bg-violet-600/15
                  blur-[140px]
                "
              />

              <div className="relative z-10 text-center">
                <div className="text-7xl mb-6">
                  ✨
                </div>

                <h3
                  className="
                    text-4xl
                    md:text-5xl
                    font-black
                    text-white
                    mb-4
                  "
                >
                  Interactive AI Workspace
                </h3>

                <p
                  className="
                    text-zinc-400
                    max-w-xl
                    mx-auto
                    text-lg
                  "
                >
                  Real-time collaboration,
                  multimodal intelligence and
                  beautiful interfaces built
                  for modern teams.
                </p>
              </div>
            </div>
          </div>

          {/* Floating Cards */}
          <motion.div
            animate={{
              y: [0, -15, 0],
            }}
            transition={{
              duration: 6,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="
              hidden
              lg:flex
              absolute
              top-10
              right-10
              rounded-2xl
              border
              border-white/10
              bg-white/[0.06]
              px-5
              py-4
              backdrop-blur-2xl
              text-sm
              text-zinc-200
            "
          >
            🚀 Live Deployment
          </motion.div>

          <motion.div
            animate={{
              y: [0, 12, 0],
            }}
            transition={{
              duration: 7,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="
              hidden
              lg:flex
              absolute
              bottom-12
              left-10
              rounded-2xl
              border
              border-white/10
              bg-white/[0.06]
              px-5
              py-4
              backdrop-blur-2xl
              text-sm
              text-zinc-200
            "
          >
            ⚡ AI Responses in 24ms
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};