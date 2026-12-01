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

    const allowedUpdates: Record<string, unknown> = {};
    if (body.bank_name !== undefined) {
      const trimmed = String(body.bank_name).trim();
      if (!trimmed) {
        return NextResponse.json({ error: "Bank name cannot be empty." }, { status: 400 });
      }
      allowedUpdates.bank_name = trimmed;
    }
    if (body.credit_limit !== undefined) {
      const numLimit = Number(body.credit_limit);
      if (isNaN(numLimit) || numLimit <= 0) {
        return NextResponse.json({ error: "Credit limit must be greater than zero." }, { status: 400 });
      }
      allowedUpdates.credit_limit = numLimit;
    }
    if (body.outstanding_balance !== undefined) {
      const numBal = Number(body.outstanding_balance);
      if (isNaN(numBal) || numBal < 0) {
        return NextResponse.json({ error: "Outstanding balance cannot be negative." }, { status: 400 });
      }
      allowedUpdates.outstanding_balance = numBal;
    }
    if (body.interest_rate !== undefined) {
      allowedUpdates.interest_rate =
        body.interest_rate !== null && body.interest_rate !== "" ? Number(body.interest_rate) : null;
    }
    if (body.opened_date !== undefined) {
      allowedUpdates.opened_date = body.opened_date || null;
    }

    const { data, error } = await (supabase as any)
      .from("credit_cards")
      .update(allowedUpdates)
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: "Credit card not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, credit_card: data });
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

    const { data, error } = await (supabase as any)
      .from("credit_cards")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: "Credit card not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
