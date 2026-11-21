-- CrediWise AI Supabase Schema
-- Run this in your Supabase Dashboard: SQL Editor -> New Query -> Run

-- 1. Create profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    email TEXT,
    monthly_income NUMERIC DEFAULT 0,
    employment_type TEXT,
    credit_cards INTEGER DEFAULT 0,
    credit_limit NUMERIC DEFAULT 0,
    outstanding_balance NUMERIC DEFAULT 0,
    active_loans TEXT DEFAULT 'None',
    missed_payments INTEGER DEFAULT 0,
    credit_enquiries INTEGER DEFAULT 0,
    onboarding_completed BOOLEAN DEFAULT false,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 2. Create financial_analysis table
CREATE TABLE IF NOT EXISTS public.financial_analysis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    credit_score NUMERIC,
    utilization NUMERIC,
    loan_readiness NUMERIC,
    health TEXT,
    recommendations JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_analysis ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies for profiles
CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
    ON public.profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- 5. RLS Policies for financial_analysis
CREATE POLICY "Users can view own analysis"
    ON public.financial_analysis FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own analysis"
    ON public.financial_analysis FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own analysis"
    ON public.financial_analysis FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);
