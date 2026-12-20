import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const OTP_TYPES = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
] as const;

type OtpType = (typeof OTP_TYPES)[number];

function isOtpType(value: string | null): value is OtpType {
  return Boolean(value) && OTP_TYPES.includes(value as OtpType);
}

/**
 * Only relative, single-slash paths are allowed: blocks open-redirect payloads
 * such as `//evil.com` or `/\evil.com`.
 */
function resolveSafeNext(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/")) return "/reset-password";
  if (rawNext.startsWith("//") || rawNext.startsWith("/\\")) return "/reset-password";
  return rawNext;
}

/**
 * Auth callback for Supabase e-mails (password recovery, invites, signup).
 * It is the only place allowed to exchange a PKCE code for a cookie session,
 * because Route Handlers can write auth cookies.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = resolveSafeNext(searchParams.get("next"));

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(next, origin));
    }
  } else if (tokenHash && isOtpType(type)) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) {
      return NextResponse.redirect(new URL(next, origin));
    }
  }

  return NextResponse.redirect(new URL("/login?error=invalid_link", origin));
}
