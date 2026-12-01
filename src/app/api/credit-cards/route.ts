import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, error } = await (supabase as any)
      .from("credit_cards")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ credit_cards: data || [] });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      bank_name,
      credit_limit,
      outstanding_balance = 0,
      interest_rate = null,
      opened_date = null,
    } = body;

    if (!bank_name || typeof bank_name !== "string" || !bank_name.trim()) {
      return NextResponse.json(
        { error: "Bank or card name is required." },
        { status: 400 }
      );
    }

    const numLimit = Number(credit_limit);
    if (isNaN(numLimit) || numLimit <= 0) {
      return NextResponse.json(
        { error: "Credit limit must be greater than zero." },
        { status: 400 }
      );
    }

    const numBalance = Number(outstanding_balance ?? 0);
    if (isNaN(numBalance) || numBalance < 0) {
      return NextResponse.json(
        { error: "Outstanding balance cannot be negative." },
        { status: 400 }
      );
    }

    let parsedApr: number | null = null;
    if (interest_rate !== null && interest_rate !== undefined && interest_rate !== "") {
      const apr = Number(interest_rate);
      if (isNaN(apr) || apr < 0 || apr > 100) {
        return NextResponse.json(
          { error: "Interest rate must be between 0 and 100." },
          { status: 400 }
        );
      }
      parsedApr = apr;
    }

    const payload = {
      user_id: user.id,
      bank_name: bank_name.trim(),
      credit_limit: numLimit,
      outstanding_balance: numBalance,
      interest_rate: parsedApr,
      opened_date: opened_date || null,
    };

    const { data, error } = await (supabase as any)
      .from("credit_cards")
      .insert(payload)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, credit_card: data }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
