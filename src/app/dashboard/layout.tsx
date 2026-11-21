import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard · CrediWise AI",
  description:
    "Your AI-powered financial operating system. Monitor your credit health, get personalized recommendations, and become loan-ready with CrediWise AI.",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-screen bg-[#070913]">{children}</div>;
}
