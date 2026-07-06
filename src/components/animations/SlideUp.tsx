"use client";

import { motion, HTMLMotionProps } from "framer-motion";
import { ReactNode } from "react";

export interface SlideUpProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  duration?: number;
  delay?: number;
  offset?: number;
  viewportOnce?: boolean;
}

export const SlideUp = ({
  children,
  duration = 0.8,
  delay = 0,
  offset = 50,
  viewportOnce = true,
  ...props
}: SlideUpProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: offset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: viewportOnce, margin: "-100px" }}
      transition={{ duration, delay, ease: [0.16, 1, 0.3, 1] }}
      {...props}
    >
      {children}
    </motion.div>
  );
};
