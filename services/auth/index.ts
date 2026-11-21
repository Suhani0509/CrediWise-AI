import { createClient } from "@/lib/supabase/client";
import type { AuthError, User } from "@supabase/supabase-js";

export interface AuthResult<T = null> {
  data: T | null;
  error: AuthError | null;
}

/**
 * Sign up a new user with email + password.
 */
export async function signUp(
  email: string,
  password: string
): Promise<AuthResult<User>> {
  const supabase = createClient();

  const { data, error } = await supabase.auth.signUp({ email, password });

  return { data: data.user, error };
}

/**
 * Sign in an existing user with email + password.
 */
export async function signIn(
  email: string,
  password: string
): Promise<AuthResult<User>> {
  const supabase = createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  return { data: data.user, error };
}

/**
 * Sign out the current user.
 */
export async function signOut(): Promise<AuthResult> {
  const supabase = createClient();
  const { error } = await supabase.auth.signOut();
  return { data: null, error };
}

/**
 * Get the currently authenticated user (client-side).
 */
export async function getUser(): Promise<AuthResult<User>> {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  return { data: user, error };
}

/**
 * Send a password reset email.
 */
export async function resetPassword(email: string): Promise<AuthResult> {
  const supabase = createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth/reset`,
  });
  return { data: null, error };
}
