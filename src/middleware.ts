import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Routes that require the user to be authenticated
const PROTECTED = ["/dashboard", "/onboarding"];

// Routes that authenticated users should not see (redirect to dashboard)
const AUTH_ROUTES = ["/login", "/signup"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED.some((path) => pathname.startsWith(path));
  const isAuthRoute = AUTH_ROUTES.includes(pathname);

  let response = NextResponse.next({ request });

  // If this is a public marketing route, don't block navigation on remote auth checks
  if (!isProtected && !isAuthRoute) {
    return response;
  }

  // Check if any Supabase session cookies exist
  const allCookies = request.cookies.getAll();
  const hasAuthCookie = allCookies.some(
    (c) => c.name.startsWith("sb-") || c.name.includes("supabase")
  );

  // If unauthenticated user is on /login or /signup, allow immediate access
  if (!hasAuthCookie && isAuthRoute) {
    return response;
  }

  // If unauthenticated user tries to access protected route, redirect immediately without waiting on Supabase network
  if (!hasAuthCookie && isProtected) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Verify session with Supabase with a safety timeout so it never hangs
  let user = null;
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (supabaseUrl && supabaseKey) {
      const supabase = createServerClient(supabaseUrl, supabaseKey, {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value)
            );
            response = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            );
          },
        },
      });

      const userPromise = supabase.auth.getUser();
      const timeoutPromise = new Promise<{ data: { user: null } }>((resolve) =>
        setTimeout(() => resolve({ data: { user: null } }), 2000)
      );

      const result = await Promise.race([userPromise, timeoutPromise]);
      user = result?.data?.user ?? null;
    }
  } catch (error) {
    console.warn("Middleware auth check failed:", error);
    user = null;
  }

  // Unauthenticated user hitting a protected route → redirect to /login
  if (!user && isProtected) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Authenticated user hitting a login/signup page → redirect to /dashboard
  if (user && isAuthRoute) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Run middleware on all routes except:
     * - _next/static (static files)
     * - _next/image  (image optimization)
     * - favicon.ico
     * - public assets (png, svg, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp)).*)",
  ],
};
