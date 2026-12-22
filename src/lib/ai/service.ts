import { getUniversalLessonById } from "@/lib/content/universal-lessons";
import {
  type Locale,
  type TutorRequest,
  TutorRequestSchema,
  type UniversalLesson,
} from "@/lib/contracts";
import { buildLocalSocraticFallback } from "./fallback";
import {
  checkTutorInputLimits,
  estimateTokenCount,
  formatRateLimitMessage,
  resolveServerTutorLimits,
  type TutorCostLimits,
  TutorRateLimiter,
} from "./limits";
import {
  buildSocraticPrompt,
  resolveAdapterLanguageFromPackId,
  violatesSocraticNoSolutionGuard,
} from "./prompt-builder";
import { callTutorProvider } from "./provider";
import type { TutorErrorBody, TutorResponse } from "./types";

export interface PersistentDailyQuotaConsumeContext {
  request: TutorRequest;
  limits: TutorCostLimits;
  estimatedTokens: number;
}

export interface PersistentDailyQuotaConsumeResult {
  allowed: boolean;
  requestsCount: number;
  dailyLimit: number;
  remainingDaily: number;
}

export interface HandleTutorRequestOptions {
  clientKey?: string;
  env?: Record<string, string | undefined>;
  limits?: TutorCostLimits;
  rateLimiter?: TutorRateLimiter;
  fetchImpl?: typeof fetch;
  now?: () => Date;
  lessonLookup?: (lessonId: string) => UniversalLesson | null;
  /**
   * When `false` (e.g. unauthenticated guest when Supabase is configured),
   * skips external paid AI providers and returns local Socratic fallback.
   */
  allowExternalProvider?: boolean;
  /**
   * Persistent UTC daily request count (e.g. from Supabase `tutor_usage`),
   * enforced before calling external AI providers so serverless cold starts
   * cannot bypass the daily quota.
   */
  externalDailyCount?: number;
  /**
   * Atomic persistent quota check-and-increment callback (e.g. Supabase RPC
   * `public.consume_tutor_usage`). Invoked only after validation and the
   * in-memory per-minute peek pass. Return `null` to fall back cleanly to
   * the in-memory limiter.
   */
  consumePersistentDailyQuota?: (
    context: PersistentDailyQuotaConsumeContext,
  ) => Promise<PersistentDailyQuotaConsumeResult | null>;
}

export interface HandledTutorResult {
  httpStatus: number;
  headers?: Record<string, string>;
  body: TutorResponse | TutorErrorBody;
}

let sharedServerRateLimiter: TutorRateLimiter | null = null;

export function getSharedServerTutorRateLimiter(
  limits?: TutorCostLimits,
): TutorRateLimiter {
  if (!sharedServerRateLimiter) {
    const resolved = limits ?? resolveServerTutorLimits();
    sharedServerRateLimiter = new TutorRateLimiter({
      rateLimitPerMinute: resolved.rateLimitPerMinute,
      dailyFreeTierLimit: resolved.dailyFreeTierLimit,
    });
  }
  return sharedServerRateLimiter;
}

function detectRequestedLocale(rawBody: unknown): Locale {
  if (
    rawBody &&
    typeof rawBody === "object" &&
    "locale" in rawBody &&
    (rawBody as { locale?: unknown }).locale === "en"
  ) {
    return "en";
  }
  return "es";
}

function buildDailyLimitExceededResult(
  nowDate: Date,
  limits: TutorCostLimits,
  locale: Locale,
  dailyLimitOverride?: number,
): HandledTutorResult {
  const nextUtcMidnight = Date.UTC(
    nowDate.getUTCFullYear(),
    nowDate.getUTCMonth(),
    nowDate.getUTCDate() + 1,
    0,
    0,
    0,
    0,
  );
  const retryAfterMs = Math.max(1, nextUtcMidnight - nowDate.getTime());
  const retrySeconds = Math.max(1, Math.ceil(retryAfterMs / 1_000));
  const dailyLimit = dailyLimitOverride ?? limits.dailyFreeTierLimit;
  const quota = {
    remainingPerMinute: 0,
    remainingDaily: 0,
    limitPerMinute: limits.rateLimitPerMinute,
    dailyLimit,
  };
  return {
    httpStatus: 429,
    headers: {
      "Retry-After": String(retrySeconds),
    },
    body: {
      error: formatRateLimitMessage(
        {
          allowed: false,
          reason: "daily_free_tier_limit",
          retryAfterMs,
          quota,
        },
        locale,
      ),
      code: "rate_limited",
      retryAfterMs,
      quota,
    },
  };
}

/**
 * Full server-side handler for `POST /api/tutor`:
 * 1. Validates payload strictly against `TutorRequestSchema` (Zod).
 * 2. Enforces cost-control input bounds (message length & code size).
 * 3. Enforces per-minute and daily free-tier rate limits.
 * 4. Calls configured server AI provider with timeout & max_tokens cap.
 * 5. Falls back honestly (`mode: "provider_unavailable"`) with local Socratic
 *    guidance when no API key is set, or the provider fails/times out/violates guardrails.
 */
export async function handleTutorRequest(
  rawBody: unknown,
  options: HandleTutorRequestOptions = {},
): Promise<HandledTutorResult> {
  const now = options.now ?? (() => new Date());

  if (rawBody === null || typeof rawBody !== "object") {
    return {
      httpStatus: 400,
      body: {
        error: "Invalid JSON request body for /api/tutor.",
        code: "invalid_json",
      },
    };
  }

  const parsed = TutorRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    const locale = detectRequestedLocale(rawBody);
    return {
      httpStatus: 400,
      body: {
        error:
          locale === "es"
            ? "La solicitud al tutor no cumple el formato esperado."
            : "Tutor request payload failed validation.",
        code: "validation_error",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
    };
  }

  const request = parsed.data;
  const limits = options.limits ?? resolveServerTutorLimits(options.env);

  const inputLimitCheck = checkTutorInputLimits(request, limits);
  if (!inputLimitCheck.ok) {
    return {
      httpStatus: 400,
      body: {
        error:
          inputLimitCheck.reason ??
          (request.locale === "es"
            ? "La consulta supera los límites permitidos."
            : "Request exceeds allowed tutor input limits."),
        code: "input_limit_exceeded",
      },
    };
  }

  const rateLimiter =
    options.rateLimiter ?? getSharedServerTutorRateLimiter(limits);
  const clientKey = options.clientKey?.trim() || "anonymous";

  if (
    typeof options.externalDailyCount === "number" &&
    options.externalDailyCount >= limits.dailyFreeTierLimit
  ) {
    return buildDailyLimitExceededResult(now(), limits, request.locale);
  }

  const peekCheck = rateLimiter.peek(clientKey);
  if (!peekCheck.allowed) {
    const retrySeconds = Math.max(1, Math.ceil(peekCheck.retryAfterMs / 1_000));
    return {
      httpStatus: 429,
      headers: {
        "Retry-After": String(retrySeconds),
      },
      body: {
        error: formatRateLimitMessage(peekCheck, request.locale),
        code: "rate_limited",
        retryAfterMs: peekCheck.retryAfterMs,
        quota: peekCheck.quota,
      },
    };
  }

  let persistentResult: PersistentDailyQuotaConsumeResult | null = null;
  if (options.consumePersistentDailyQuota) {
    const estimatedTokens = Math.max(1, estimateTokenCount(request.userMessage));
    try {
      persistentResult = await options.consumePersistentDailyQuota({
        request,
        limits,
        estimatedTokens,
      });
    } catch {
      persistentResult = null;
    }

    if (persistentResult && !persistentResult.allowed) {
      return buildDailyLimitExceededResult(
        now(),
        limits,
        request.locale,
        persistentResult.dailyLimit,
      );
    }
  }

  const rateCheck = rateLimiter.consume(clientKey);
  if (!rateCheck.allowed) {
    const retrySeconds = Math.max(1, Math.ceil(rateCheck.retryAfterMs / 1_000));
    return {
      httpStatus: 429,
      headers: {
        "Retry-After": String(retrySeconds),
      },
      body: {
        error: formatRateLimitMessage(rateCheck, request.locale),
        code: "rate_limited",
        retryAfterMs: rateCheck.retryAfterMs,
        quota: rateCheck.quota,
      },
    };
  }

  const effectiveQuota =
    persistentResult && persistentResult.allowed
      ? {
          ...rateCheck.quota,
          remainingDaily: Math.min(
            rateCheck.quota.remainingDaily,
            Math.max(0, persistentResult.remainingDaily),
          ),
          dailyLimit: persistentResult.dailyLimit,
        }
      : rateCheck.quota;

  const lookupLesson = options.lessonLookup ?? getUniversalLessonById;
  const lesson = lookupLesson(request.lessonId);
  const prompt = buildSocraticPrompt({ request, lesson, limits });

  if (options.allowExternalProvider === false) {
    const guestFallback = buildLocalSocraticFallback({
      request,
      lesson,
      deliveryMode: "provider_unavailable",
      fallbackReason: "no_api_key",
      truncatedCode: prompt.truncatedCode,
      quota: effectiveQuota,
      now,
    });
    return {
      httpStatus: 200,
      body: guestFallback,
    };
  }

  const isFundamentals = request.packId === "pack-fundamentals";
  const rawSession = `kubo-${clientKey}-${request.lessonId}`
    .replace(/[^A-Za-z0-9_-]/g, "_")
    .slice(0, 80);
  const topic = lesson
    ? lesson.title[request.locale]
    : (request.topicContext?.title ?? request.lessonId);
  const level = request.topicContext?.level ?? "principiante";

  const providerOutcome = await callTutorProvider({
    prompt,
    maxOutputTokens: limits.maxOutputTokens,
    timeoutMs: limits.providerTimeoutMs,
    env: options.env,
    fetchImpl: options.fetchImpl,
    miAgenteContext: {
      sessionId: rawSession,
      topic,
      level,
      locale: request.locale,
      isFundamentals,
    },
  });

  if (providerOutcome.ok) {
    const adapterLang = resolveAdapterLanguageFromPackId(request.packId);
    const referenceSolution =
      lesson && adapterLang
        ? lesson.adapters[adapterLang].referenceSolution
        : undefined;

    // Defense-in-depth: if model accidentally outputs a full solution on coding lessons, replace with Socratic fallback
    if (
      isFundamentals ||
      !violatesSocraticNoSolutionGuard(providerOutcome.text, referenceSolution)
    ) {
      return {
        httpStatus: 200,
        body: {
          message: providerOutcome.text,
          hintLevelUsed: request.hintLevel,
          mode: "ai_provider",
          provider: providerOutcome.provider,
          truncatedCode: prompt.truncatedCode,
          quota: effectiveQuota,
          generatedAt: now().toISOString(),
        },
      };
    }

    const guardedFallback = buildLocalSocraticFallback({
      request,
      lesson,
      deliveryMode: "provider_unavailable",
      fallbackReason: "provider_error",
      truncatedCode: prompt.truncatedCode,
      quota: effectiveQuota,
      now,
    });
    return {
      httpStatus: 200,
      body: guardedFallback,
    };
  }

  const fallbackResponse = buildLocalSocraticFallback({
    request,
    lesson,
    deliveryMode: "provider_unavailable",
    fallbackReason: providerOutcome.reason,
    truncatedCode: prompt.truncatedCode,
    quota: effectiveQuota,
    now,
  });

  return {
    httpStatus: 200,
    body: fallbackResponse,
  };
}
