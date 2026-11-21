import { CreditProfile } from "@/types/credit";

export interface DebtRatioResult {
  monthlyIncome: number;
  totalMonthlyEMI: number;
  debtRatio: number;
  status: "Excellent" | "Good" | "Fair" | "Poor";
}

export function calculateDebtRatio(
  profile: CreditProfile
): DebtRatioResult {

  const totalMonthlyEMI = profile.loans.reduce(
    (sum, loan) => sum + loan.emi,
    0
  );

  const debtRatio =
    profile.monthlyIncome === 0
      ? 0
      : (totalMonthlyEMI / profile.monthlyIncome) * 100;

  let status: DebtRatioResult["status"];

  if (debtRatio <= 20) {
    status = "Excellent";
  } else if (debtRatio <= 35) {
    status = "Good";
  } else if (debtRatio <= 50) {
    status = "Fair";
  } else {
    status = "Poor";
  }

  return {
    monthlyIncome: profile.monthlyIncome,
    totalMonthlyEMI,
    debtRatio: Number(debtRatio.toFixed(2)),
    status,
  };
}