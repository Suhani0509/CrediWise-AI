import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/supabase";

/**
 * OAuth Callback Route Handler
 * Handles the redirect from OAuth providers (Google / GitHub).
 * 1. Reads the authorization code from searchParams.
 * 2. Exchanges the code for a Supabase session using @supabase/ssr.
 * 3. Persists the session cookies directly onto the redirect response.
 * 4. Checks the user's onboarding completion status in public.profiles.
 * 5. Directs new/incomplete users to /onboarding and existing users to /dashboard.
 */
export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next") || requestUrl.searchParams.get("redirectTo");
  const authError = requestUrl.searchParams.get("error");
  const errorDescription = requestUrl.searchParams.get("error_description");
  const origin = requestUrl.origin;

  // Handle provider cancellation or OAuth error
  if (authError) {
    console.warn("[OAuth Callback] Provider returned error:", authError, errorDescription);
    const loginErrorUrl = new URL("/login", origin);
    loginErrorUrl.searchParams.set("error", errorDescription || authError);
    return NextResponse.redirect(loginErrorUrl);
  }

  if (code) {
    const cookieStore = await cookies();
    // Track cookies set during session exchange so they can be explicitly attached to the redirect
    const cookiesToApply: { name: string; value: string; options: any }[] = [];

    const supabase = createServerClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              try {
                cookieStore.set(name, value, options);
              } catch {
                // If called in an immutable context
              }
              cookiesToApply.push({ name, value, options });
            });
          },
        },
      }
    );

    // 1. Exchange the code for a valid Supabase session
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      // 2. Query user profile to determine onboarding status
      const { data: profile } = await (supabase as any)
        .from("profiles")
        .select("id, onboarding_completed, full_name, email")
        .eq("id", data.user.id)
        .maybeSingle();

      // 3. Auto-provision initial profile if row does not exist
      if (!profile) {
        const fallbackName =
          (data.user.user_metadata?.full_name as string) ||
          (data.user.user_metadata?.name as string) ||
          (data.user.email ? data.user.email.split("@")[0] : "CrediWise Member");

        try {
          await (supabase as any).from("profiles").insert({
            id: data.user.id,
            full_name: fallbackName,
            email: data.user.email || "",
            onboarding_completed: false,
          });
        } catch (insertErr) {
          console.warn("[OAuth Callback] Profile auto-provision note:", insertErr);
        }
      }

      // 4. Route decision:
      // - Existing user with completed setup -> /dashboard (or requested 'next')
      // - New user or incomplete profile -> /onboarding
      let destination = "/onboarding";
      if (profile && profile.onboarding_completed === true) {
        destination = next && next.startsWith("/") && next !== "/onboarding" ? next : "/dashboard";
      }

      // Support forwarded hosts in production/reverse-proxies
      const forwardedHost = request.headers.get("x-forwarded-host");
      const isLocalEnv = process.env.NODE_ENV === "development";
      const targetBase =
        isLocalEnv || !forwardedHost
          ? origin
          : `https://${forwardedHost}`;

      const response = NextResponse.redirect(new URL(destination, targetBase));

      // 5. Explicitly apply all session cookies to response headers so middleware & client see them
      cookiesToApply.forEach(({ name, value, options }) => {
        response.cookies.set(name, value, options);
      });

      return response;
    } else {
      console.error("[OAuth Callback] exchangeCodeForSession failed:", error?.message);
    }
  }

  // If code exchange failed or no code was provided
  const fallbackUrl = new URL("/login", origin);
  fallbackUrl.searchParams.set("error", "oauth_exchange_failed");
  return NextResponse.redirect(fallbackUrl);
}
