import { supabase } from "@/lib/supabase/client";
import { isValidHumanName, resolveDisplayName } from "@/lib/user/userName";

export async function createProfile(data: {
    id: string;
    full_name: string;
    email: string;
}) {
    try {
        return await supabase
            .from("profiles")
            .upsert({
                id: data.id,
                full_name: data.full_name,
                email: data.email,
                onboarding_completed: false,
            })
            .select()
            .single();
    } catch (err) {
        console.error("createProfile error:", err);
        return { data: null, error: err };
    }
}

export async function getProfile() {
    try {
        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) return null;

        const { data } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .maybeSingle();

        // Check if database profile exists
        if (data) {
            // If the database full_name is corrupted with an email prefix/student ID,
            // check if auth user metadata contains a valid human name
            if (!isValidHumanName(data.full_name)) {
                const metadataName = resolveDisplayName(
                    null,
                    (user.user_metadata?.full_name as string) || (user.user_metadata?.name as string)
                );
                if (metadataName) {
                    data.full_name = metadataName;
                }
            }
            return data;
        }

        // Auto-provision a starter profile if row is not found
        const validMetadataName = resolveDisplayName(
            null,
            (user.user_metadata?.full_name as string) || (user.user_metadata?.name as string)
        );
        const fallbackName = validMetadataName || null;

        try {
            const { data: created } = await supabase
                .from("profiles")
                .insert({
                    id: user.id,
                    full_name: fallbackName,
                    email: user.email || "",
                    monthly_income: 75000,
                    employment_type: "Salaried",
                    credit_cards: 2,
                    credit_limit: 150000,
                    outstanding_balance: 28000,
                    active_loans: "None",
                    missed_payments: 0,
                    credit_enquiries: 1,
                    onboarding_completed: false,
                })
                .select()
                .maybeSingle();

            if (created) return created;
        } catch {
            // ignore network/RLS issues and proceed to fallback
        }

        // Return client-side safe profile so dashboard never breaks
        return {
            id: user.id,
            full_name: fallbackName,
            email: user.email || "",
            monthly_income: 75000,
            employment_type: "Salaried",
            credit_cards: 2,
            credit_limit: 150000,
            outstanding_balance: 28000,
            active_loans: "None",
            missed_payments: 0,
            credit_enquiries: 1,
            onboarding_completed: false,
        };
    } catch (err) {
        console.error("getProfile error:", err);
        return null;
    }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function updateProfile(values: any) {
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) return { data: null, error: { message: "User not authenticated" } };

    return await supabase
        .from("profiles")
        .update({
            ...values,
            updated_at: new Date().toISOString(),
        })
        .eq("id", user.id)
        .select()
        .single();
}