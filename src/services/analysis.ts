import { supabase } from "@/lib/supabase/client";

export interface SaveAnalysisInput {
    credit_score: number;
    credit_health?: number;
    utilization: number;
    loan_readiness: number;
    health: string;
    recommendations: string[];
}

export async function saveAnalysis(data: SaveAnalysisInput): Promise<{ error: { message: string } | null }> {
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        return { error: { message: "User not authenticated" } };
    }

    const derivedHealthScore =
        data.credit_health !== undefined
            ? Number(data.credit_health)
            : Math.max(0, Math.min(100, Math.round(((data.credit_score - 300) / 600) * 100)));

    const payload = {
        user_id: user.id,
        credit_health: derivedHealthScore,
        predicted_score: Number(data.credit_score),
        loan_readiness: Number(data.loan_readiness),
        analysis: {
            health: data.health,
            utilization: Number(data.utilization),
            recommendations: data.recommendations,
            updated_at: new Date().toISOString(),
        },
    };

    const { data: existing, error: fetchError } = await supabase
        .from("financial_analysis")
        .select("id")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (fetchError) {
        console.error("saveAnalysis lookup error:", fetchError);
        return { error: { message: fetchError.message } };
    }

    if (existing?.id) {
        const { error } = await supabase
            .from("financial_analysis")
            .update(payload)
            .eq("id", existing.id)
            .eq("user_id", user.id);

        if (error) {
            console.error("saveAnalysis update error:", error);
            return { error: { message: error.message } };
        }
        return { error: null };
    }

    const { error } = await supabase
        .from("financial_analysis")
        .insert(payload);

    if (error) {
        console.error("saveAnalysis insert error:", error);
        return { error: { message: error.message } };
    }

    return { error: null };
}

export async function getAnalysis() {
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) return null;

    const { data, error } = await supabase
        .from("financial_analysis")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (error) {
        console.error("getAnalysis error:", error);
        return null;
    }

    return data;
}
