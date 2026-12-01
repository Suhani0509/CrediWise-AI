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
      .from("loans")
      .select("*")
      .eq("user_id", user.id)
      .order("due_date", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ loans: data || [] });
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
      lender_name,
      loan_type,
      emi,
      due_date,
      reminder_days_before = 3,
      principal,
      remaining_amount,
      interest_rate,
      tenure,
      auto_debit = false,
    } = body;

    // Strict Server-Side Validation
    if (!lender_name || typeof lender_name !== "string" || !lender_name.trim()) {
      return NextResponse.json({ error: "Lender or loan name is required." }, { status: 400 });
    }

    const numEmi = Number(emi);
    if (isNaN(numEmi) || numEmi <= 0) {
      return NextResponse.json({ error: "Monthly EMI amount must be greater than zero." }, { status: 400 });
    }

    if (!due_date || typeof due_date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(due_date)) {
      return NextResponse.json({ error: "Valid next EMI due date (YYYY-MM-DD) is required." }, { status: 400 });
    }

    const reminderDays = Math.max(1, Math.min(30, Number(reminder_days_before) || 3));

    const payload = {
      user_id: user.id, // Enforce authenticated user's ID
      lender_name: lender_name.trim(),
      loan_type: loan_type || "Personal",
      emi: numEmi,
      due_date,
      reminder_days_before: reminderDays,
      principal: principal ? Number(principal) : null,
      remaining_amount: remaining_amount ? Number(remaining_amount) : (principal ? Number(principal) : null),
      interest_rate: interest_rate ? Number(interest_rate) : null,
      tenure: tenure ? Number(tenure) : null,
      auto_debit: Boolean(auto_debit),
      status: "upcoming",
      reminder_status: "scheduled",
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await (supabase as any)
      .from("loans")
      .insert(payload)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, loan: data }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
