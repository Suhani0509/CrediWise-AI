-- CrediWise AI — Manual Repayment Planner Migration
-- Safe to run multiple times (IF NOT EXISTS guards).
-- Reuses the existing public.loans table while adding fields for EMI scheduling,
-- reminder configurations, payment tracking, and in-app reminder states.

-- 1. Ensure loans table has all fields required for manual repayment management
ALTER TABLE public.loans ADD COLUMN IF NOT EXISTS lender_name TEXT DEFAULT 'Unnamed Lender';
ALTER TABLE public.loans ADD COLUMN IF NOT EXISTS due_date DATE;
ALTER TABLE public.loans ADD COLUMN IF NOT EXISTS reminder_days_before INTEGER DEFAULT 3;
ALTER TABLE public.loans ADD COLUMN IF NOT EXISTS auto_debit BOOLEAN DEFAULT false;
ALTER TABLE public.loans ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'upcoming';
-- status values: 'upcoming' | 'due_soon' | 'paid' | 'overdue' | 'missed'
ALTER TABLE public.loans ADD COLUMN IF NOT EXISTS last_paid_date DATE;
ALTER TABLE public.loans ADD COLUMN IF NOT EXISTS reminder_status TEXT DEFAULT 'scheduled';
-- reminder_status values: 'scheduled' | 'reminded' | 'dismissed' | 'off'
ALTER TABLE public.loans ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now());

-- 2. Indexes for fast user queries and due-date ordering
CREATE INDEX IF NOT EXISTS idx_loans_user_id ON public.loans (user_id);
CREATE INDEX IF NOT EXISTS idx_loans_due_date ON public.loans (due_date ASC);
CREATE INDEX IF NOT EXISTS idx_loans_status ON public.loans (status);

-- 3. Row Level Security verification
ALTER TABLE public.loans ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'loans' AND policyname = 'Users can view own loans'
    ) THEN
        CREATE POLICY "Users can view own loans" ON public.loans FOR SELECT USING (auth.uid() = user_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'loans' AND policyname = 'Users can insert own loans'
    ) THEN
        CREATE POLICY "Users can insert own loans" ON public.loans FOR INSERT WITH CHECK (auth.uid() = user_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'loans' AND policyname = 'Users can update own loans'
    ) THEN
        CREATE POLICY "Users can update own loans" ON public.loans FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'loans' AND policyname = 'Users can delete own loans'
    ) THEN
        CREATE POLICY "Users can delete own loans" ON public.loans FOR DELETE USING (auth.uid() = user_id);
    END IF;
END $$;
