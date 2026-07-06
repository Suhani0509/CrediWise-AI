import { HeroShell } from "@/components/hero";
import {
  FeaturesSection,
  ShowcaseSection,
  PricingSection,
  CTASection,
  FooterCTA,
} from "@/components/sections";

export default function Home() {
  return (
    <main className="w-full min-h-screen bg-[#050816]">
      <HeroShell />
      <ShowcaseSection />
      <FeaturesSection />
      <PricingSection />
      <CTASection />
      <FooterCTA />
    </main>
  );
}
