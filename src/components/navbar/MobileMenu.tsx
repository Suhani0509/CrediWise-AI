/**
 * MobileMenu
 * Purpose: A slide-in mobile navigation overlay for smaller screens.
 * Toggles via a hamburger button, displays nav links and CTA vertically.
 */

"use client";

import React, { useState } from "react";
import { navbarLinks } from "@/constants";
import { Button } from "@/components/ui/button";

export const MobileMenu: React.FC = () => {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      {/* Hamburger */}
      <button
        onClick={() => setOpen(!open)}
        className="relative z-50 flex flex-col items-center justify-center w-10 h-10 gap-1.5"
        aria-label="Toggle menu"
      >
        <span
          className={`block w-5 h-0.5 bg-white transition-all duration-300 ${
            open ? "rotate-45 translate-y-1" : ""
          }`}
        />
        <span
          className={`block w-5 h-0.5 bg-white transition-all duration-300 ${
            open ? "-rotate-45 -translate-y-1" : ""
          }`}
        />
      </button>

      {/* Overlay */}
      {open && (
        <div className="fixed inset-0 z-40 bg-[#050816]/95 backdrop-blur-2xl flex flex-col items-center justify-center gap-8">
          <ul className="flex flex-col items-center gap-6">
            {navbarLinks.map((link) => (
              <li key={link.id}>
                <a
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="text-2xl text-zinc-300 hover:text-white transition-colors"
                >
                  {link.title}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-3 w-64">
            <Button
              variant="outline"
              className="w-full h-12 rounded-full border border-white/10 bg-white/5 text-zinc-300"
            >
              Sign In
            </Button>
            <Button className="w-full h-12 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white">
              Get Started
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
