import { NextResponse } from "next/server";
import { handleTutorRequest } from "@/lib/ai/service";
import { createSupabaseServerClient } from "@/lib/auth/server";
import { isSupabaseConfigured } from "@/lib/auth/supabase-config";

export const dynamic = "force-dynamic";

function resolveClientKey(request: Request): string {
  const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    const firstIp = vercelForwarded.split(",")[0]?.trim();
    if (firstIp) {
      return `ip:${firstIp}`;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return `ip:${realIp}`;
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) {
      return `ip:${firstIp}`;
    }
  }

  return "ip:local";
}

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function POST(request: Request): Promise<NextResponse> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    rawBody = null;
  }

  let clientKey = resolveClientKey(request);
  let authenticatedUserId: string | null = null;
  let supabaseClient: Awaited<ReturnType<typeof createSupabaseServerClient>> =
    null;

  const supabaseEnabled = isSupabaseConfigured();
  if (supabaseEnabled) {
    try {
      supabaseClient = await createSupabaseServerClient();
      if (supabaseClient) {
        const {
          data: { user },
        } = await supabaseClient.auth.getUser();
        if (user?.id) {
          authenticatedUserId = user.id;
          clientKey = `user:${user.id}`;
        }
      }
    } catch {
      // Keep IP-based fallback when session check fails
    }
  }

  // Read persistent daily usage BEFORE invoking external provider
  const usageDate = getUtcDateKey();
  let prevCount = 0;
  let prevTokens = 0;
  let externalDailyCount: number | undefined;

  if (supabaseClient && authenticatedUserId) {
    try {
      const existing = await supabaseClient
        .from("tutor_usage")
        .select("requests_count, tokens_estimated")
        .eq("user_id", authenticatedUserId)
        .eq("usage_date", usageDate)
        .maybeSingle();

      if (typeof existing.data?.requests_count === "number") {
        prevCount = existing.data.requests_count;
      }
      if (typeof existing.data?.tokens_estimated === "number") {
        prevTokens = existing.data.tokens_estimated;
      }
      externalDailyCount = prevCount;
    } catch {
      // Fall back to in-memory limiter when persistent read is unavailable
    }
  }

  const handled = await handleTutorRequest(rawBody, {
    clientKey,
    allowExternalProvider: supabaseEnabled ? Boolean(authenticatedUserId) : true,
    externalDailyCount,
  });

  if (
    supabaseClient &&
    authenticatedUserId &&
    handled.httpStatus >= 200 &&
    handled.httpStatus < 300
  ) {
    try {
      const bodyObj =
        rawBody && typeof rawBody === "object"
          ? (rawBody as Record<string, unknown>)
          : null;
      const lastLessonId =
        typeof bodyObj?.lessonId === "string" ? bodyObj.lessonId : null;
      const rawMode =
        typeof bodyObj?.mode === "string" ? bodyObj.mode : null;
      const lastMode =
        rawMode === "hint" ||
        rawMode === "explain_error" ||
        rawMode === "review_code" ||
        rawMode === "concept_question"
          ? rawMode
          : null;
      const estimatedTokens =
        typeof bodyObj?.userMessage === "string"
          ? Math.max(1, Math.ceil(bodyObj.userMessage.length / 4))
          : 0;

      await supabaseClient.from("tutor_usage").upsert(
        {
          user_id: authenticatedUserId,
          usage_date: usageDate,
          requests_count: prevCount + 1,
          tokens_estimated: prevTokens + estimatedTokens,
          last_lesson_id: lastLessonId,
          last_mode: lastMode,
        },
        { onConflict: "user_id,usage_date" },
      );
    } catch {
      // Usage tracking is best-effort and never blocks tutor responses
    }
  }

  const headers: Record<string, string> = {
    "Cache-Control": "no-store",
    ...(handled.headers ?? {}),
  };

  return NextResponse.json(handled.body, {
    status: handled.httpStatus,
    headers,
  });
}
