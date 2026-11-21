import { getProfile } from "@/services/profile/profile";

export interface DashboardData {
    name: string;

    healthScore: number;

    cibilScore: number;

    trend: number;

    loanReadiness: number;

    utilization: number;

    monthlyIncome: number;

    activeLoans: string;

    recommendations: string[];

    aiMessage: string;

    emiTimeline: {
        title: string;
        amount: number;
        daysLeft: number;
    }[];

    metrics: {
        debtRatio: number;
        creditAge: number;
        enquiries: number;
        paymentHistory: number;
    };

    weeklyGoals: string[];
}

export async function getDashboardData(): Promise<DashboardData | null> {
    const profile = await getProfile();

    if (!profile) return null;

    const monthlyIncome = Number(profile.monthly_income ?? 0);

    const creditLimit = Number(profile.credit_limit ?? 0);

    const outstandingBalance = Number(
        profile.outstanding_balance ?? 0
    );

    const utilization =
        creditLimit > 0
            ? Math.round(
                (outstandingBalance / creditLimit) * 100
            )
            : 0;

    let score = 100;

    // ----------------------------
    // Credit Utilization
    // ----------------------------

    if (utilization <= 10)
        score += 5;
    else if (utilization <= 30)
        score += 0;
    else if (utilization <= 50)
        score -= 10;
    else if (utilization <= 75)
        score -= 20;
    else
        score -= 30;

    // ----------------------------
    // Missed Payments
    // ----------------------------

    score -= (profile.missed_payments ?? 0) * 12;

    // ----------------------------
    // Credit Enquiries
    // ----------------------------

    score -= (profile.credit_enquiries ?? 0) * 4;

    // ----------------------------
    // Multiple Credit Cards
    // ----------------------------

    if ((profile.credit_cards ?? 0) >= 2)
        score += 5;

    // ----------------------------
    // Income Stability
    // ----------------------------

    if (monthlyIncome >= 100000)
        score += 5;

    // ----------------------------
    // Active Loans
    // ----------------------------

    if (
        profile.active_loans &&
        profile.active_loans !== "None"
    )
        score -= 5;

    score = Math.max(20, Math.min(score, 100));

    // Estimated CIBIL

    const cibil = Math.round(300 + score * 6);

    // ----------------------------
    // Recommendations
    // ----------------------------

    const recommendations: string[] = [];

    if (utilization > 30)
        recommendations.push(
            "Reduce your credit utilization below 30%."
        );

    if ((profile.missed_payments ?? 0) > 0)
        recommendations.push(
            "Avoid missing EMI payments."
        );

    if ((profile.credit_enquiries ?? 0) > 2)
        recommendations.push(
            "Avoid multiple loan enquiries."
        );

    if ((profile.credit_cards ?? 0) < 2)
        recommendations.push(
            "Maintaining more than one credit card responsibly can improve credit mix."
        );

    if (recommendations.length === 0)
        recommendations.push(
            "Excellent financial profile. Continue maintaining your current habits."
        );

    // ----------------------------
    // Loan Readiness
    // ----------------------------

    const loanReadiness = Math.max(
        0,
        Math.min(
            100,
            score - Math.floor(utilization / 3)
        )
    );

    // ----------------------------
    // AI Message
    // ----------------------------

    const aiMessage = `
Hello ${profile.full_name?.split(" ")[0] ?? "User"}.

After analyzing your financial profile, your Credit Health Score is ${score}/100 and your estimated CIBIL Score is ${cibil}.

Your current credit utilization is ${utilization}%.

${utilization > 30
            ? `Reducing your outstanding balance should be your highest priority because it will have the biggest impact on your score.`
            : `Your credit utilization is within a healthy range.`
        }

${(profile.missed_payments ?? 0) > 0
            ? `You have ${profile.missed_payments} missed payment(s). Making every EMI payment on time is extremely important.`
            : `Your payment history is excellent. Keep paying all EMIs before the due date.`
        }

Based on your monthly income of ₹${monthlyIncome.toLocaleString()}, your estimated loan readiness is ${loanReadiness}%.

Recommended next step:

${recommendations[0]}
`;

    // ----------------------------
    // EMI Timeline
    // ----------------------------

    const emiTimeline =
        profile.active_loans &&
            profile.active_loans !== "None"
            ? [
                {
                    title: profile.active_loans,
                    amount: Math.round(monthlyIncome * 0.25),
                    daysLeft: 12,
                },
            ]
            : [];

    // ----------------------------
    // Metrics
    // ----------------------------

    const metrics = {
        debtRatio:
            monthlyIncome > 0
                ? Math.round(
                    (outstandingBalance /
                        monthlyIncome) *
                    100
                )
                : 0,

        creditAge:
            score >= 85
                ? 8
                : score >= 70
                    ? 6
                    : score >= 55
                        ? 4
                        : 2,

        enquiries:
            profile.credit_enquiries ?? 0,

        paymentHistory:
            (profile.missed_payments ?? 0) === 0
                ? 100
                : Math.max(
                    0,
                    100 -
                    (profile.missed_payments ?? 0) *
                    15
                ),
    };

    // ----------------------------
    // Weekly Goals
    // ----------------------------

    const weeklyGoals: string[] = [];

    if (utilization > 30)
        weeklyGoals.push(
            "Reduce credit utilization below 30%."
        );

    if ((profile.missed_payments ?? 0) > 0)
        weeklyGoals.push(
            "Do not miss any EMI payment this month."
        );

    if ((profile.credit_enquiries ?? 0) > 2)
        weeklyGoals.push(
            "Avoid applying for new loans."
        );

    if ((profile.credit_cards ?? 0) < 2)
        weeklyGoals.push(
            "Improve your credit mix responsibly."
        );

    if (weeklyGoals.length === 0)
        weeklyGoals.push(
            "Maintain your excellent financial habits."
        );

    return {
        name: profile.full_name ?? "User",

        healthScore: score,

        cibilScore: cibil,

        trend:
            score >= 80
                ? 5
                : score >= 60
                    ? 2
                    : -3,

        loanReadiness,

        utilization,

        monthlyIncome,

        activeLoans:
            profile.active_loans ?? "None",

        recommendations,

        aiMessage,

        emiTimeline,

        metrics,

        weeklyGoals,
    };
}