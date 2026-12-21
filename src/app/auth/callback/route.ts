import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/auth/server";
import { isSupabaseConfigured } from "@/lib/auth/supabase-config";

export const dynamic = "force-dynamic";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "magiclink",
  "email",
  "signup",
  "recovery",
  "email_change",
]);

function sanitizeNextPath(raw: string | null): string {
  if (!raw) return "/progress";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/progress";
  }
  return trimmed;
}

function buildRedirectUrl(
  origin: string,
  path: string,
  authStatus: "connected" | "error" | "local_only",
): URL {
  const target = new URL(path, origin);
  target.searchParams.set("auth", authStatus);
  return target;
}

function redirectNoStore(url: URL): NextResponse {
  return NextResponse.redirect(url, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(request: Request): Promise<NextResponse> {
  const requestUrl = new URL(request.url);
  const origin = requestUrl.origin;
  const safeNext = sanitizeNextPath(requestUrl.searchParams.get("next"));

  if (!isSupabaseConfigured()) {
    return redirectNoStore(buildRedirectUrl(origin, "/progress", "local_only"));
  }

  const oauthError =
    requestUrl.searchParams.get("error") ??
    requestUrl.searchParams.get("error_description");
  if (oauthError) {
    return redirectNoStore(buildRedirectUrl(origin, "/progress", "error"));
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return redirectNoStore(buildRedirectUrl(origin, "/progress", "local_only"));
  }

  const code = requestUrl.searchParams.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return redirectNoStore(buildRedirectUrl(origin, safeNext, "connected"));
    }
    return redirectNoStore(buildRedirectUrl(origin, "/progress", "error"));
  }

  const tokenHash = requestUrl.searchParams.get("token_hash");
  const rawType = requestUrl.searchParams.get("type") as EmailOtpType | null;
  if (tokenHash && rawType && ALLOWED_OTP_TYPES.has(rawType)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: rawType,
    });
    if (!error) {
      return redirectNoStore(buildRedirectUrl(origin, safeNext, "connected"));
    }
    return redirectNoStore(buildRedirectUrl(origin, "/progress", "error"));
  }

  return redirectNoStore(buildRedirectUrl(origin, "/progress", "error"));
}
