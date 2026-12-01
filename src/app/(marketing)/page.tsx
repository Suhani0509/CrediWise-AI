import { LandingHero } from "@/components/landing/LandingHero";
import { ProblemSection } from "@/components/landing/ProblemSection";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { TrustSection } from "@/components/landing/TrustSection";
import { LandingCTA } from "@/components/landing/LandingCTA";

export default function Home() {
  return (
    <main className="w-full min-h-screen bg-[#FAF8F5]">
      <LandingHero />
      <ProblemSection />
      <FeaturesSection />
      <HowItWorks />
      <TrustSection />
      <LandingCTA />
    </main>
  );
}
