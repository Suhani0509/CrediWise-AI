import type { Metadata } from "next";
import { CreditDashboard } from "@/components/dashboard";

export const metadata: Metadata = {
  title: "Dashboard · CrediWise AI",
  description:
    "Your AI-powered financial operating system. Monitor your credit health, get personalized recommendations, and become loan-ready with CrediWise AI.",
  keywords: ["credit score", "AI finance", "credit health", "loan readiness", "CIBIL"],
  openGraph: {
    title: "CrediWise AI Dashboard",
    description: "AI Financial Operating System",
    type: "website",
  },
};

export default function DashboardPage() {
  return <CreditDashboard />;
}
