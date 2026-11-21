import { CreditProfile } from "@/types/credit";

export interface PaymentHistoryResult {
    totalMissedPayments: number;
    paymentScore: number;
    status: "Excellent" | "Good" | "Fair" | "Poor";
}

export function calculatePaymentHistory(
    profile: CreditProfile
): PaymentHistoryResult {

    const missed = profile.missedPayments;

    let paymentScore = 100 - missed * 20;

    if (paymentScore < 0) {
        paymentScore = 0;
    }

    let status: PaymentHistoryResult["status"];

    if (paymentScore >= 95) {
        status = "Excellent";
    } else if (paymentScore >= 80) {
        status = "Good";
    } else if (paymentScore >= 60) {
        status = "Fair";
    } else {
        status = "Poor";
    }

    return {
        totalMissedPayments: missed,
        paymentScore,
        status,
    };
}