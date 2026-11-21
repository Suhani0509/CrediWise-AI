import { CreditProfile } from "@/types/credit";

import { calculateUtilization } from "./calculateUtilization";
import { calculateDebtRatio } from "./calculateDebtRatio";
import { calculatePaymentHistory } from "./calculatePaymentHistory";
import { calculateCreditAge } from "./calculateCreditAge";
import { calculateCreditMix } from "./calculateCreditMix";
import { calculateHardEnquiries } from "./calculateHardEnquiries";

export interface CreditHealthResult {
  score: number;
  grade: "Excellent" | "Good" | "Fair" | "Poor";
  risk: "Low" | "Medium" | "High";

  utilizationScore: number;
  paymentScore: number;
  debtScore: number;
  ageScore: number;
  mixScore: number;
  enquiryScore: number;
}

export function calculateCreditHealth(
  profile: CreditProfile
): CreditHealthResult {

  const utilization = calculateUtilization(profile);
  const debt = calculateDebtRatio(profile);
  const payment = calculatePaymentHistory(profile);
  const age = calculateCreditAge(profile);
  const mix = calculateCreditMix(profile);
  const enquiry = calculateHardEnquiries(profile);

  let score = 100;

  score -= utilization.utilizationPercentage * 0.30;
  score -= debt.debtRatio * 0.15;
  score -= (100 - payment.paymentScore) * 0.35;
  score -= (10 - Math.min(age.averageAccountAge, 10)) * 2;
  score += mix.score * 0.05;
  score -= enquiry.enquiries * 2;

  score = Math.max(0, Math.min(100, score));

  let grade: CreditHealthResult["grade"];

  if (score >= 85) grade = "Excellent";
  else if (score >= 70) grade = "Good";
  else if (score >= 50) grade = "Fair";
  else grade = "Poor";

  let risk: CreditHealthResult["risk"];

  if (score >= 80) risk = "Low";
  else if (score >= 60) risk = "Medium";
  else risk = "High";

  return {
    score: Number(score.toFixed(1)),
    grade,
    risk,

    utilizationScore: utilization.utilizationPercentage,
    paymentScore: payment.paymentScore,
    debtScore: debt.debtRatio,
    ageScore: age.averageAccountAge,
    mixScore: mix.score,
    enquiryScore: enquiry.enquiries,
  };
}