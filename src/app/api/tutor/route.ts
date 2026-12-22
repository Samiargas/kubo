import { NextResponse } from "next/server";
import {
  handleTutorRequest,
  type PersistentDailyQuotaConsumeContext,
  type PersistentDailyQuotaConsumeResult,
} from "@/lib/ai/service";
import { createSupabaseServerClient } from "@/lib/auth/server";
import { isSupabaseConfigured } from "@/lib/auth/supabase-config";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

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

function isMissingTutorUsageRpcError(
  error: { code?: string | null; message?: string | null } | null | undefined,
): boolean {
  if (!error) return false;
  if (error.code === "PGRST202" || error.code === "42883") {
    return true;
  }
  const msg = typeof error.message === "string" ? error.message : "";
  return (
    /consume_tutor_usage/i.test(msg) &&
    /(not found|does not exist|schema cache)/i.test(msg)
  );
}

function parseConsumeTutorUsageRow(
  data: unknown,
): PersistentDailyQuotaConsumeResult | null {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") {
    return null;
  }
  const record = row as Record<string, unknown>;
  if (
    typeof record.allowed !== "boolean" ||
    typeof record.requests_count !== "number" ||
    typeof record.daily_limit !== "number" ||
    typeof record.remaining_daily !== "number"
  ) {
    return null;
  }
  return {
    allowed: record.allowed,
    requestsCount: record.requests_count,
    dailyLimit: record.daily_limit,
    remainingDaily: record.remaining_daily,
  };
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

  // Enforce persistent daily usage atomically via RPC `consume_tutor_usage`
  // (migration 002), falling back to legacy SELECT+upsert if 002 is not yet applied.
  const usageDate = getUtcDateKey();
  const quotaState: {
    mode: "none" | "rpc" | "legacy";
    legacyPrevCount: number;
    legacyPrevTokens: number;
  } = {
    mode: "none",
    legacyPrevCount: 0,
    legacyPrevTokens: 0,
  };

  const consumePersistentDailyQuota =
    supabaseClient && authenticatedUserId
      ? async ({
          request: validatedRequest,
          limits,
          estimatedTokens,
        }: PersistentDailyQuotaConsumeContext): Promise<PersistentDailyQuotaConsumeResult | null> => {
          if (!supabaseClient || !authenticatedUserId) {
            return null;
          }

          try {
            const { data, error } = await supabaseClient.rpc(
              "consume_tutor_usage",
              {
                p_daily_limit: limits.dailyFreeTierLimit,
                p_tokens_estimated: estimatedTokens,
                p_last_lesson_id: validatedRequest.lessonId,
                p_last_mode: validatedRequest.mode,
              },
            );

            if (!error) {
              const parsed = parseConsumeTutorUsageRow(data);
              if (parsed) {
                quotaState.mode = "rpc";
                return parsed;
              }
              return null;
            }

            if (isMissingTutorUsageRpcError(error)) {
              quotaState.mode = "legacy";
              const existing = await supabaseClient
                .from("tutor_usage")
                .select("requests_count, tokens_estimated")
                .eq("user_id", authenticatedUserId)
                .eq("usage_date", usageDate)
                .maybeSingle();

              if (typeof existing.data?.requests_count === "number") {
                quotaState.legacyPrevCount = existing.data.requests_count;
              }
              if (typeof existing.data?.tokens_estimated === "number") {
                quotaState.legacyPrevTokens = existing.data.tokens_estimated;
              }

              if (quotaState.legacyPrevCount >= limits.dailyFreeTierLimit) {
                return {
                  allowed: false,
                  requestsCount: quotaState.legacyPrevCount,
                  dailyLimit: limits.dailyFreeTierLimit,
                  remainingDaily: 0,
                };
              }
              return null;
            }

            return null;
          } catch {
            // Fall back to in-memory limiter when persistent check is unavailable
            return null;
          }
        }
      : undefined;

  const handled = await handleTutorRequest(rawBody, {
    clientKey,
    allowExternalProvider: supabaseEnabled ? Boolean(authenticatedUserId) : true,
    consumePersistentDailyQuota,
  });

  if (
    quotaState.mode === "legacy" &&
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
          requests_count: quotaState.legacyPrevCount + 1,
          tokens_estimated: quotaState.legacyPrevTokens + estimatedTokens,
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
