import { CreditProfile } from "@/types/credit";

import { calculateUtilization } from "@/services/calculator/calculateUtilization";
import { calculateDebtRatio } from "@/services/calculator/calculateDebtRatio";
import { calculatePaymentHistory } from "@/services/calculator/calculatePaymentHistory";
import { calculateCreditAge } from "@/services/calculator/calculateCreditAge";
import { calculateCreditMix } from "@/services/calculator/calculateCreditMix";
import { calculateHardEnquiries } from "@/services/calculator/calculateHardEnquiries";
import { calculateCreditHealth } from "@/services/calculator/calculateCreditHealth";

export function generateFinancialReport(profile: CreditProfile) {

    const utilization = calculateUtilization(profile);
    const debtRatio = calculateDebtRatio(profile);
    const paymentHistory = calculatePaymentHistory(profile);
    const creditAge = calculateCreditAge(profile);
    const creditMix = calculateCreditMix(profile);
    const hardEnquiries = calculateHardEnquiries(profile);
    const creditHealth = calculateCreditHealth(profile);

    return {
        generatedAt: new Date(),

        creditHealth,

        utilization,

        debtRatio,

        paymentHistory,

        creditAge,

        creditMix,

        hardEnquiries,
    };
}