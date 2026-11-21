import { CreditProfile } from "@/types/credit";

export interface UtilizationResult {
  totalCreditLimit: number;
  totalOutstanding: number;
  utilizationPercentage: number;
  status: "Excellent" | "Good" | "Fair" | "Poor";
}

export function calculateUtilization(
  profile: CreditProfile
): UtilizationResult {

  const totalCreditLimit = profile.creditCards.reduce(
    (sum, card) => sum + card.creditLimit,
    0
  );

  const totalOutstanding = profile.creditCards.reduce(
    (sum, card) => sum + card.outstandingBalance,
    0
  );

  const utilization =
    totalCreditLimit === 0
      ? 0
      : (totalOutstanding / totalCreditLimit) * 100;

  let status: UtilizationResult["status"];

  if (utilization <= 30) {
    status = "Excellent";
  } else if (utilization <= 50) {
    status = "Good";
  } else if (utilization <= 75) {
    status = "Fair";
  } else {
    status = "Poor";
  }

  return {
    totalCreditLimit,
    totalOutstanding,
    utilizationPercentage: Number(utilization.toFixed(2)),
    status,
  };
}