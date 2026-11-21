import { supabase } from "@/lib/supabase/client";

export async function saveAnalysis(data: {
    credit_score: number;
    utilization: number;
    loan_readiness: number;
    health: string;
    recommendations: string[];
}) {
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const { error } = await supabase
        .from("financial_analysis")
        .upsert({
            user_id: user.id,
            credit_score: data.credit_score,
            utilization: data.utilization,
            loan_readiness: data.loan_readiness,
            health: data.health,
            recommendations: data.recommendations,
        });

    return { error };
}

export async function getAnalysis() {
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) return null;

    const { data } = await supabase
        .from("financial_analysis")
        .select("*")
        .eq("user_id", user.id)
        .single();

    return data;
}