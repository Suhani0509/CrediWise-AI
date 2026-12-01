const features = [
  {
    id: "f1",
    icon: "📊",
    title: "Credit Health Score",
    description:
      "CrediWise computes a credit health score from your self-reported financial profile — covering utilization, payment history, enquiries, credit mix and income stability. Scores are estimates, not bureau-verified.",
    badge: "Estimated · Self-reported",
    badgeColor: "text-amber-700 bg-amber-50 border-amber-200",
  },
  {
    id: "f2",
    icon: "🤖",
    title: "AI Financial Strategist",
    description:
      "An AI agent analyses your profile, generates a personalised financial plan, and surfaces specific recommendations. The agent will not take any action without your explicit approval.",
    badge: "Human approval required",
    badgeColor: "text-violet-700 bg-violet-50 border-violet-200",
  },
  {
    id: "f3",
    icon: "💬",
    title: "AI Coach Chatbot",
    description:
      "Ask your AI Coach questions about your credit score, utilization, loan affordability or recommendations. The coach uses your actual financial profile — it does not invent data.",
    badge: "Read-only · Conversational",
    badgeColor: "text-blue-700 bg-blue-50 border-blue-200",
  },
  {
    id: "f4",
    icon: "🏦",
    title: "Loan Readiness",
    description:
      "Understand what loan amount you may be eligible for based on your income, utilization, and health score. All figures are estimates to help you plan — not pre-approval decisions.",
    badge: "Estimates only",
    badgeColor: "text-amber-700 bg-amber-50 border-amber-200",
  },
  {
    id: "f5",
    icon: "📈",
    title: "Score Trajectory",
    description:
      "See a projected score improvement if you follow the recommendations. Projections are illustrative and depend on your actual financial behaviour.",
    badge: "Illustrative projection",
    badgeColor: "text-amber-700 bg-amber-50 border-amber-200",
  },
  {
    id: "f6",
    icon: "🔔",
    title: "Actionable Weekly Goals",
    description:
      "Every week, CrediWise gives you a focused shortlist of actions — ranked by expected impact — so you know exactly what to work on first.",
    badge: "Priority-ranked",
    badgeColor: "text-emerald-700 bg-emerald-50 border-emerald-200",
  },
];

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="w-full bg-[#FAF8F5] py-20 px-6 md:px-12 lg:px-20"
    >
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <span className="text-xs font-semibold text-violet-700 uppercase tracking-widest block mb-3">
            What CrediWise Does
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-[#1C1028] mb-4">
            Tools built around your financial reality
          </h2>
          <p className="text-[#4A4458] max-w-2xl mx-auto leading-relaxed">
            Every feature is grounded in the financial data you provide.
            CrediWise does not connect to official credit bureaus and
            does not access your bank accounts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => (
            <div
              key={f.id}
              className="flex flex-col p-6 rounded-2xl border border-[#E8E0F0] bg-white hover:border-violet-200 hover:shadow-md hover:shadow-violet-50 transition-all"
            >
              <span className="text-3xl mb-4">{f.icon}</span>
              <h3 className="text-base font-semibold text-[#1C1028] mb-2">
                {f.title}
              </h3>
              <p className="text-sm text-[#4A4458] leading-relaxed flex-1">
                {f.description}
              </p>
              <span
                className={`mt-4 self-start text-[11px] font-semibold px-2.5 py-1 rounded-full border ${f.badgeColor}`}
              >
                {f.badge}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
