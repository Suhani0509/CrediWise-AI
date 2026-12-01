import { supabase } from "@/lib/supabase/client";

export type LoanType =
  | "Home"
  | "Personal"
  | "Education"
  | "Vehicle"
  | "Credit Card"
  | "Other";

export type LoanStatus =
  | "upcoming"
  | "due_soon"
  | "paid"
  | "overdue"
  | "missed";

export type ReminderStatus =
  | "scheduled"
  | "reminded"
  | "dismissed"
  | "off";

export interface UserLoan {
  id: string;
  user_id: string;
  lender_name: string;
  loan_type: LoanType;
  emi: number;
  due_date: string; // ISO date string YYYY-MM-DD
  reminder_days_before: number; // 1, 3, 5, 7 or custom
  principal: number | null;
  remaining_amount: number | null;
  interest_rate: number | null;
  tenure: number | null;
  auto_debit: boolean;
  status: LoanStatus;
  last_paid_date: string | null;
  reminder_status: ReminderStatus;
  created_at?: string;
  updated_at?: string;
}

export interface CreateLoanInput {
  lender_name: string;
  loan_type: LoanType;
  emi: number;
  due_date: string;
  reminder_days_before: number;
  principal?: number | null;
  remaining_amount?: number | null;
  interest_rate?: number | null;
  tenure?: number | null;
  auto_debit?: boolean;
}

export interface UpdateLoanInput extends Partial<CreateLoanInput> {
  status?: LoanStatus;
  last_paid_date?: string | null;
  reminder_status?: ReminderStatus;
}

// ─── DATE CALCULATION HELPERS (Reliable, Timezone-Safe) ──────────────────────

export function parseISODate(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

export function formatISODate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Calculates reminder date: due_date - reminder_days_before
 */
export function calculateReminderDate(dueDateStr: string, reminderDays: number): string {
  if (!dueDateStr) return "";
  const due = parseISODate(dueDateStr);
  const reminder = new Date(due.getTime() - reminderDays * 24 * 60 * 60 * 1000);
  return formatISODate(reminder);
}

/**
 * Calculates calendar days remaining until due date.
 */
export function calculateDaysRemaining(dueDateStr: string): number {
  if (!dueDateStr) return 0;
  const now = new Date();
  const todayUTC = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
  const due = parseISODate(dueDateStr);
  const diffTime = due.getTime() - todayUTC;
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Derives the active payment status:
 * - Paid: marked paid by user
 * - Overdue: past due date without payment recorded
 * - Due Soon: within 5 days of due date
 * - Upcoming: more than 5 days away
 */
export function deriveLoanStatus(
  dueDateStr: string,
  currentStatus: LoanStatus,
  lastPaidDate: string | null
): LoanStatus {
  if (currentStatus === "paid") {
    return "paid";
  }

  const daysRemaining = calculateDaysRemaining(dueDateStr);

  if (daysRemaining < -15) {
    return "missed";
  }
  if (daysRemaining < 0) {
    return "overdue";
  }
  if (daysRemaining <= 5) {
    return "due_soon";
  }
  return "upcoming";
}

/**
 * Checks if an in-app reminder alert is currently triggered:
 * Triggered when current date >= reminder_date and status is not paid or dismissed.
 */
export function isReminderTriggered(loan: UserLoan): boolean {
  if (loan.status === "paid" || loan.reminder_status === "off" || loan.reminder_status === "dismissed") {
    return false;
  }
  if (!loan.due_date) return false;

  const reminderDate = calculateReminderDate(loan.due_date, loan.reminder_days_before || 3);
  const now = new Date();
  const todayStr = formatISODate(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0)));

  return todayStr >= reminderDate;
}

// ─── SUPABASE CLIENT DATA OPERATIONS (Authenticated & RLS-Scoped) ────────────

export async function getUserLoans(): Promise<UserLoan[]> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return [];

    const { data, error } = await supabase
      .from("loans")
      .select("*")
      .eq("user_id", user.id)
      .order("due_date", { ascending: true });

    if (error) {
      console.error("Error fetching user loans:", error);
      return [];
    }

    return (data || []).map((row: any) => {
      const derived = deriveLoanStatus(row.due_date, row.status || "upcoming", row.last_paid_date);
      return {
        id: String(row.id),
        user_id: String(row.user_id),
        lender_name: row.lender_name || "Loan",
        loan_type: (row.loan_type as LoanType) || "Personal",
        emi: Number(row.emi || 0),
        due_date: row.due_date || "",
        reminder_days_before: Number(row.reminder_days_before || 3),
        principal: row.principal ? Number(row.principal) : null,
        remaining_amount: row.remaining_amount ? Number(row.remaining_amount) : null,
        interest_rate: row.interest_rate ? Number(row.interest_rate) : null,
        tenure: row.tenure ? Number(row.tenure) : null,
        auto_debit: Boolean(row.auto_debit),
        status: derived,
        last_paid_date: row.last_paid_date || null,
        reminder_status: (row.reminder_status as ReminderStatus) || "scheduled",
        created_at: row.created_at,
        updated_at: row.updated_at,
      };
    });
  } catch (err) {
    console.error("getUserLoans exception:", err);
    return [];
  }
}

export async function addLoan(input: CreateLoanInput): Promise<{ loan: UserLoan | null; error: string | null }> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { loan: null, error: "Authentication required" };
    }

    if (!input.lender_name.trim()) {
      return { loan: null, error: "Lender or loan name is required" };
    }

    if (input.emi <= 0) {
      return { loan: null, error: "Monthly EMI amount must be greater than zero" };
    }

    if (!input.due_date) {
      return { loan: null, error: "Next EMI due date is required" };
    }

    const payload = {
      user_id: user.id,
      lender_name: input.lender_name.trim(),
      loan_type: input.loan_type,
      emi: Number(input.emi),
      due_date: input.due_date,
      reminder_days_before: Number(input.reminder_days_before || 3),
      principal: input.principal ? Number(input.principal) : null,
      remaining_amount: input.remaining_amount ? Number(input.remaining_amount) : (input.principal ? Number(input.principal) : null),
      interest_rate: input.interest_rate ? Number(input.interest_rate) : null,
      tenure: input.tenure ? Number(input.tenure) : null,
      auto_debit: Boolean(input.auto_debit),
      status: "upcoming",
      reminder_status: "scheduled",
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("loans")
      .insert(payload)
      .select()
      .single();

    if (error) {
      console.error("Error creating loan:", error);
      return { loan: null, error: error.message };
    }

    return {
      loan: {
        id: String(data.id),
        user_id: String(data.user_id),
        lender_name: data.lender_name,
        loan_type: data.loan_type,
        emi: Number(data.emi),
        due_date: data.due_date,
        reminder_days_before: Number(data.reminder_days_before),
        principal: data.principal ? Number(data.principal) : null,
        remaining_amount: data.remaining_amount ? Number(data.remaining_amount) : null,
        interest_rate: data.interest_rate ? Number(data.interest_rate) : null,
        tenure: data.tenure ? Number(data.tenure) : null,
        auto_debit: Boolean(data.auto_debit),
        status: data.status || "upcoming",
        last_paid_date: data.last_paid_date || null,
        reminder_status: data.reminder_status || "scheduled",
        created_at: data.created_at,
        updated_at: data.updated_at,
      },
      error: null,
    };
  } catch (err) {
    return { loan: null, error: err instanceof Error ? err.message : "Unknown error" };
  }
}

export async function updateLoan(id: string, input: UpdateLoanInput): Promise<{ success: boolean; error: string | null }> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Authentication required" };
    }

    const payload: any = {
      ...input,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("loans")
      .update(payload)
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, error: null };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}

export async function deleteLoan(id: string): Promise<{ success: boolean; error: string | null }> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Authentication required" };
    }

    const { error } = await supabase
      .from("loans")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, error: null };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}

export async function recordPayment(id: string, paidDateStr?: string): Promise<{ success: boolean; error: string | null }> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Authentication required" };
    }

    const now = new Date();
    const paidDate = paidDateStr || formatISODate(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0)));

    const { error } = await supabase
      .from("loans")
      .update({
        status: "paid",
        last_paid_date: paidDate,
        reminder_status: "dismissed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, error: null };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}
