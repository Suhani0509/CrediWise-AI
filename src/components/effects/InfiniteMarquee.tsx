"use client";

import React, { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { cn } from "@/lib/utils";

interface InfiniteMarqueeProps extends React.HTMLProps<HTMLDivElement> {
  children: React.ReactNode;
  speed?: number;
  direction?: "left" | "right";
  pauseOnHover?: boolean;
}

export const InfiniteMarquee = ({
  children,
  speed = 50,
  direction = "left",
  pauseOnHover = true,
  className,
  ...props
}: InfiniteMarqueeProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const container = containerRef.current;
    const wrapper = wrapperRef.current;
    if (!container || !wrapper) return;

    const wrapperWidth = wrapper.offsetWidth;
    const totalDist = wrapperWidth;
    const duration = totalDist / speed;

    const tl = gsap.to(wrapper, {
      x: direction === "left" ? "-50%" : "0%",
      ease: "none",
      duration: duration,
      repeat: -1,
    });

    if (direction === "right") {
      gsap.set(wrapper, { x: "-50%" });
    } else {
      gsap.set(wrapper, { x: "0%" });
    }

    if (pauseOnHover) {
      const enter = () => tl.pause();
      const leave = () => tl.resume();
      container.addEventListener("mouseenter", enter);
      container.addEventListener("mouseleave", leave);

      return () => {
        container.removeEventListener("mouseenter", enter);
        container.removeEventListener("mouseleave", leave);
        tl.kill();
      };
    }

    return () => {
      tl.kill();
    };
  }, [speed, direction, pauseOnHover]);

  return (
    <div
      ref={containerRef}
      className={cn("overflow-hidden w-full relative z-10 flex select-none", className)}
      style={{
        maskImage: "linear-gradient(to right, transparent, black 15%, black 85%, transparent)",
        WebkitMaskImage: "linear-gradient(to right, transparent, black 15%, black 85%, transparent)",
      }}
      {...props}
    >
      <div ref={wrapperRef} className="flex w-max flex-nowrap shrink-0">
        <div className="flex gap-16 px-8 items-center shrink-0">{children}</div>
        <div className="flex gap-16 px-8 items-center shrink-0">{children}</div>
      </div>
    </div>
  );
};
