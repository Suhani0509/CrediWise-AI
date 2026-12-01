"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Bot,
  MessageCircle,
  X,
  Send,
  Loader2,
  Info,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { DashboardData } from "@/services/dashboard/dashboard";
import type { AgentAnalysisResult } from "./CreditDashboard";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface AICoachDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  dashboard: DashboardData;
  agentResult?: AgentAnalysisResult | null;
}

const STARTER_QUESTIONS = [
  "Why is my credit score where it is?",
  "Can I afford a ₹10 lakh personal loan right now?",
  "What should I do first to improve my score?",
];

export function AICoachDrawer({
  isOpen,
  onClose,
  dashboard,
  agentResult,
}: AICoachDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef<boolean>(true);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Focus input when drawer opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 250);
    }
  }, [isOpen]);

  // Track manual scrolling: only consider "near bottom" if within 100px of bottom
  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const { scrollTop, scrollHeight, clientHeight } = container;
    const nearBottom = scrollHeight - scrollTop - clientHeight < 100;
    isNearBottomRef.current = nearBottom;
  };

  // Auto-scroll to newest message ONLY if user hasn't manually scrolled up
  useEffect(() => {
    if (isNearBottomRef.current && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: scrollContainerRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, chatLoading]);

  // Build financial context for DeepSeek /api/ai (using real agent results first)
  const buildContext = useCallback(() => {
    const effectiveCibil = agentResult?.estimated_cibil_score ?? dashboard.cibilScore;
    const effectiveHealth = agentResult?.health_score ?? dashboard.healthScore;
    const effectiveReadiness = agentResult?.loan_readiness ?? dashboard.loanReadiness;
    const effectiveUtilization = agentResult?.utilization ?? dashboard.utilization;
    const effectiveRecommendations =
      agentResult?.recommendations?.length
        ? agentResult.recommendations
        : dashboard.recommendations;

    return {
      name: dashboard.name,
      cibilScore: effectiveCibil,
      healthScore: effectiveHealth,
      loanReadiness: effectiveReadiness,
      utilization: effectiveUtilization,
      monthlyIncome: dashboard.monthlyIncome,
      activeLoans: dashboard.activeLoans,
      recommendations: effectiveRecommendations,
      metrics: {
        ...dashboard.metrics,
        ...(agentResult?.metrics?.dti?.is_available &&
        agentResult.metrics.dti.dti_pct !== undefined &&
        agentResult.metrics.dti.dti_pct !== null
          ? { debtRatio: agentResult.metrics.dti.dti_pct }
          : agentResult?.metrics?.debt_ratio_pct !== undefined
            ? { debtRatio: agentResult.metrics.debt_ratio_pct }
            : {}),
      },
      ...(dashboard.creditCards?.length ? { creditCards: dashboard.creditCards } : {}),
      ...(dashboard.emiTimeline?.length ? { emiTimeline: dashboard.emiTimeline } : {}),
      ...(agentResult?.ai_summary ? { ai_summary: agentResult.ai_summary } : {}),
      ...(agentResult?.financial_plan ? { financial_plan: agentResult.financial_plan } : {}),
      ...(agentResult?.priorities?.length ? { priorities: agentResult.priorities } : {}),
      ...(agentResult?.weekly_plan?.length ? { weekly_plan: agentResult.weekly_plan } : {}),
      ...(agentResult?.risks_detected?.length ? { risks_detected: agentResult.risks_detected } : {}),
      ...(agentResult?.service_offline ? { agent_offline: true } : {}),
      ...(agentResult?.pending_actions?.length
        ? {
            pending_actions: agentResult.pending_actions.map((a) => ({
              description: a.description,
              action_type: a.action_type,
              status: a.status,
            })),
          }
        : {}),
    };
  }, [dashboard, agentResult]);

  // Send message
  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || chatLoading) return;

      setChatError(null);
      const userMessage: ChatMessage = { role: "user", content: trimmed };
      const updatedHistory = [...messages, userMessage];
      setMessages(updatedHistory);
      setInputValue("");
      setChatLoading(true);

      // Force scroll on user's own sent message
      isNearBottomRef.current = true;
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTo({
          top: scrollContainerRef.current.scrollHeight,
          behavior: "smooth",
        });
      }

      try {
        const res = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: updatedHistory,
            context: buildContext(),
          }),
        });

        if (res.status === 401) {
          setChatError("Session expired. Please refresh the page and sign in again.");
          setChatLoading(false);
          return;
        }

        if (!res.ok) {
          setChatError("The AI Coach is temporarily unavailable. Please try again.");
          setChatLoading(false);
          return;
        }

        const data = await res.json();
        const reply: string = data.reply ?? "I'm sorry, I couldn't generate a response right now.";
        setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
      } catch {
        setChatError("Network error. Please check your connection and try again.");
      } finally {
        setChatLoading(false);
      }
    },
    [messages, chatLoading, buildContext]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(inputValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputValue);
    }
  };

  return (
    <>
      {/* ─── SUBTLE BACKDROP OVERLAY ─── */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/25 backdrop-blur-[2px] z-50 cursor-pointer"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* ─── SLIDE-IN DRAWER CONTAINER (Persistent in DOM to preserve chat history) ─── */}
      <div
        id="ai-coach-drawer"
        aria-label="Ask Rollie Chat Drawer"
        role="dialog"
        aria-modal="true"
        className={`fixed top-0 right-0 h-full w-full sm:w-[480px] sm:max-w-[480px] bg-[#FAF6EF] border-l border-[#E2D7C9] z-50 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full pointer-events-none"
        }`}
      >
        {/* ─── 1. HEADER ─── */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2D7C9] bg-[#F3EDE3] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#76558F] flex items-center justify-center text-white shadow-xs">
              <Bot size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#302438] tracking-tight">
                  Ask Rollie
                </h2>
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EAE1F1] border border-[#E2D7C9] text-[#76558F] text-[10px] font-bold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#76558F] animate-pulse" />
                  Live
                </span>
              </div>
              <p className="text-xs text-[#776F77]">
                Your CrediWise financial assistant
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ask Rollie Chat"
            className="w-9 h-9 rounded-xl border border-[#E2D7C9] bg-[#FAF6EF] hover:bg-[#EAE0D3] flex items-center justify-center text-[#776F77] hover:text-[#302438] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* ─── 2. MAIN CONVERSATION AREA (Vertically Scrollable) ─── */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4 scroll-smooth bg-[#FAF6EF]"
        >
          {/* Bureau Disclaimer */}
          <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#EAE0D3]/70 border border-[#E2D7C9]">
            <Info size={14} className="text-[#76558F] shrink-0 mt-0.5" />
            <p className="text-[11px] text-[#302438] leading-relaxed">
              CIBIL scores shown are <strong>estimates from self-reported data</strong>, not verified by any credit bureau. Rollie is a read-only assistant and cannot execute financial transactions.
            </p>
          </div>

          {/* Messages */}
          {messages.length === 0 ? (
            <div className="py-6 flex flex-col items-center text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#EAE1F1] border border-[#E2D7C9] flex items-center justify-center text-[#76558F]">
                <MessageCircle size={24} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#302438]">
                  Hey! I&apos;m Rollie 👋
                </h3>
                <p className="text-xs text-[#776F77] mt-1.5 max-w-sm leading-relaxed">
                  I&apos;m here to help you understand your credit health, make sense of your loans and work towards your financial goals. What would you like to figure out today?
                </p>
              </div>

              {/* Starter questions */}
              <div className="w-full space-y-2 pt-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#776F77] block text-left">
                  Suggested Questions
                </span>
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    disabled={chatLoading}
                    className="w-full text-left px-4 py-3 rounded-xl border border-[#E2D7C9] bg-[#EAE0D3]/50 hover:bg-[#EAE0D3] text-xs text-[#302438] font-medium transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-between group"
                  >
                    <span>{q}</span>
                    <Sparkles size={13} className="text-[#76558F] shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "assistant" && (
                  <div className="w-7 h-7 rounded-lg bg-[#76558F] flex items-center justify-center shrink-0 mt-0.5 mr-2 text-white">
                    <Bot size={13} />
                  </div>
                )}
                <div
                  className={`max-w-[85%] px-4 py-3 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-wrap shadow-xs ${
                    msg.role === "user"
                      ? "bg-[#76558F] text-white rounded-br-sm"
                      : "bg-[#EAE0D3] border border-[#E2D7C9] text-[#302438] rounded-bl-sm"
                  }`}
                >
                  {msg.content}
                </div>
              </motion.div>
            ))
          )}

          {/* Typing Indicator */}
          {chatLoading && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-start items-center gap-2"
            >
              <div className="w-7 h-7 rounded-lg bg-[#76558F] flex items-center justify-center shrink-0 text-white">
                <Bot size={13} />
              </div>
              <div className="px-4 py-2.5 rounded-2xl rounded-bl-sm bg-[#EAE0D3] border border-[#E2D7C9] flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#76558F] animate-bounce" style={{ animationDelay: "0ms" }} />
                  <div className="w-1.5 h-1.5 rounded-full bg-[#76558F] animate-bounce" style={{ animationDelay: "120ms" }} />
                  <div className="w-1.5 h-1.5 rounded-full bg-[#76558F] animate-bounce" style={{ animationDelay: "240ms" }} />
                </div>
                <span className="text-xs font-medium text-[#776F77]">Rollie is thinking...</span>
              </div>
            </motion.div>
          )}

          {/* Error Message */}
          {chatError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {chatError}
            </div>
          )}
        </div>

        {/* ─── 3. BOTTOM COMPOSER (Fixed at Bottom) ─── */}
        <div className="p-4 border-t border-[#E2D7C9] bg-[#F3EDE3] shrink-0">
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={chatLoading}
              placeholder="Ask Rollie about your credit, loans, or next steps…"
              className="flex-1 px-4 py-3 rounded-xl bg-[#FAF6EF] border border-[#E2D7C9] text-xs sm:text-sm text-[#302438] placeholder:text-[#776F77] outline-none focus:border-[#76558F] focus:bg-[#FAF6EF] transition-all disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={chatLoading || !inputValue.trim()}
              aria-label="Send message to Rollie"
              className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#76558F] hover:bg-[#634579] text-white shadow-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              {chatLoading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Send size={16} />
              )}
            </button>
          </form>
          <p className="text-[10px] text-[#776F77] text-center mt-2">
            Ask Rollie · Your CrediWise financial assistant
          </p>
        </div>
      </div>
    </>
  );
}
