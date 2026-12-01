"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";

export interface TourStep {
  id: number;
  category: string;
  title: string;
  shortDesc: string;
  highlights: string[];
  trustNote?: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 1,
    category: "Unified Overview",
    title: "Financial Health Dashboard",
    shortDesc:
      "Get an instant five-second evaluation of your financial standing. CrediWise synthesizes your estimated score, core health factors, and your single highest-priority AI recommendation in one place.",
    highlights: [
      "Estimated CIBIL health standing (e.g. 742 · Good Standing)",
      "Three critical ratios: Card Utilization, Payment History & Debt-to-Income",
      "One primary next action prioritized at the top to eliminate guesswork",
      "Zero bank connections required — fully private and self-reported",
    ],
    trustNote: "Estimated score based on self-reported inputs; not an official bureau pull.",
  },
  {
    id: 2,
    category: "Bureau-Aligned Mechanics",
    title: "Credit Health & Factor Breakdown",
    shortDesc:
      "Understand the transparent mathematical factors that shape your credit score. CrediWise demystifies the five core pillars of bureau evaluation so you always know what helps or hurts.",
    highlights: [
      "Payment History (35%) & Credit Utilization (30%) weighting breakdowns",
      "Account age, hard inquiries, and credit mix evaluations",
      "Simulated 30-to-90 day score potential projection (+45 points)",
      "Clear explanation of why each factor matters for prime interest rates",
    ],
    trustNote: "Educational scoring model aligned with RBI-regulated credit bureau methodology.",
  },
  {
    id: 3,
    category: "Manual Repayment Management",
    title: "Loan & EMI Repayment Planner",
    shortDesc:
      "Take full control of your upcoming debt obligations without sharing bank credentials. Manually register your loans, configure proactive due-date reminder intervals, and log payments.",
    highlights: [
      "Completely manual loan entry — zero bank logins, scraping, or UPI access",
      "Customizable in-app reminder alerts (1, 3, 5, or 7 days prior to due dates)",
      "Live repayment timeline showing exact days remaining and amount due",
      "Safety guarantee: CrediWise never transfers money or debits accounts",
    ],
    trustNote: "Reminders are in-app notification alerts; CrediWise does not execute financial transactions.",
  },
  {
    id: 4,
    category: "Utilization Optimization",
    title: "Credit Card & Balance Optimization",
    shortDesc:
      "High revolving card balances silently suppress scores even when minimum payments are made. CrediWise tracks your utilization against the critical 30% threshold and calculates optimal payments.",
    highlights: [
      "Live utilization meter tracking total balance against total credit limit",
      "Per-card breakdown highlighting accounts exceeding safe utilization",
      "Specific rupee allocation recommendations to maximize bureau score gain",
      "Pre-statement payment guidance to avoid mid-cycle reporting traps",
    ],
    trustNote: "All card balances are self-reported. You execute payments directly via your bank.",
  },
  {
    id: 5,
    category: "Human-in-the-Loop Safety",
    title: "AI Financial Agent & Action Centre",
    shortDesc:
      "An intelligent financial strategist governed by strict safety rules. Every proposed action specifies what it does, why it is recommended, and the expected outcome — requiring your explicit approval.",
    highlights: [
      "Action Centre: Review AI-proposed actions before anything takes effect",
      "Clear classification: Supported Application Action vs Advisory Recommendation",
      "Blocked action safeguard: Incomplete reminders with missing dates cannot be executed",
      "Zero payment execution: The AI agent is prohibited from executing financial transactions",
    ],
    trustNote: "LangGraph agent architecture with strict human approval gates and immutable audit logs.",
  },
  {
    id: 6,
    category: "Conversational Copilot",
    title: "Ask Rollie — Your Financial Assistant",
    shortDesc:
      "Meet Rollie, your dedicated CrediWise financial copilot. Open Rollie in a slide-in drawer anytime to ask questions about your loans, understand complex credit terms, and plan repayment strategies.",
    highlights: [
      "Always available via right-side desktop drawer or mobile full-screen view",
      "Context-aware: Grounded in your active financial profile and loan timeline",
      "Reliable and hallucination-free: Answers questions without inventing bureau data",
      "Helpful starter questions: 'How to reach 780?', 'Explain my debt ratio'",
    ],
    trustNote: "Powered by deep financial knowledge models. Never requests sensitive passwords or OTPs.",
  },
  {
    id: 7,
    category: "Sustainable Progress",
    title: "Financial Goals, Milestones & Roadmap",
    shortDesc:
      "Build long-term creditworthiness through consistent financial discipline. Follow actionable weekly checklists, track loan-readiness milestones, and qualify for prime bank interest rates.",
    highlights: [
      "Weekly action checklists to protect on-time payment track records",
      "Bank Loan Readiness Index (e.g. 82% Ready for Prime Home Loan)",
      "Six-month score trajectory roadmap with personalized milestones",
      "Pre-approval checklist to ensure high approval odds before applying",
    ],
    trustNote: "Designed to help you qualify for lower interest rates and save thousands in interest.",
  },
];

interface ProductTourContextType {
  isTourOpen: boolean;
  currentStep: number;
  openTour: (initialStep?: number) => void;
  closeTour: () => void;
  nextStep: () => void;
  prevStep: () => void;
  goToStep: (stepIndex: number) => void;
  restartTour: () => void;
}

const ProductTourContext = createContext<ProductTourContextType | undefined>(
  undefined
);

export const ProductTourProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);

  const openTour = useCallback((initialStep: number = 1) => {
    setCurrentStep(Math.max(1, Math.min(initialStep, TOUR_STEPS.length)));
    setIsTourOpen(true);
  }, []);

  const closeTour = useCallback(() => {
    setIsTourOpen(false);
  }, []);

  const nextStep = useCallback(() => {
    setCurrentStep((prev) => Math.min(prev + 1, TOUR_STEPS.length));
  }, []);

  const prevStep = useCallback(() => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  }, []);

  const goToStep = useCallback((stepIndex: number) => {
    setCurrentStep(Math.max(1, Math.min(stepIndex, TOUR_STEPS.length)));
  }, []);

  const restartTour = useCallback(() => {
    setCurrentStep(1);
  }, []);

  // Keyboard navigation & body scroll lock
  useEffect(() => {
    if (!isTourOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeTour();
      } else if (e.key === "ArrowRight") {
        nextStep();
      } else if (e.key === "ArrowLeft") {
        prevStep();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isTourOpen, closeTour, nextStep, prevStep]);

  // Support ?tour=true query param on public visit
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("tour") === "true") {
        openTour(1);
      }
    }
  }, [openTour]);

  return (
    <ProductTourContext.Provider
      value={{
        isTourOpen,
        currentStep,
        openTour,
        closeTour,
        nextStep,
        prevStep,
        goToStep,
        restartTour,
      }}
    >
      {children}
    </ProductTourContext.Provider>
  );
};

export function useProductTour(): ProductTourContextType {
  const context = useContext(ProductTourContext);
  if (!context) {
    throw new Error("useProductTour must be used within a ProductTourProvider");
  }
  return context;
}
