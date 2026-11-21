import { CreditProfile } from "@/types/credit";
import { generateFinancialReport } from "@/services/report/generateFinancialReport";
import { generateRecommendations } from "@/services/rules/recommendationEngine";

export function buildCoachPrompt(profile: CreditProfile) {

    const report = generateFinancialReport(profile);

    const recommendations =
        generateRecommendations(profile);

    return `
You are an AI Credit Coach.

Your goal is to help users improve their credit health.

Current Credit Health

${JSON.stringify(report, null, 2)}

Recommendations

${JSON.stringify(recommendations, null, 2)}

Generate

1. A friendly summary

2. Top priorities

3. Weekly action plan

4. Motivation

5. Precautions

Never invent financial calculations.

Always rely on the provided report.
`;
}