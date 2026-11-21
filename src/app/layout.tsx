import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

import { AppProviders } from "@/providers";
import { NoiseOverlay } from "@/components/effects";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CrediWise AI — AI Financial Operating System",
  description:
    "Analyze your credit profile, receive personalized AI guidance, simulate score improvements, and become loan-ready with CrediWise AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <body
        className={`
          ${inter.variable}
          bg-[#050816]
          text-white
          antialiased
          overflow-x-hidden
          selection:bg-violet-500/30
          selection:text-white
        `}
      >
        <AppProviders>
          <NoiseOverlay />
          <div className="relative z-10">{children}</div>
        </AppProviders>
      </body>
    </html>
  );
}