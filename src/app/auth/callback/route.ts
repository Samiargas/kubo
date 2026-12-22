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

function sanitizeNextPath(raw: string | null, origin: string): string {
  if (!raw) return "/progress";
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(trimmed)
  ) {
    return "/progress";
  }
  try {
    const resolved = new URL(trimmed, origin);
    if (resolved.origin !== origin) {
      return "/progress";
    }
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return "/progress";
  }
}

function isRecoveryNext(path: string): boolean {
  return path.includes("reset=1") || path.includes("auth=recovery");
}

function buildRedirectUrl(
  origin: string,
  path: string,
  authStatus: "connected" | "recovery" | "error" | "local_only",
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
  const safeNext = sanitizeNextPath(requestUrl.searchParams.get("next"), origin);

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
      return redirectNoStore(
        buildRedirectUrl(
          origin,
          safeNext,
          isRecoveryNext(safeNext) ? "recovery" : "connected",
        ),
      );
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
      return redirectNoStore(
        buildRedirectUrl(
          origin,
          safeNext,
          rawType === "recovery" || isRecoveryNext(safeNext)
            ? "recovery"
            : "connected",
        ),
      );
    }
    return redirectNoStore(buildRedirectUrl(origin, "/progress", "error"));
  }

  return redirectNoStore(buildRedirectUrl(origin, "/progress", "error"));
}
