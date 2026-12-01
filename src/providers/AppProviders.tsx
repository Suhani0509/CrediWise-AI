/**
 * AppProviders
 * Composes all client-side context providers in one place to keep layout.tsx clean.
 */

"use client";

import React from "react";
import LenisProvider from "@/components/providers/LenisProvider";
import { AuthProvider } from "@/context/AuthContext";
import { ProductTourProvider } from "@/context/ProductTourContext";
import { ProductTourModal } from "@/components/tour/ProductTourModal";

interface AppProvidersProps {
  children: React.ReactNode;
}

export const AppProviders: React.FC<AppProvidersProps> = ({ children }) => {
  return (
    <AuthProvider>
      <ProductTourProvider>
        <LenisProvider>{children}</LenisProvider>
        <ProductTourModal />
      </ProductTourProvider>
    </AuthProvider>
  );
};
