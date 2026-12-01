import { supabase } from "@/lib/supabase/client";

export interface CreditCardRecord {
  id: string;
  user_id: string;
  bank_name: string;
  credit_limit: number;
  outstanding_balance: number;
  interest_rate: number | null;
  opened_date: string | null;
  created_at?: string;
}

export interface UpsertCreditCardInput {
  id?: string;
  bank_name: string;
  credit_limit: number;
  outstanding_balance: number;
  interest_rate?: number | null;
  opened_date?: string | null;
}

export async function getUserCreditCards(): Promise<{
  cards: CreditCardRecord[];
  error: string | null;
}> {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { cards: [], error: "Authentication required" };
    }

    const { data, error } = await supabase
      .from("credit_cards")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("getUserCreditCards error:", error);
      return { cards: [], error: error.message };
    }

    return {
      cards: (data || []).map((row: any) => ({
        id: String(row.id),
        user_id: String(row.user_id),
        bank_name: row.bank_name || "Credit Card",
        credit_limit: Number(row.credit_limit || 0),
        outstanding_balance: Number(row.outstanding_balance || 0),
        interest_rate:
          row.interest_rate !== null && row.interest_rate !== undefined
            ? Number(row.interest_rate)
            : null,
        opened_date: row.opened_date || null,
        created_at: row.created_at,
      })),
      error: null,
    };
  } catch (err) {
    return {
      cards: [],
      error: err instanceof Error ? err.message : "Failed to load credit cards",
    };
  }
}

/**
 * Synchronizes the user's credit_cards table rows cleanly during onboarding.
 * Updates existing rows by id, inserts new rows, and removes deleted ones.
 */
export async function syncUserCreditCards(
  inputs: UpsertCreditCardInput[]
): Promise<{ cards: CreditCardRecord[]; error: string | null }> {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { cards: [], error: "Authentication required" };
    }

    for (const card of inputs) {
      if (!card.bank_name.trim()) {
        return { cards: [], error: "Each credit card requires a bank or card name." };
      }
      if (isNaN(card.credit_limit) || card.credit_limit <= 0) {
        return { cards: [], error: `Credit limit for ${card.bank_name} must be greater than zero.` };
      }
      if (isNaN(card.outstanding_balance) || card.outstanding_balance < 0) {
        return { cards: [], error: `Balance for ${card.bank_name} cannot be negative.` };
      }
    }

    const { data: existingRows, error: fetchError } = await supabase
      .from("credit_cards")
      .select("id")
      .eq("user_id", user.id);

    if (fetchError) {
      return { cards: [], error: fetchError.message };
    }

    const existingIds = new Set((existingRows || []).map((r: any) => String(r.id)));
    const incomingIds = new Set(inputs.filter((c) => c.id).map((c) => String(c.id)));

    // Delete cards removed by the user
    const toDelete = Array.from(existingIds).filter((id) => !incomingIds.has(id));
    if (toDelete.length > 0) {
      const { error: delError } = await supabase
        .from("credit_cards")
        .delete()
        .in("id", toDelete)
        .eq("user_id", user.id);

      if (delError) {
        return { cards: [], error: delError.message };
      }
    }

    // Update existing cards and insert new ones
    for (const card of inputs) {
      const payload = {
        user_id: user.id,
        bank_name: card.bank_name.trim(),
        credit_limit: Number(card.credit_limit),
        outstanding_balance: Number(card.outstanding_balance),
        interest_rate:
          card.interest_rate !== undefined && card.interest_rate !== null
            ? Number(card.interest_rate)
            : null,
        opened_date: card.opened_date || null,
      };

      if (card.id && existingIds.has(card.id)) {
        const { error: updError } = await supabase
          .from("credit_cards")
          .update(payload)
          .eq("id", card.id)
          .eq("user_id", user.id);
        if (updError) {
          return { cards: [], error: updError.message };
        }
      } else {
        const { error: insError } = await supabase
          .from("credit_cards")
          .insert(payload);
        if (insError) {
          return { cards: [], error: insError.message };
        }
      }
    }

    return await getUserCreditCards();
  } catch (err) {
    return {
      cards: [],
      error: err instanceof Error ? err.message : "Failed to save credit cards",
    };
  }
}
