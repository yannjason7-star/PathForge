import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/database.types";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { PROFILE_STATUS, USER_ROLE } from "@/lib/constants";
import { resolvePostAuthDestination } from "@/lib/auth/routing";

/** Dashboard prefixes guarded by role + status checks. */
const PROTECTED_PREFIXES = ["/admin", "/mentor", "/incube", "/entreprise"] as const;

function matchProtectedPrefix(pathname: string): string | null {
  for (const prefix of PROTECTED_PREFIXES) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return prefix;
    }
  }
  return null;
}

/**
 * Redirects while keeping the refreshed Supabase cookies attached, otherwise
 * the browser would lose the rotated session token on the next request.
 */
function redirectWithSession(
  request: NextRequest,
  response: NextResponse,
  pathname: string,
  errorCode?: string,
): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  if (errorCode) url.searchParams.set("error", errorCode);

  const redirectResponse = NextResponse.redirect(url);
  response.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });
  return redirectResponse;
}

/**
 * Refreshes the Supabase auth session on every matched request, forwards the
 * refreshed cookies to both the Server Components and the browser, and
 * enforces the role-based route guard on dashboard prefixes.
 *
 * Always return the response built here (it carries the new cookies).
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const { url, anonKey } = getSupabaseEnv();

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  // Verifies the JWT signature and refreshes the token when close to expiry.
  // Never use getSession() here: it trusts the cookie without revalidation.
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub ?? null;

  const prefix = matchProtectedPrefix(request.nextUrl.pathname);
  if (!prefix) {
    return supabaseResponse;
  }

  if (!userId) {
    return redirectWithSession(request, supabaseResponse, "/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role,status")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    // Access level cannot be verified: fail closed, /login stays reachable.
    return redirectWithSession(request, supabaseResponse, "/login");
  }

  if (!profile) {
    // Authenticated but onboarding was never completed.
    return redirectWithSession(request, supabaseResponse, "/register");
  }

  // The back-office is only reachable by an active admin.
  if (profile.role === USER_ROLE.ADMIN) {
    if (profile.status !== PROFILE_STATUS.ACTIVE) {
      return redirectWithSession(request, supabaseResponse, "/login", "account_inactive");
    }
    return prefix === "/admin"
      ? supabaseResponse
      : redirectWithSession(request, supabaseResponse, "/admin");
  }

  const decision = resolvePostAuthDestination(profile);

  if (decision.kind === "error") {
    if (decision.code === "account_pending") {
      return redirectWithSession(request, supabaseResponse, "/pending");
    }
    return redirectWithSession(request, supabaseResponse, "/login", decision.code);
  }

  // Cross-role access is redirected to the user's own dashboard.
  if (matchProtectedPrefix(decision.href) === prefix) {
    return supabaseResponse;
  }
  return redirectWithSession(request, supabaseResponse, decision.href);
}
