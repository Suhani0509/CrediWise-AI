import React from "react";
import { ShieldCheck, Lock, Eye, CheckCircle } from "lucide-react";

export function TrustSection() {
  return (
    <section
      id="security"
      className="w-full bg-[#FAF8F5] py-24 px-6 md:px-12 lg:px-20"
    >
      <div className="max-w-6xl mx-auto">
        <div className="max-w-3xl mb-16">
          <span className="text-xs font-semibold text-violet-700 uppercase tracking-widest block mb-3">
            Trust & Safeguards
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-[#1C1028] mb-4">
            Designed for financial clarity, protected by design
          </h2>
          <p className="text-[#4A4458] text-base leading-relaxed">
            CrediWise is built with strict privacy boundaries, verified authentication tokens,
            and human approval gates. We prioritize data accuracy and safety over automation hype.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-7 rounded-2xl bg-white border border-[#E8E0F0] flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-700 mb-5">
                <ShieldCheck size={20} />
              </div>
              <h3 className="text-lg font-bold text-[#1C1028] mb-2">
                Human-in-the-Loop Control
              </h3>
              <p className="text-sm text-[#4A4458] leading-relaxed">
                The LangGraph agent cannot execute actions on your behalf without your explicit consent.
                Every recommended debt adjustment, payment reallocation, or credit line change requires
                your manual review and approval.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-[#F0EBF8] flex items-center gap-2 text-xs font-medium text-violet-700">
              <CheckCircle size={14} />
              <span>Full user approval control</span>
            </div>
          </div>

          <div className="p-7 rounded-2xl bg-white border border-[#E8E0F0] flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-700 mb-5">
                <Lock size={20} />
              </div>
              <h3 className="text-lg font-bold text-[#1C1028] mb-2">
                Authenticated Supabase Auth & RLS
              </h3>
              <p className="text-sm text-[#4A4458] leading-relaxed">
                Your data is linked to your verified cryptographic session. All API routes enforce server-side
                bearer token validation, and row-level security guarantees you only ever inspect your own profile.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-[#F0EBF8] flex items-center gap-2 text-xs font-medium text-violet-700">
              <CheckCircle size={14} />
              <span>Session-verified data access</span>
            </div>
          </div>

          <div className="p-7 rounded-2xl bg-white border border-[#E8E0F0] flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-700 mb-5">
                <Eye size={20} />
              </div>
              <h3 className="text-lg font-bold text-[#1C1028] mb-2">
                Honest Estimation Transparency
              </h3>
              <p className="text-sm text-[#4A4458] leading-relaxed">
                We clearly label scores and eligibility estimates as mathematical approximations based on
                self-reported data. We never impersonate official bureau reports or claim access to unauthorized accounts.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-[#F0EBF8] flex items-center gap-2 text-xs font-medium text-violet-700">
              <CheckCircle size={14} />
              <span>Zero fabricated bureau claims</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
