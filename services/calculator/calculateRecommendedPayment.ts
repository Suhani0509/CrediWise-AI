import { CreditProfile } from "@/types/credit";

export interface PaymentRecommendation {

    currentOutstanding: number;

    currentUtilization: number;

    targetOutstanding: number;

    recommendedPayment: number;

    expectedUtilization: number;

}

export function calculateRecommendedPayment(
    profile: CreditProfile,
    targetUtilization = 30
): PaymentRecommendation {

    const totalLimit = profile.creditCards.reduce(
        (sum, card) => sum + card.creditLimit,
        0
    );

    const outstanding = profile.creditCards.reduce(
        (sum, card) => sum + card.outstandingBalance,
        0
    );

    const currentUtilization =
        totalLimit === 0
            ? 0
            : (outstanding / totalLimit) * 100;

    const targetOutstanding =
        (targetUtilization / 100) * totalLimit;

    const recommendedPayment =
        Math.max(0, outstanding - targetOutstanding);

    const expectedUtilization =
        totalLimit === 0
            ? 0
            : ((outstanding - recommendedPayment) /
                totalLimit) *
            100;

    return {

        currentOutstanding: outstanding,

        currentUtilization: Number(
            currentUtilization.toFixed(2)
        ),

        targetOutstanding: Number(
            targetOutstanding.toFixed(2)
        ),

        recommendedPayment: Number(
            recommendedPayment.toFixed(2)
        ),

        expectedUtilization: Number(
            expectedUtilization.toFixed(2)
        ),
    };
}