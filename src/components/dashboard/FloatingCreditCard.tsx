"use client";

import {
    motion,
    useMotionValue,
    useSpring,
    useTransform,
} from "framer-motion";
import { ShieldCheck, Sparkles } from "lucide-react";
import { useRef } from "react";

interface FloatingCreditCardProps {
    name: string;
    healthScore: number;
    memberSince?: string;
}

export default function FloatingCreditCard({
    name,
    healthScore,
    memberSince,
}: FloatingCreditCardProps) {
    const ref = useRef<HTMLDivElement>(null);

    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);

    const rotateX = useSpring(
        useTransform(mouseY, [-200, 200], [12, -12]),
        { stiffness: 140, damping: 20 }
    );

    const rotateY = useSpring(
        useTransform(mouseX, [-200, 200], [-12, 12]),
        { stiffness: 140, damping: 20 }
    );

    function handleMove(
        e: React.MouseEvent<HTMLDivElement>
    ) {
        if (!ref.current) return;

        const rect = ref.current.getBoundingClientRect();

        mouseX.set(
            e.clientX - rect.left - rect.width / 2
        );

        mouseY.set(
            e.clientY - rect.top - rect.height / 2
        );
    }

    function reset() {
        mouseX.set(0);
        mouseY.set(0);
    }

    const year =
        memberSince ??
        new Date().getFullYear().toString();

    return (
        <motion.div
            className="relative mx-auto w-[420px] max-w-full"
            initial={{ opacity: 0, y: 80 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
                duration: 1,
                ease: [0.22, 1, 0.36, 1],
            }}
        >
            <motion.div
                animate={{
                    scale: [1, 1.08, 1],
                    opacity: [0.45, 0.7, 0.45],
                }}
                transition={{
                    repeat: Infinity,
                    duration: 5,
                }}
                className="absolute -inset-8 rounded-full blur-[80px] bg-gradient-to-r from-violet-600/40 via-fuchsia-500/30 to-cyan-500/30"
            />

            <motion.div
                ref={ref}
                onMouseMove={handleMove}
                onMouseLeave={reset}
                style={{
                    rotateX,
                    rotateY,
                    transformPerspective: 1200,
                }}
                animate={{
                    y: [0, -12, 0],
                }}
                transition={{
                    repeat: Infinity,
                    duration: 6,
                    ease: "easeInOut",
                }}
                className="relative h-[260px] rounded-[34px] overflow-hidden border border-white/10 bg-gradient-to-br from-[#18122B] via-[#2B1F52] to-[#3F2D73] shadow-[0_30px_80px_rgba(0,0,0,0.55)] backdrop-blur-3xl"
            >
                <motion.div
                    animate={{
                        x: ["-120%", "150%"],
                    }}
                    transition={{
                        repeat: Infinity,
                        duration: 4,
                        ease: "linear",
                    }}
                    className="absolute inset-y-0 w-24 rotate-12 bg-white/20 blur-2xl"
                />

                <div className="absolute inset-0 opacity-[0.05] bg-[radial-gradient(circle_at_center,white_1px,transparent_1px)] bg-[length:20px_20px]" />

                <div className="relative flex h-full flex-col justify-between p-7">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs uppercase tracking-[0.35em] text-violet-200/80">
                                CrediWise AI
                            </p>

                            <h3 className="mt-2 text-3xl font-semibold text-white">
                                Premium
                            </h3>
                        </div>

                        <ShieldCheck
                            className="text-emerald-400"
                            size={32}
                        />
                    </div>

                    <div className="flex items-center gap-4">
                        <motion.div
                            animate={{
                                scale: [1, 1.15, 1],
                            }}
                            transition={{
                                repeat: Infinity,
                                duration: 2,
                            }}
                            className="relative h-16 w-16 rounded-full bg-gradient-to-br from-violet-400 to-fuchsia-500 flex items-center justify-center shadow-[0_0_60px_rgba(168,85,247,0.8)]"
                        >
                            <Sparkles
                                className="text-white"
                                size={26}
                            />
                        </motion.div>

                        <div>
                            <p className="text-xs uppercase tracking-[0.25em] text-zinc-300">
                                Credit Health
                            </p>

                            <h2 className="mt-1 text-5xl font-bold text-white">
                                {healthScore}
                            </h2>
                        </div>
                    </div>

                    <div className="flex items-end justify-between">
                        <div>
                            <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-300">
                                Member
                            </p>

                            <h4 className="mt-2 text-lg font-medium text-white">
                                {name.toUpperCase()}
                            </h4>
                        </div>

                        <div className="text-right">
                            <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-300">
                                Since
                            </p>

                            <h4 className="mt-2 text-lg text-white">
                                {year}
                            </h4>
                        </div>
                    </div>
                </div>
            </motion.div>
        </motion.div>
    );
}