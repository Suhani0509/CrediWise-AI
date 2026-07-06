"use client";

import { useScroll } from "framer-motion";
import { RefObject } from "react";

export const useScrollProgress = (targetRef?: RefObject<HTMLElement | null>) => {
  const { scrollY, scrollYProgress } = useScroll({
    target: targetRef || undefined,
    offset: ["start start", "end end"],
  });

  return { scrollY, scrollYProgress };
};
