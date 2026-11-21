import { generateFinancialReport } from "@/services/report/generateFinancialReport";
import { calculateRecommendedPayment } from "@/services/calculator/calculateRecommendedPayment";
import { CreditProfile } from "@/types/credit";

export interface Recommendation {
  id: string;
  title: string;
  description: string;
  priority: "High" | "Medium" | "Low";
  category:
  | "Utilization"
  | "Payment"
  | "Debt"
  | "Enquiry"
  | "Credit Age"
  | "Credit Mix";
}

export function generateRecommendations(
  profile: CreditProfile
): Recommendation[] {

  const report = generateFinancialReport(profile);

  const payment = calculateRecommendedPayment(profile);

  const recommendations: Recommendation[] = [];

  if (report.utilization.status === "Poor") {
    recommendations.push({
      id: "utilization",

      title: "Reduce Credit Utilization",

      description: `Pay ₹${payment.recommendedPayment.toLocaleString()} to reduce your credit utilization from ${payment.currentUtilization}% to ${payment.expectedUtilization}%.`,

      priority: "High",

      category: "Utilization",
    });
  }

  if (report.paymentHistory.status === "Poor") {
    recommendations.push({
      id: "payment",

      title: "Avoid Missing Payments",

      description:
        "Continue making all EMI and credit card payments before their due dates.",

      priority: "High",

      category: "Payment",
    });
  }

  if (report.hardEnquiries.status === "Poor") {
    recommendations.push({
      id: "enquiry",

      title: "Avoid New Credit Applications",

      description:
        "Avoid applying for additional loans or credit cards for a few months.",

      priority: "Medium",

      category: "Enquiry",
    });
  }

  if (report.creditAge.status === "Poor") {
    recommendations.push({
      id: "age",

      title: "Maintain Older Accounts",

      description:
        "Keeping older credit accounts active can strengthen your credit history.",

      priority: "Low",

      category: "Credit Age",
    });
  }

  recommendations.sort((a, b) => {
    const order = {
      High: 3,
      Medium: 2,
      Low: 1,
    };

    return order[b.priority] - order[a.priority];
  });

  return recommendations;
}