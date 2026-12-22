import type {
  Locale,
  TutorConversationMessage,
  TutorRequest,
} from "@/lib/contracts";
import type { TutorQuotaInfo } from "./types";

/**
 * Cost-control and safety limits for the Socratic tutor.
 * Kept intentionally conservative so free-tier API quotas stay predictable.
 */
export interface TutorCostLimits {
  /** Max characters accepted in the student's current question (within schema's 2000). */
  maxUserMessageChars: number;
  /** Max characters of user code accepted by the tutor endpoint (within schema's 50000). */
  maxAcceptedCodeChars: number;
  /** Max characters of user code actually embedded into the LLM prompt. */
  maxPromptCodeChars: number;
  /** Max characters of stdout/stderr embedded into the LLM prompt. */
  maxPromptExecutionChars: number;
  /** Max recent conversation turns sent to the LLM provider. */
  maxPromptHistoryTurns: number;
  /** Max characters kept per conversation history turn sent to the LLM. */
  maxHistoryTurnChars: number;
  /** Hard output token cap passed to the LLM provider to keep replies brief & Socratic. */
  maxOutputTokens: number;
  /** Soft budget for total prompt tokens (approx. chars / 4). */
  maxEstimatedPromptTokens: number;
  /** Upstream provider timeout in milliseconds. */
  providerTimeoutMs: number;
  /** Max requests allowed per rolling 60-second window per client. */
  rateLimitPerMinute: number;
  /** Max requests allowed per UTC day on the free tier per client. */
  dailyFreeTierLimit: number;
}

export const DEFAULT_TUTOR_LIMITS: Readonly<TutorCostLimits> = Object.freeze({
  maxUserMessageChars: 1_200,
  maxAcceptedCodeChars: 12_000,
  maxPromptCodeChars: 4_000,
  maxPromptExecutionChars: 1_200,
  maxPromptHistoryTurns: 6,
  maxHistoryTurnChars: 600,
  maxOutputTokens: 260,
  maxEstimatedPromptTokens: 2_600,
  providerTimeoutMs: 12_000,
  rateLimitPerMinute: 6,
  dailyFreeTierLimit: 30,
});

function parsePositiveIntEnv(
  rawValue: string | undefined,
  fallback: number,
  max: number,
): number {
  if (!rawValue) return fallback;
  const parsed = Number.parseInt(rawValue, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return Math.min(parsed, max);
}

/**
 * Resolves tutor limits on the server, allowing safe env overrides bounded by ceilings.
 */
export function resolveServerTutorLimits(
  env: Record<string, string | undefined> = process.env,
): TutorCostLimits {
  return {
    ...DEFAULT_TUTOR_LIMITS,
    maxOutputTokens: parsePositiveIntEnv(
      env.TUTOR_MAX_OUTPUT_TOKENS,
      DEFAULT_TUTOR_LIMITS.maxOutputTokens,
      500,
    ),
    providerTimeoutMs: parsePositiveIntEnv(
      env.TUTOR_TIMEOUT_MS,
      DEFAULT_TUTOR_LIMITS.providerTimeoutMs,
      55_000,
    ),
    rateLimitPerMinute: parsePositiveIntEnv(
      env.TUTOR_RATE_LIMIT_PER_MIN,
      DEFAULT_TUTOR_LIMITS.rateLimitPerMinute,
      60,
    ),
    dailyFreeTierLimit: parsePositiveIntEnv(
      env.TUTOR_DAILY_LIMIT,
      DEFAULT_TUTOR_LIMITS.dailyFreeTierLimit,
      500,
    ),
  };
}

/**
 * Conservative token estimator (~4 chars per token for ES/EN prose and code).
 */
export function estimateTokenCount(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}

export interface TutorInputLimitCheck {
  ok: boolean;
  reason?: string;
}

/**
 * Validates additional cost-control bounds beyond the base Zod `TutorRequestSchema`.
 */
export function checkTutorInputLimits(
  request: TutorRequest,
  limits: TutorCostLimits = DEFAULT_TUTOR_LIMITS,
): TutorInputLimitCheck {
  const trimmedMessage = request.userMessage.trim();
  if (trimmedMessage.length === 0) {
    return {
      ok: false,
      reason:
        request.locale === "es"
          ? "Escribe una pregunta breve antes de consultar al tutor."
          : "Write a brief question before asking the tutor.",
    };
  }

  if (trimmedMessage.length > limits.maxUserMessageChars) {
    return {
      ok: false,
      reason:
        request.locale === "es"
          ? `Tu mensaje supera el límite de ${limits.maxUserMessageChars} caracteres para mantener respuestas breves y de bajo costo.`
          : `Your message exceeds the ${limits.maxUserMessageChars}-character limit to keep responses brief and cost-controlled.`,
    };
  }

  if (request.userCode.length > limits.maxAcceptedCodeChars) {
    return {
      ok: false,
      reason:
        request.locale === "es"
          ? `El fragmento de código supera el límite de ${limits.maxAcceptedCodeChars} caracteres del tutor. Reduce código innecesario e inténtalo de nuevo.`
          : `The code snippet exceeds the tutor's ${limits.maxAcceptedCodeChars}-character limit. Trim unnecessary code and try again.`,
    };
  }

  return { ok: true };
}

export function truncateTextForPrompt(
  text: string,
  maxChars: number,
  locale: Locale,
): { text: string; truncated: boolean } {
  if (text.length <= maxChars) {
    return { text, truncated: false };
  }
  const marker =
    locale === "es"
      ? "\n/* ... fragmento recortado para controlar el límite de tokens ... */"
      : "\n/* ... snippet truncated to stay within the token budget ... */";
  const sliceLen = Math.max(0, maxChars - marker.length);
  return {
    text: `${text.slice(0, sliceLen)}${marker}`,
    truncated: true,
  };
}

export function trimConversationHistory(
  history: readonly TutorConversationMessage[],
  limits: TutorCostLimits = DEFAULT_TUTOR_LIMITS,
): TutorConversationMessage[] {
  const recent = history.slice(-limits.maxPromptHistoryTurns);
  return recent.map((turn) => ({
    role: turn.role,
    content:
      turn.content.length <= limits.maxHistoryTurnChars
        ? turn.content
        : `${turn.content.slice(0, limits.maxHistoryTurnChars - 1)}…`,
  }));
}

// ---------------------------------------------------------------------------
// Sliding-Window + Daily Free-Tier Rate Limiter
// ---------------------------------------------------------------------------

export type TutorRateLimitViolationReason =
  | "per_minute_limit"
  | "daily_free_tier_limit";

export interface TutorRateLimitCheckResult {
  allowed: boolean;
  reason?: TutorRateLimitViolationReason;
  retryAfterMs: number;
  quota: TutorQuotaInfo;
}

interface TutorRateBucket {
  minuteTimestamps: number[];
  dayKey: string;
  dayCount: number;
  lastSeenMs: number;
}

const ONE_MINUTE_MS = 60_000;
const MAX_TRACKED_KEYS = 2_000;

function getUtcDayKey(timestampMs: number): string {
  return new Date(timestampMs).toISOString().slice(0, 10);
}

function msUntilNextUtcDay(timestampMs: number): number {
  const date = new Date(timestampMs);
  const nextMidnight = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() + 1,
    0,
    0,
    0,
    0,
  );
  return Math.max(1, nextMidnight - timestampMs);
}

export interface TutorRateLimiterOptions {
  now?: () => number;
  rateLimitPerMinute?: number;
  dailyFreeTierLimit?: number;
}

/**
 * Sliding-window per-minute and UTC daily rate limiter usable on both server
 * (keyed by client IP / session) and browser (local guard before calling API).
 */
export class TutorRateLimiter {
  private readonly now: () => number;
  private readonly rateLimitPerMinute: number;
  private readonly dailyFreeTierLimit: number;
  private readonly buckets = new Map<string, TutorRateBucket>();

  constructor(options: TutorRateLimiterOptions = {}) {
    this.now = options.now ?? (() => Date.now());
    this.rateLimitPerMinute =
      options.rateLimitPerMinute ?? DEFAULT_TUTOR_LIMITS.rateLimitPerMinute;
    this.dailyFreeTierLimit =
      options.dailyFreeTierLimit ?? DEFAULT_TUTOR_LIMITS.dailyFreeTierLimit;
  }

  private pruneIfOversized(): void {
    if (this.buckets.size < MAX_TRACKED_KEYS) {
      return;
    }
    let oldestKey: string | null = null;
    let oldestSeen = Number.POSITIVE_INFINITY;
    for (const [key, bucket] of this.buckets.entries()) {
      if (bucket.lastSeenMs < oldestSeen) {
        oldestSeen = bucket.lastSeenMs;
        oldestKey = key;
      }
    }
    if (oldestKey) {
      this.buckets.delete(oldestKey);
    }
  }

  private getOrCreateBucket(key: string, nowMs: number): TutorRateBucket {
    const today = getUtcDayKey(nowMs);
    let bucket = this.buckets.get(key);
    if (!bucket) {
      this.pruneIfOversized();
      bucket = {
        minuteTimestamps: [],
        dayKey: today,
        dayCount: 0,
        lastSeenMs: nowMs,
      };
      this.buckets.set(key, bucket);
    }

    const cutoff = nowMs - ONE_MINUTE_MS;
    bucket.minuteTimestamps = bucket.minuteTimestamps.filter(
      (ts) => ts > cutoff,
    );

    if (bucket.dayKey !== today) {
      bucket.dayKey = today;
      bucket.dayCount = 0;
    }

    bucket.lastSeenMs = nowMs;
    return bucket;
  }

  peek(key: string): TutorRateLimitCheckResult {
    const nowMs = this.now();
    const bucket = this.getOrCreateBucket(key, nowMs);

    const remainingPerMinute = Math.max(
      0,
      this.rateLimitPerMinute - bucket.minuteTimestamps.length,
    );
    const remainingDaily = Math.max(
      0,
      this.dailyFreeTierLimit - bucket.dayCount,
    );
    const quota: TutorQuotaInfo = {
      remainingPerMinute,
      remainingDaily,
      limitPerMinute: this.rateLimitPerMinute,
      dailyLimit: this.dailyFreeTierLimit,
    };

    if (bucket.dayCount >= this.dailyFreeTierLimit) {
      return {
        allowed: false,
        reason: "daily_free_tier_limit",
        retryAfterMs: msUntilNextUtcDay(nowMs),
        quota: { ...quota, remainingDaily: 0 },
      };
    }

    if (bucket.minuteTimestamps.length >= this.rateLimitPerMinute) {
      const oldest = bucket.minuteTimestamps[0] ?? nowMs;
      return {
        allowed: false,
        reason: "per_minute_limit",
        retryAfterMs: Math.max(1, oldest + ONE_MINUTE_MS - nowMs),
        quota: { ...quota, remainingPerMinute: 0 },
      };
    }

    return {
      allowed: true,
      retryAfterMs: 0,
      quota,
    };
  }

  consume(key: string): TutorRateLimitCheckResult {
    const check = this.peek(key);
    if (!check.allowed) {
      return check;
    }

    const nowMs = this.now();
    const bucket = this.getOrCreateBucket(key, nowMs);
    bucket.minuteTimestamps.push(nowMs);
    bucket.dayCount += 1;

    return {
      allowed: true,
      retryAfterMs: 0,
      quota: {
        remainingPerMinute: Math.max(
          0,
          this.rateLimitPerMinute - bucket.minuteTimestamps.length,
        ),
        remainingDaily: Math.max(0, this.dailyFreeTierLimit - bucket.dayCount),
        limitPerMinute: this.rateLimitPerMinute,
        dailyLimit: this.dailyFreeTierLimit,
      },
    };
  }

  reset(key?: string): void {
    if (key) {
      this.buckets.delete(key);
    } else {
      this.buckets.clear();
    }
  }
}

export function formatRateLimitMessage(
  result: TutorRateLimitCheckResult,
  locale: Locale,
): string {
  const retrySeconds = Math.max(1, Math.ceil(result.retryAfterMs / 1_000));
  if (result.reason === "daily_free_tier_limit") {
    return locale === "es"
      ? `Alcanzaste el límite diario gratuito del tutor (${result.quota.dailyLimit} consultas al día). Puedes seguir usando las pistas progresivas locales de la lección.`
      : `You reached the free-tier daily tutor limit (${result.quota.dailyLimit} questions/day). You can keep using the lesson's local progressive hints.`;
  }
  return locale === "es"
    ? `Has hecho varias consultas seguidas (${result.quota.limitPerMinute}/min). Espera ${retrySeconds} s antes de preguntar de nuevo y revisa tu última pista.`
    : `You sent several requests in a row (${result.quota.limitPerMinute}/min). Wait ${retrySeconds}s before asking again and review your latest clue.`;
}
