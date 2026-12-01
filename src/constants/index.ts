/**
 * Global Constants
 * Purpose: Static project data (e.g. navigation links, feature listings, metadata configurations, pricing tiers).
 * Kept centralized here to ensure easy, clean copy updates without modifying components.
 */

// ─── Types ───────────────────────────────────────────────────────────────────

export interface HeroCard {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface HeroStat {
  id: string;
  title: string;
  value: string;
  description: string;
  icon: string;
}

export interface NavbarLink {
  id: string;
  title: string;
  href: string;
  icon?: string;
}

export interface Feature {
  id: string;
  title: string;
  description: string;
  icon: string;
  href: string;
}

// ─── Hero Cards ──────────────────────────────────────────────────────────────

export const heroCards: HeroCard[] = [
  {
    id: "hero-card-1",
    title: "AI Integrations",
    description:
      "Connect your favorite models and tools in seconds.",
    icon: "⚡",
  },
  {
    id: "hero-card-2",
    title: "Smart Workflows",
    description:
      "Automate repetitive tasks with intelligent pipelines.",
    icon: "🔗",
  },
  {
    id: "hero-card-3",
    title: "Enterprise Security",
    description:
      "Protect your applications with secure infrastructure.",
    icon: "🛡️",
  },
  {
    id: "hero-card-4",
    title: "Live Analytics",
    description:
      "Track performance and usage in real time.",
    icon: "📊",
  },
];

// ─── Hero Stats ──────────────────────────────────────────────────────────────

export const heroStats: HeroStat[] = [
  {
    id: "stat-1",
    title: "Models Deployed",
    value: "12.4K",
    description: "Production models running globally.",
    icon: "🚀",
  },
  {
    id: "stat-2",
    title: "API Requests",
    value: "8.2B",
    description: "Requests processed this month.",
    icon: "🌐",
  },
  {
    id: "stat-3",
    title: "Avg Latency",
    value: "24ms",
    description: "Median response time across all endpoints.",
    icon: "⚡",
  },
  {
    id: "stat-4",
    title: "Uptime",
    value: "99.99%",
    description: "Platform availability over the last 12 months.",
    icon: "✅",
  },
];

// ─── Navbar Links ────────────────────────────────────────────────────────────

export const navbarLinks: NavbarLink[] = [
  {
    id: "nav-features",
    title: "Features",
    href: "#features",
  },
  {
    id: "nav-how-it-works",
    title: "How It Works",
    href: "#how-it-works",
  },
  {
    id: "nav-problem",
    title: "Why CrediWise",
    href: "#problem",
  },
  {
    id: "nav-security",
    title: "Trust & Security",
    href: "#security",
  },
];

// ─── Features ────────────────────────────────────────────────────────────────

export const features: Feature[] = [
  {
    id: "feature-1",
    title: "AI Code Generation",
    description:
      "Turn ideas into production-ready code using natural language prompts.",
    icon: "⚡",
    href: "#",
  },
  {
    id: "feature-2",
    title: "Multimodal Intelligence",
    description:
      "Work seamlessly with text, images, audio and video in one workflow.",
    icon: "🧠",
    href: "#",
  },
  {
    id: "feature-3",
    title: "Model Fine-Tuning",
    description:
      "Train and customize models on your data with no-code workflows.",
    icon: "🎯",
    href: "#",
  },
  {
    id: "feature-4",
    title: "Edge Deployment",
    description:
      "Deploy optimized AI experiences anywhere with a single click.",
    icon: "🚀",
    href: "#",
  },
  {
    id: "feature-5",
    title: "Real-Time Collaboration",
    description:
      "Collaborate on models, prompts and datasets together in real time.",
    icon: "🌍",
    href: "#",
  },
  {
    id: "feature-6",
    title: "Autonomous Agents",
    description:
      "Create AI agents that reason, plan and execute complex workflows.",
    icon: "🤖",
    href: "#",
  },
];