export function ProblemSection() {
  return (
    <section
      id="problem"
      className="w-full bg-[#1C1028] text-white py-20 px-6 md:px-12 lg:px-20"
    >
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-xs font-semibold text-violet-400 uppercase tracking-widest block mb-4">
              The Problem
            </span>
            <h2 className="text-3xl md:text-4xl font-bold leading-tight mb-5">
              Your credit score affects every major financial decision — but most people don&apos;t know what&apos;s driving it.
            </h2>
            <p className="text-[#B8A9CC] leading-relaxed">
              Loan applications, credit card limits, interest rates and even rental approvals depend on your CIBIL score.
              Yet credit reports are dense, jargon-filled and rarely actionable. Most people only check their score when they
              are already applying for credit — too late to make meaningful improvements.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            {[
              {
                icon: "📄",
                title: "Credit reports are hard to read",
                body: "Bureau reports contain dozens of fields that require financial expertise to interpret correctly.",
              },
              {
                icon: "⏳",
                title: "Improvement takes months",
                body: "Without a clear plan, most people make changes in the wrong order and see little improvement.",
              },
              {
                icon: "🔍",
                title: "No early warning system",
                body: "Problems like high utilization or missed payments compound silently until they hurt your score.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex gap-4 p-4 rounded-xl border border-white/[0.08] bg-white/[0.03]"
              >
                <span className="text-2xl shrink-0">{item.icon}</span>
                <div>
                  <p className="text-sm font-semibold text-white mb-1">{item.title}</p>
                  <p className="text-sm text-[#B8A9CC] leading-relaxed">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
