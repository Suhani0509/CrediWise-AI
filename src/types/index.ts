/**
 * TypeScript Type Definitions
 * Purpose: Centralized declaration of shared interfaces and types used across the project.
 */

// ─── Navigation ──────────────────────────────────────────────────────────────

export interface NavLink {
  id: string;
  title: string;
  href: string;
  icon?: string;
}

// ─── Feature / Card ──────────────────────────────────────────────────────────

export interface FeatureItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  href?: string;
}

export interface StatItem {
  id: string;
  title: string;
  value: string;
  description?: string;
  icon?: string;
}

// ─── Pricing ─────────────────────────────────────────────────────────────────

export interface PricingPlan {
  id: string;
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  cta: string;
  highlighted: boolean;
}

// ─── Common Props ────────────────────────────────────────────────────────────

export interface BaseComponentProps {
  className?: string;
  children?: React.ReactNode;
}

export interface AnimationProps {
  delay?: number;
  duration?: number;
  className?: string;
}
