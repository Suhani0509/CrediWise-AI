import { CreditProfile } from "@/types/credit";

export interface CreditAgeResult {
  oldestAccountAge: number;
  averageAccountAge: number;
  status: "Excellent" | "Good" | "Fair" | "Poor";
}

export function calculateCreditAge(
  profile: CreditProfile
): CreditAgeResult {

  if (profile.creditCards.length === 0) {
    return {
      oldestAccountAge: 0,
      averageAccountAge: 0,
      status: "Poor",
    };
  }

  const today = new Date();

  const ages = profile.creditCards.map(card => {
    const diff =
      today.getTime() - new Date(card.openedOn).getTime();

    return diff / (1000 * 60 * 60 * 24 * 365.25);
  });

  const oldestAccountAge = Math.max(...ages);

  const averageAccountAge =
    ages.reduce((a, b) => a + b, 0) /
    ages.length;

  let status: CreditAgeResult["status"];

  if (averageAccountAge >= 8)
    status = "Excellent";
  else if (averageAccountAge >= 5)
    status = "Good";
  else if (averageAccountAge >= 2)
    status = "Fair";
  else
    status = "Poor";

  return {
    oldestAccountAge: Number(oldestAccountAge.toFixed(1)),
    averageAccountAge: Number(averageAccountAge.toFixed(1)),
    status,
  };
}