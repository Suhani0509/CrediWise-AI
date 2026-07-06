"use client";

import React, { useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

interface CursorSpotlightProps extends React.HTMLProps<HTMLDivElement> {
  children?: React.ReactNode;
  spotlightColor?: string;
  spotlightSize?: number;
}

export const CursorSpotlight = ({
  className,
  children,
  spotlightColor = "rgba(124, 58, 237, 0.15)",
  spotlightSize = 400,
  ...props
}: CursorSpotlightProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  
  // Ref tracking coordinates to avoid React render cycles
  const mouseCoords = useRef({ x: 0, y: 0 });
  const currentCoords = useRef({ x: 0, y: 0 });
  const isMoving = useRef(false);

  useEffect(() => {
    const container = containerRef.current;
    const spotlight = spotlightRef.current;
    if (!container || !spotlight) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouseCoords.current.x = e.clientX - rect.left;
      mouseCoords.current.y = e.clientY - rect.top;

      if (!isMoving.current) {
        isMoving.current = true;
        requestAnimationFrame(updateSpotlight);
      }
    };

    const updateSpotlight = () => {
      if (!container || !spotlight) {
        isMoving.current = false;
        return;
      }
      
      // Lerp logic for smooth lag following
      currentCoords.current.x += (mouseCoords.current.x - currentCoords.current.x) * 0.15;
      currentCoords.current.y += (mouseCoords.current.y - currentCoords.current.y) * 0.15;

      spotlight.style.background = `radial-gradient(${spotlightSize}px circle at ${currentCoords.current.x}px ${currentCoords.current.y}px, ${spotlightColor}, transparent 80%)`;

      const dx = Math.abs(mouseCoords.current.x - currentCoords.current.x);
      const dy = Math.abs(mouseCoords.current.y - currentCoords.current.y);

      if (dx > 0.1 || dy > 0.1) {
        requestAnimationFrame(updateSpotlight);
      } else {
        isMoving.current = false;
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, [spotlightColor, spotlightSize]);

  return (
    <div
      ref={containerRef}
      className={cn("relative overflow-hidden w-full h-full", className)}
      {...props}
    >
      <div
        ref={spotlightRef}
        className="absolute inset-0 pointer-events-none z-0"
        style={{
          background: `radial-gradient(${spotlightSize}px circle at 0px 0px, transparent, transparent)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
};
