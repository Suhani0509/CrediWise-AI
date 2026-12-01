import { getProfile } from "@/services/profile/profile";
import { supabase } from "@/lib/supabase/client";
import { calculateDaysRemaining, deriveLoanStatus } from "@/services/loans/loanService";

export interface EMIItem {
    id?: string;
    title: string;
    amount: number | null;
    dueDate: string | null;
    daysLeft: number | null;
    autoDebit: boolean | null;
    status?: string | null;
    reminderDaysBefore?: number;
    reminderStatus?: string;
    isReminderTriggered?: boolean;
}

export interface CreditCardSummary {
    id: string;
    bankName: string;
    creditLimit: number;
    outstandingBalance: number;
    interestRate: number | null;
}

export interface DashboardData {
    name: string;

    healthScore: number;

    cibilScore: number;

    trend: number;

    loanReadiness: number;

    utilization: number;

    monthlyIncome: number;

    activeLoans: string;

    creditCards?: CreditCardSummary[];

    recommendations: string[];

    aiMessage: string;

    emiTimeline: EMIItem[];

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

    // Query actual saved credit cards from public.credit_cards
    let creditCardRows: any[] = [];
    try {
        const { data: cardsData, error: cardsError } = await supabase
            .from("credit_cards")
            .select("*")
            .eq("user_id", profile.id)
            .order("created_at", { ascending: true });
        if (cardsError) {
            console.warn("Could not query credit_cards table:", cardsError.message);
        } else {
            creditCardRows = cardsData || [];
        }
    } catch (err) {
        console.warn("Could not query credit_cards table:", err);
    }

    const creditCardsSummary: CreditCardSummary[] = creditCardRows.map((c) => ({
        id: String(c.id),
        bankName: c.bank_name || "Credit Card",
        creditLimit: Number(c.credit_limit || 0),
        outstandingBalance: Number(c.outstanding_balance || 0),
        interestRate:
            c.interest_rate !== null && c.interest_rate !== undefined
                ? Number(c.interest_rate)
                : null,
    }));

    // Fetch real registered loans from public.loans before computing utilization/DTI
    let registeredLoans: any[] = [];
    try {
        const { data: loansData, error: loansError } = await supabase
            .from("loans")
            .select("*")
            .eq("user_id", profile.id)
            .order("due_date", { ascending: true });
        if (loansError) {
            console.warn("Could not query loans table:", loansError.message);
        } else {
            registeredLoans = loansData || [];
        }
    } catch (err) {
        console.warn("Could not query loans table:", err);
    }

    const creditLimit =
        creditCardsSummary.length > 0
            ? creditCardsSummary.reduce((sum, c) => sum + c.creditLimit, 0)
            : Number(profile.credit_limit ?? 0);

    const outstandingBalance =
        creditCardsSummary.length > 0
            ? creditCardsSummary.reduce((sum, c) => sum + c.outstandingBalance, 0)
            : Number(profile.outstanding_balance ?? 0);

    const effectiveCardCount =
        creditCardsSummary.length > 0
            ? creditCardsSummary.length
            : Number(profile.credit_cards ?? 0);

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

    if (effectiveCardCount >= 2)
        score += 5;

    // ----------------------------
    // Income Stability
    // ----------------------------

    if (monthlyIncome >= 100000)
        score += 5;

    // ----------------------------
    // Active Loans
    // ----------------------------

    const hasLoansFromTable = registeredLoans.length > 0;
    const hasLoansFromProfile =
        Boolean(profile.active_loans) &&
        profile.active_loans !== "None" &&
        String(profile.active_loans).toLowerCase() !== "none";

    if (hasLoansFromTable || hasLoansFromProfile)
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

    if (effectiveCardCount < 2)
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

    const hasActiveLoans = hasLoansFromTable || hasLoansFromProfile;

    let emiTimeline: EMIItem[] = [];

    if (registeredLoans.length > 0) {
        emiTimeline = registeredLoans.map((loan) => {
            const daysRemaining = loan.due_date ? calculateDaysRemaining(loan.due_date) : null;
            const derivedStatus = loan.due_date
                ? deriveLoanStatus(loan.due_date, loan.status || "upcoming", loan.last_paid_date)
                : (loan.status || "upcoming");
            return {
                id: String(loan.id),
                title: `${loan.lender_name || "Loan"} (${loan.loan_type || "EMI"})`,
                amount: Number(loan.emi || 0),
                dueDate: loan.due_date || null,
                daysLeft: daysRemaining,
                autoDebit: Boolean(loan.auto_debit),
                status: derivedStatus,
                reminderDaysBefore: Number(loan.reminder_days_before || 3),
                reminderStatus: loan.reminder_status || "scheduled",
            };
        });
    } else if (hasActiveLoans) {
        // Fallback for profiles that noted active loans during onboarding but haven't entered detailed schedule yet
        emiTimeline = [
            {
                title: profile.active_loans,
                amount: null,
                dueDate: null,
                daysLeft: null,
                autoDebit: null,
                status: "unconfigured",
            },
        ];
    }

    // ----------------------------
    // Metrics
    // ----------------------------

    const totalMonthlyEmi = registeredLoans.reduce(
        (sum, l) => sum + Number(l.emi || 0),
        0
    );
    const estimatedMonthlyCardMinDue =
        outstandingBalance > 0 ? Math.round(outstandingBalance * 0.05) : 0;
    const totalMonthlyObligations = totalMonthlyEmi + estimatedMonthlyCardMinDue;

    const metrics = {
        debtRatio:
            monthlyIncome > 0
                ? Math.round(
                    ((totalMonthlyEmi > 0 ? totalMonthlyObligations : outstandingBalance) /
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

    if (effectiveCardCount < 2)
        weeklyGoals.push(
            "Improve your credit mix responsibly."
        );

    if (weeklyGoals.length === 0)
        weeklyGoals.push(
            "Maintain your excellent financial habits."
        );

    const resolvedActiveLoans =
        registeredLoans.length > 0
            ? registeredLoans
                .map((l) => `${l.lender_name || "Loan"} (${l.loan_type || "EMI"})`)
                .join(", ")
            : (profile.active_loans ?? "None");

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

        activeLoans: resolvedActiveLoans,

        creditCards: creditCardsSummary,

        recommendations,

        aiMessage,

        emiTimeline,

        metrics,

        weeklyGoals,
    };
}