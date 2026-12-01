import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PUT(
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
    const body = await req.json();

    const allowedUpdates: Record<string, any> = {};
    if (body.lender_name !== undefined) allowedUpdates.lender_name = String(body.lender_name).trim();
    if (body.loan_type !== undefined) allowedUpdates.loan_type = body.loan_type;
    if (body.emi !== undefined) allowedUpdates.emi = Number(body.emi);
    if (body.due_date !== undefined) allowedUpdates.due_date = body.due_date;
    if (body.reminder_days_before !== undefined) allowedUpdates.reminder_days_before = Number(body.reminder_days_before);
    if (body.principal !== undefined) allowedUpdates.principal = body.principal ? Number(body.principal) : null;
    if (body.remaining_amount !== undefined) allowedUpdates.remaining_amount = body.remaining_amount ? Number(body.remaining_amount) : null;
    if (body.interest_rate !== undefined) allowedUpdates.interest_rate = body.interest_rate ? Number(body.interest_rate) : null;
    if (body.tenure !== undefined) allowedUpdates.tenure = body.tenure ? Number(body.tenure) : null;
    if (body.auto_debit !== undefined) allowedUpdates.auto_debit = Boolean(body.auto_debit);
    if (body.status !== undefined) allowedUpdates.status = body.status;
    if (body.reminder_status !== undefined) allowedUpdates.reminder_status = body.reminder_status;
    if (body.last_paid_date !== undefined) allowedUpdates.last_paid_date = body.last_paid_date;
    allowedUpdates.updated_at = new Date().toISOString();

    const { data, error } = await (supabase as any)
      .from("loans")
      .update(allowedUpdates)
      .eq("id", id)
      .eq("user_id", user.id) // Scoped to authenticated user
      .select()
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: "Loan record not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, loan: data });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(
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

    const { data, error } = await supabase
      .from("loans")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id) // Scoped to authenticated user
      .select("id")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: "Loan record not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
