import { NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
    apiKey: process.env.OPENROUTER_API_KEY!,
    baseURL: "https://openrouter.ai/api/v1",
});

export async function POST(req: Request) {
    try {
        const dashboard = await req.json();

        const prompt = `
You are an expert financial advisor.

Analyze this user's financial profile.

Name: ${dashboard.name}
Health Score: ${dashboard.healthScore}
Estimated CIBIL: ${dashboard.cibilScore}
Loan Readiness: ${dashboard.loanReadiness}%
Credit Utilization: ${dashboard.utilization}%
Monthly Income: ₹${dashboard.monthlyIncome}
Debt Ratio: ${dashboard.metrics.debtRatio}%
Credit Enquiries: ${dashboard.metrics.enquiries}
Payment History: ${dashboard.metrics.paymentHistory}%
Active Loans: ${dashboard.activeLoans}

Recommendations:
${dashboard.recommendations.join("\n")}

Return ONLY valid JSON in this format:

{
  "summary":"",
  "strengths":"",
  "risks":"",
  "actionPlan":"",
  "futurePrediction":""
}
`;

        const completion = await client.chat.completions.create({
            model: "deepseek/deepseek-chat-v3",
            messages: [
                {
                    role: "system",
                    content:
                        "You are an expert financial advisor. Return only valid JSON.",
                },
                {
                    role: "user",
                    content: prompt,
                },
            ],
            temperature: 0.4,
            response_format: {
                type: "json_object",
            },
        });

        const text = completion.choices[0].message.content ?? "{}";

        return NextResponse.json(JSON.parse(text));
    } catch (err) {
        console.error(err);

        return NextResponse.json({
            summary: "Unable to generate AI insights.",
            strengths: "",
            risks: "",
            actionPlan: "",
            futurePrediction: "",
        });
    }
}