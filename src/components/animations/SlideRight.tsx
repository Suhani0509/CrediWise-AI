"use client";

import { motion, HTMLMotionProps } from "framer-motion";
import { ReactNode } from "react";

export interface SlideRightProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  duration?: number;
  delay?: number;
  offset?: number;
  viewportOnce?: boolean;
}

export const SlideRight = ({
  children,
  duration = 0.8,
  delay = 0,
  offset = -50,
  viewportOnce = true,
  ...props
}: SlideRightProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: offset }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: viewportOnce, margin: "-100px" }}
      transition={{ duration, delay, ease: [0.16, 1, 0.3, 1] }}
      {...props}
    >
      {children}
    </motion.div>
  );
};
