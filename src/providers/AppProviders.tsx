/**
 * AppProviders
 * Purpose: A single wrapper that composes all client-side context providers.
 * Includes smooth scrolling (Lenis) and any future providers (theme, analytics, etc.).
 * Keeps layout.tsx clean by centralizing provider composition.
 */

"use client";

import React from "react";
import LenisProvider from "@/components/providers/LenisProvider";

interface AppProvidersProps {
  children: React.ReactNode;
}

export const AppProviders: React.FC<AppProvidersProps> = ({ children }) => {
  return <LenisProvider>{children}</LenisProvider>;
};
