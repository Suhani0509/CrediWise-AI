"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import { supabase } from "@/lib/supabase/client";
import { getProfile } from "@/services/profile/profile";
import { resolveDisplayName } from "@/lib/user/userName";
import type { Session, User } from "@supabase/supabase-js";

// ─── Shape ────────────────────────────────────────────────────────────────

export interface UserProfile {
  id: string;
  full_name?: string | null;
  email?: string | null;
  monthly_income?: number | null;
  onboarding_completed?: boolean | null;
  [key: string]: unknown;
}

export interface AuthContextValue {
  /** Authenticated user object, or null if signed out */
  user: User | null;
  /** Full session (access + refresh tokens), or null */
  session: Session | null;
  /** Associated database profile, or null */
  profile: UserProfile | null;
  /** Best user friendly display name */
  displayName: string;
  /** Best user email */
  displayEmail: string;
  /** 1-2 letter initials for avatar */
  initials: string;
  /** True while the initial session is being fetched */
  loading: boolean;
  /** Sign in with email + password */
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  /** Register a new user */
  signUp: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<{
    user: User | null;
    error: string | null;
  }>;
  /** Sign out and clear session */
  signOut: () => Promise<void>;
  /** Request password reset email */
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  /** Trigger OAuth sign-in */
  signInWithOAuth: (provider: "google" | "github", redirectTo?: string) => Promise<{ error: string | null }>;
  /** Re-fetch profile from database */
  refreshProfile: () => Promise<void>;
}

// ─── Helpers ──────────────────────────────────────────────────────────────

function extractInitials(name: string): string {
  if (!name) return "U";
  const cleaned = name.trim();
  if (!cleaned) return "U";
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// ─── Context ─────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserProfile = useCallback(async () => {
    try {
      const data = await getProfile();
      if (data) {
        setProfile(data as UserProfile);
      }
    } catch (err) {
      console.warn("Could not load user profile:", err);
    }
  }, []);

  // Seed state from existing session on mount, then subscribe to changes
  useEffect(() => {
    let mounted = true;

    // 1. Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchUserProfile();
      }
      setLoading(false);
    });

    // 2. Keep state in sync with Supabase auth events
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        await fetchUserProfile();
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchUserProfile]);

  // ─── Actions ────────────────────────────────────────────────────────────

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error: string | null }> => {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          return { error: error.message };
        }

        if (data.session) {
          setSession(data.session);
          setUser(data.user);
          await fetchUserProfile();
        }

        return { error: null };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to sign in. Please check your credentials.";
        return { error: msg };
      }
    },
    [fetchUserProfile]
  );

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      fullName: string
    ): Promise<{
      user: User | null;
      error: string | null;
    }> => {
      try {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
            },
          },
        });

        if (error) {
          return { user: null, error: error.message };
        }

        if (data.session) {
          setSession(data.session);
          setUser(data.user);
          await fetchUserProfile();
        }

        return {
          user: data.user,
          error: null,
        };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Unable to register account. Please try again.";
        return { user: null, error: msg };
      }
    },
    [fetchUserProfile]
  );

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn("Sign out warning:", err);
    } finally {
      setUser(null);
      setSession(null);
      setProfile(null);
    }
  }, []);

  const resetPassword = useCallback(async (email: string): Promise<{ error: string | null }> => {
    try {
      const redirectUrl = typeof window !== "undefined" ? `${window.location.origin}/login` : undefined;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: redirectUrl,
      });
      return { error: error?.message ?? null };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to send reset link.";
      return { error: msg };
    }
  }, []);

  const signInWithOAuth = useCallback(
    async (
      provider: "google" | "github",
      redirectTo?: string
    ): Promise<{ error: string | null }> => {
      try {
        let callbackUrl = typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : undefined;
        if (callbackUrl && redirectTo) {
          callbackUrl += `?next=${encodeURIComponent(redirectTo)}`;
        }
        const { error } = await supabase.auth.signInWithOAuth({
          provider,
          options: {
            redirectTo: callbackUrl,
          },
        });
        return { error: error?.message ?? null };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : `OAuth sign in failed with ${provider}.`;
        return { error: msg };
      }
    },
    []
  );

  // Compute friendly display fields for session proof (strictly prioritizing human names and rejecting student IDs/emails)
  const resolvedName = resolveDisplayName(
    profile?.full_name,
    (user?.user_metadata?.full_name as string) || (user?.user_metadata?.name as string)
  );
  const displayName = resolvedName || "Member";

  const displayEmail = user?.email || (profile?.email as string) || "";
  const initials = resolvedName ? extractInitials(resolvedName) : "CW";

  // ─── Value ──────────────────────────────────────────────────────────────

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        displayName,
        displayEmail,
        initials,
        loading,
        signIn,
        signUp,
        signOut,
        resetPassword,
        signInWithOAuth,
        refreshProfile: fetchUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────

/**
 * Access the auth context from any Client Component.
 *
 * @example
 * const { user, displayName, displayEmail, initials, signIn, signOut } = useAuth();
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
