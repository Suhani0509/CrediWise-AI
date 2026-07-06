"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { navbarLinks } from "@/constants";
import { Button } from "@/components/ui/button";
import { MobileMenu } from "./MobileMenu";
import { useMagnetic } from "@/hooks/useMagnetic";

export const Navbar: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const magnetic = useMagnetic();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () =>
      window.removeEventListener(
        "scroll",
        handleScroll
      );
  }, []);

  return (
    <motion.header
      initial={{
        opacity: 0,
        y: -30,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: 0.8,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="
        fixed
        top-4
        left-0
        right-0
        z-50
        flex
        justify-center
        px-4
      "
    >
      <nav
        className={`
          w-full
          max-w-7xl
          flex
          items-center
          justify-between
          rounded-2xl
          border
          px-6
          py-4
          premium-transition
          ${scrolled
            ? `
                border-white/10
                bg-[#050816]/70
                backdrop-blur-2xl
                shadow-[0_10px_60px_rgba(0,0,0,0.35)]
              `
            : `
                border-transparent
                bg-transparent
              `
          }
        `}
      >
        {/* Logo */}
        <a
          href="/"
          className="
            group
            flex
            items-center
            gap-3
          "
        >
          <div
            className="
              flex
              h-10
              w-10
              items-center
              justify-center
              rounded-xl
              bg-gradient-to-br
              from-violet-500
              via-purple-500
              to-fuchsia-500
              text-white
              font-bold
              glow-button
              premium-transition
              group-hover:rotate-6
              group-hover:scale-110
            "
          >
            N
          </div>

          <div className="flex flex-col">
            <span
              className="
                text-lg
                font-semibold
                text-white
                tracking-tight
              "
            >
              Nebula
            </span>

            <span
              className="
                text-[10px]
                uppercase
                tracking-[0.25em]
                text-zinc-500
              "
            >
              AI Platform
            </span>
          </div>
        </a>

        {/* Desktop Links */}
        <ul
          className="
            hidden
            md:flex
            items-center
            gap-10
          "
        >
          {navbarLinks.map((link) => (
            <li key={link.id}>
              <a
                href={link.href}
                className="
                  group
                  relative
                  text-sm
                  text-zinc-400
                  premium-transition
                  hover:text-white
                "
              >
                {link.title}

                <span
                  className="
                    absolute
                    left-0
                    -bottom-1
                    h-px
                    w-0
                    bg-gradient-to-r
                    from-violet-500
                    to-fuchsia-500
                    premium-transition
                    group-hover:w-full
                  "
                />
              </a>
            </li>
          ))}
        </ul>

        {/* Desktop CTA */}
        <div
          className="
            hidden
            md:flex
            items-center
            gap-3
          "
        >
          <Button
            variant="outline"
            className="
              h-10
              rounded-full
              border
              border-white/10
              bg-white/[0.04]
              px-5
              text-sm
              text-zinc-300
              backdrop-blur-xl
              premium-transition
              hover:bg-white/[0.08]
              hover:text-white
            "
          >
            Sign In
          </Button>

          <div
            ref={magnetic.ref}
            onMouseMove={
              magnetic.handleMouseMove
            }
            onMouseLeave={
              magnetic.handleMouseLeave
            }
          >
            <Button
              className="
                h-10
                rounded-full
                bg-gradient-to-r
                from-violet-600
                via-purple-600
                to-fuchsia-600
                px-6
                text-sm
                text-white
                glow-button
                premium-transition
                hover:scale-[1.03]
                hover:shadow-[0_0_60px_rgba(168,85,247,0.45)]
              "
            >
              Get Started
            </Button>
          </div>
        </div>

        {/* Mobile */}
        <MobileMenu />
      </nav>
    </motion.header>
  );
};