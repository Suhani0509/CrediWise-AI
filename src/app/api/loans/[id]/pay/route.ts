import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    let body: { paid_date?: string } = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const now = new Date();
    const paidDate =
      body.paid_date ||
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    const { data, error } = await (supabase as any)
      .from("loans")
      .update({
        status: "paid",
        last_paid_date: paidDate,
        reminder_status: "dismissed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: "Loan record not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `EMI marked as paid on ${paidDate}. No financial transaction occurred.`,
      loan: data,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
