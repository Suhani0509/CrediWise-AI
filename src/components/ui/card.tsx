import * as React from "react";
import { cn } from "@/lib/utils";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
    glow?: boolean;
}

export function Card({
    className,
    glow = false,
    children,
    ...props
}: CardProps) {
    return (
        <div
            className={cn(
                `
        relative
        overflow-hidden
        rounded-3xl
        border
        border-white/10
        bg-white/[0.04]
        backdrop-blur-2xl
        shadow-[0_10px_50px_rgba(0,0,0,0.35)]
        transition-all
        duration-500
        hover:border-violet-500/30
        hover:bg-white/[0.06]
        `,
                glow &&
                `
          before:absolute
          before:inset-0
          before:bg-[radial-gradient(circle_at_top,rgba(139,92,246,0.18),transparent_60%)]
          before:pointer-events-none
          `,
                className
            )}
            {...props}
        >
            {children}
        </div>
    );
}