import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

import { AppProviders } from "@/providers";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { NoiseOverlay } from "@/components/effects";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Nebula AI — The Next Generation AI Platform",
  description:
    "Build, deploy, and scale intelligent applications with Nebula AI. The next generation platform for AI-powered experiences.",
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
          {/* Global Effects */}
          <NoiseOverlay />

          {/* Navigation */}
          <Navbar />

          {/* Main Content */}
          <div className="relative z-10">
            {children}
          </div>

          {/* Footer */}
          <Footer />
        </AppProviders>
      </body>
    </html>
  );
}