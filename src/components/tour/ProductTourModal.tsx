"use client";

import React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Sparkles,
  Check,
  ShieldCheck,
} from "lucide-react";
import { useProductTour, TOUR_STEPS } from "@/context/ProductTourContext";
import { TourStepPreviews } from "./TourStepPreviews";

export function ProductTourModal() {
  const {
    isTourOpen,
    currentStep,
    closeTour,
    nextStep,
    prevStep,
    goToStep,
    restartTour,
  } = useProductTour();

  if (!isTourOpen) return null;

  const stepData = TOUR_STEPS[currentStep - 1];
  const isFirstStep = currentStep === 1;
  const isLastStep = currentStep === TOUR_STEPS.length;

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-8 bg-black/50 backdrop-blur-sm overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label="CrediWise Interactive Product Tour"
      >
        {/* Backdrop dismiss */}
        <div
          className="fixed inset-0"
          onClick={closeTour}
          aria-hidden="true"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-4xl lg:max-w-5xl max-h-[92vh] flex flex-col rounded-3xl border border-[#E2D7C9] bg-[#FAF8F5] shadow-2xl overflow-hidden font-sans"
        >
          {/* ─── MODAL HEADER ─── */}
          <div className="flex items-center justify-between px-5 sm:px-7 py-4 border-b border-[#E2D7C9] bg-[#FAF6EF]">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-violet-700 text-white flex items-center justify-center font-black text-xs shadow-xs">
                C
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#1C1028] tracking-tight">
                    CrediWise <span className="text-violet-700">Tour</span>
                  </span>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#EAE1F1] text-[#76558F] border border-[#D5C6E2]">
                    Step {currentStep} of {TOUR_STEPS.length}
                  </span>
                </div>
                <p className="text-[11px] text-[#776F77] hidden sm:block">
                  Explore how CrediWise simplifies credit intelligence
                </p>
              </div>
            </div>

            {/* Header Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={restartTour}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#E2D7C9] bg-[#FFFCF7] hover:bg-[#EAE0D3] text-xs font-semibold text-[#4A4458] transition-colors cursor-pointer"
                title="Restart Tour"
              >
                <RotateCcw size={12} className="text-[#76558F]" />
                <span>Restart</span>
              </button>

              <button
                type="button"
                onClick={closeTour}
                className="px-3 py-1.5 rounded-full text-xs font-semibold text-[#776F77] hover:text-[#1C1028] transition-colors cursor-pointer"
              >
                Skip Tour
              </button>

              <button
                type="button"
                onClick={closeTour}
                aria-label="Close tour"
                className="w-8 h-8 rounded-full border border-[#E2D7C9] bg-[#FFFCF7] hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-[#4A4458] flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* ─── 7-STEP PROGRESS BAR ─── */}
          <div className="px-5 sm:px-7 py-2 bg-[#FAF6EF]/60 border-b border-[#E2D7C9]/60 flex items-center gap-1.5 overflow-x-auto">
            {TOUR_STEPS.map((stepItem) => {
              const isActive = stepItem.id === currentStep;
              const isPast = stepItem.id < currentStep;

              return (
                <button
                  key={stepItem.id}
                  type="button"
                  onClick={() => goToStep(stepItem.id)}
                  aria-label={`Jump to step ${stepItem.id}: ${stepItem.title}`}
                  className="flex-1 min-w-[28px] h-2 rounded-full transition-all cursor-pointer relative group"
                  style={{
                    backgroundColor: isActive
                      ? "#6D28D9"
                      : isPast
                      ? "#A78BFA"
                      : "#E2D7C9",
                  }}
                >
                  <span className="sr-only">
                    {stepItem.id}. {stepItem.title}
                  </span>
                  {/* Tooltip on hover */}
                  <span className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 hidden group-hover:flex px-2 py-0.5 rounded bg-[#1C1028] text-white text-[10px] whitespace-nowrap z-20 pointer-events-none">
                    {stepItem.id}. {stepItem.title}
                  </span>
                </button>
              );
            })}
          </div>

          {/* ─── MODAL BODY: 2 COLUMNS ─── */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center bg-[#FAF8F5]">
            {/* Left Column: Description & Highlights */}
            <div className="lg:col-span-6 flex flex-col justify-between space-y-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-violet-700 bg-violet-100/70 border border-violet-200 px-2.5 py-1 rounded-full inline-block mb-2">
                  {stepData.category}
                </span>

                <h3 className="text-xl sm:text-2xl font-extrabold text-[#1C1028] tracking-tight leading-tight">
                  {stepData.title}
                </h3>

                <p className="text-xs sm:text-sm text-[#4A4458] mt-2.5 leading-relaxed">
                  {stepData.shortDesc}
                </p>
              </div>

              {/* Highlights List */}
              <div className="space-y-2 py-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A6E8A] block">
                  Key Capabilities
                </span>
                <ul className="space-y-2">
                  {stepData.highlights.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs text-[#302438]">
                      <div className="w-4 h-4 rounded-full bg-violet-100 border border-violet-300 text-violet-700 flex items-center justify-center shrink-0 mt-0.5">
                        <Check size={10} strokeWidth={3} />
                      </div>
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Trust/Accuracy Note */}
              {stepData.trustNote && (
                <div className="p-3 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9] flex items-start gap-2 text-[11px] text-[#776F77]">
                  <ShieldCheck size={14} className="text-violet-700 shrink-0 mt-0.5" />
                  <p className="leading-snug">
                    <strong className="text-[#302438]">Transparency Note:</strong> {stepData.trustNote}
                  </p>
                </div>
              )}
            </div>

            {/* Right Column: Faithful Preview Mockup */}
            <div className="lg:col-span-6 w-full">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="w-full"
                >
                  <TourStepPreviews step={currentStep} />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* ─── MODAL FOOTER CONTROLS ─── */}
          <div className="px-5 sm:px-7 py-4 border-t border-[#E2D7C9] bg-[#FAF6EF] flex flex-col sm:flex-row items-center justify-between gap-3">
            {/* Step navigation & keyboard hints */}
            <div className="flex items-center gap-2 text-xs text-[#7A6E8A]">
              <span>Step {currentStep} of {TOUR_STEPS.length}</span>
              <span className="hidden md:inline">·</span>
              <span className="hidden md:inline text-[11px]">
                Navigate using <kbd className="px-1.5 py-0.5 bg-[#FFFCF7] border border-[#E2D7C9] rounded text-[10px] font-mono">←</kbd> and <kbd className="px-1.5 py-0.5 bg-[#FFFCF7] border border-[#E2D7C9] rounded text-[10px] font-mono">→</kbd>
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              {!isFirstStep && (
                <button
                  type="button"
                  onClick={prevStep}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl border border-[#E2D7C9] bg-[#FFFCF7] hover:bg-[#EAE0D3] text-xs font-semibold text-[#302438] transition-colors cursor-pointer shadow-2xs"
                >
                  <ArrowLeft size={14} />
                  <span>Previous</span>
                </button>
              )}

              {!isLastStep ? (
                <button
                  type="button"
                  onClick={nextStep}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold transition-colors shadow-sm shadow-violet-200 cursor-pointer"
                >
                  <span>Next: {TOUR_STEPS[currentStep].title}</span>
                  <ArrowRight size={14} />
                </button>
              ) : (
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={restartTour}
                    className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl border border-[#E2D7C9] bg-[#FFFCF7] hover:bg-[#EAE0D3] text-xs font-semibold text-[#302438] transition-colors cursor-pointer"
                  >
                    <RotateCcw size={13} />
                    <span>Restart Tour</span>
                  </button>

                  <Link
                    href="/signup"
                    onClick={closeTour}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold transition-colors shadow-sm shadow-violet-200"
                  >
                    <Sparkles size={14} />
                    <span>Create Free Account</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
