"use client";

import { useState, useEffect } from "react";

interface ParallaxValues {
  x: number;
  y: number;
}

export function useParallax(strength = 20): ParallaxValues {
  const [position, setPosition] = useState<ParallaxValues>({ x: 0, y: 0 });

  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;

      const x = ((e.clientX - centerX) / centerX) * strength;
      const y = ((e.clientY - centerY) / centerY) * strength;

      setPosition({ x, y });
    }

    window.addEventListener("mousemove", handleMouseMove);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, [strength]);

  return position;
}
