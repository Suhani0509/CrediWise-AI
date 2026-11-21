import { CreditProfile } from "@/types/credit";

export interface CreditMixResult {
    securedLoans: number;
    unsecuredLoans: number;
    score: number;
}

export function calculateCreditMix(
    profile: CreditProfile
): CreditMixResult {

    const securedLoans = profile.loans.filter(
        (loan) => loan.type === "Home" || loan.type === "Car"
    ).length;

    const unsecuredLoans =
        profile.creditCards.length +
        profile.loans.filter(
            (loan) => loan.type === "Personal" || loan.type === "Education" || loan.type === "Business"
        ).length;

    let score = 50;

    if (
        securedLoans > 0 &&
        unsecuredLoans > 0
    ) {
        score = 100;
    }

    return {
        securedLoans,
        unsecuredLoans,
        score,
    };
}