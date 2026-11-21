export interface CreditInput {
    monthlyIncome: number;
    creditLimit: number;
    outstandingBalance: number;
    creditCards: number;
    activeLoans: string;
    missedPayments: number;
    creditEnquiries: number;
}

export interface CreditResult {
    score: number;
    utilization: number;
    loanReadiness: number;
    health: "Excellent" | "Good" | "Average" | "Poor";
    recommendations: string[];
}

export function calculateCreditScore(
    data: CreditInput
): CreditResult {

    let score = 300;

    // Income
    if (data.monthlyIncome >= 100000)
        score += 120;
    else if (data.monthlyIncome >= 75000)
        score += 100;
    else if (data.monthlyIncome >= 50000)
        score += 80;
    else if (data.monthlyIncome >= 25000)
        score += 50;

    // Utilization
    const utilization =
        data.creditLimit === 0
            ? 0
            : (data.outstandingBalance /
                data.creditLimit) *
            100;

    if (utilization <= 10)
        score += 140;
    else if (utilization <= 30)
        score += 120;
    else if (utilization <= 50)
        score += 70;
    else
        score -= 40;

    // Missed payments
    score -= data.missedPayments * 35;

    // Credit enquiries
    score -= data.creditEnquiries * 10;

    // Multiple cards
    if (
        data.creditCards >= 1 &&
        data.creditCards <= 3
    )
        score += 30;

    // Existing loan
    if (
        data.activeLoans === "home" ||
        data.activeLoans === "car"
    )
        score += 20;

    score = Math.max(
        300,
        Math.min(score, 900)
    );

    const loanReadiness = Math.round(
        ((score - 300) / 600) * 100
    );

    let health:
        | "Excellent"
        | "Good"
        | "Average"
        | "Poor";

    if (score >= 800)
        health = "Excellent";
    else if (score >= 720)
        health = "Good";
    else if (score >= 650)
        health = "Average";
    else
        health = "Poor";

    const recommendations: string[] = [];

    if (utilization > 30)
        recommendations.push(
            "Reduce your credit card utilization below 30%."
        );

    if (data.missedPayments > 0)
        recommendations.push(
            "Avoid missed EMIs to improve your score."
        );

    if (data.creditEnquiries > 2)
        recommendations.push(
            "Avoid multiple loan or credit card applications."
        );

    if (recommendations.length === 0)
        recommendations.push(
            "Excellent! Continue maintaining healthy financial habits."
        );

    return {
        score,
        utilization,
        loanReadiness,
        health,
        recommendations,
    };
}