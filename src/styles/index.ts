/**
 * Style Manifests
 * Purpose: Shared animation easing curves, duration tokens, and keyframe references.
 * Use these constants to maintain consistent motion design across components.
 */

/** Premium easing curve used across all Framer Motion animations */
export const EASE_SMOOTH = [0.16, 1, 0.3, 1] as const;

/** Standard easing for interactive elements */
export const EASE_INTERACTIVE = [0.25, 0.46, 0.45, 0.94] as const;

/** Duration tokens (in seconds) */
export const DURATION = {
  fast: 0.2,
  normal: 0.4,
  slow: 0.6,
  entrance: 0.8,
  dramatic: 1.2,
} as const;

/** Viewport margin for scroll-triggered animations */
export const VIEWPORT_MARGIN = "-100px" as const;

/** Common transition presets for Framer Motion */
export const TRANSITIONS = {
  /** Default entrance animation */
  entrance: {
    duration: DURATION.entrance,
    ease: EASE_SMOOTH,
  },
  /** Fast micro-interaction */
  micro: {
    duration: DURATION.fast,
    ease: EASE_INTERACTIVE,
  },
  /** Spring-based bouncy transition */
  spring: {
    type: "spring" as const,
    stiffness: 300,
    damping: 30,
  },
} as const;
