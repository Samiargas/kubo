import type { PackResourceLimits } from "./pack-schema";

export type RateLimitViolationReason =
  | "per_minute_limit"
  | "daily_free_tier_limit";

export interface RateLimitCheckResult {
  allowed: boolean;
  reason?: RateLimitViolationReason;
  retryAfterMs: number;
  remainingPerMinute: number;
  remainingDaily: number;
  limitPerMinute: number;
  dailyLimit: number;
}

interface BucketState {
  minuteTimestamps: number[];
  dayKey: string;
  dayCount: number;
}

const ONE_MINUTE_MS = 60_000;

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

export interface LocalExecutionRateLimiterOptions {
  now?: () => number;
}

/**
 * Local sliding-window rate limiter enforcing each pack's `rate_limit_per_min`
 * and `daily_runs_free_tier` quotas before spawning local or remote executions.
 */
export class LocalExecutionRateLimiter {
  private readonly now: () => number;
  private readonly buckets = new Map<string, BucketState>();

  constructor(options: LocalExecutionRateLimiterOptions = {}) {
    this.now = options.now ?? (() => Date.now());
  }

  private getOrCreateBucket(languageId: string, nowMs: number): BucketState {
    const today = getUtcDayKey(nowMs);
    let bucket = this.buckets.get(languageId);
    if (!bucket) {
      bucket = {
        minuteTimestamps: [],
        dayKey: today,
        dayCount: 0,
      };
      this.buckets.set(languageId, bucket);
    }

    // Prune rolling 60s window
    const cutoff = nowMs - ONE_MINUTE_MS;
    bucket.minuteTimestamps = bucket.minuteTimestamps.filter(
      (ts) => ts > cutoff,
    );

    // Reset UTC daily counter on day boundary
    if (bucket.dayKey !== today) {
      bucket.dayKey = today;
      bucket.dayCount = 0;
    }

    return bucket;
  }

  peek(
    languageId: string,
    limits: Pick<
      PackResourceLimits,
      "rate_limit_per_min" | "daily_runs_free_tier"
    >,
  ): RateLimitCheckResult {
    const nowMs = this.now();
    const bucket = this.getOrCreateBucket(languageId, nowMs);

    const remainingPerMinute = Math.max(
      0,
      limits.rate_limit_per_min - bucket.minuteTimestamps.length,
    );
    const remainingDaily = Math.max(
      0,
      limits.daily_runs_free_tier - bucket.dayCount,
    );

    if (bucket.dayCount >= limits.daily_runs_free_tier) {
      return {
        allowed: false,
        reason: "daily_free_tier_limit",
        retryAfterMs: msUntilNextUtcDay(nowMs),
        remainingPerMinute,
        remainingDaily: 0,
        limitPerMinute: limits.rate_limit_per_min,
        dailyLimit: limits.daily_runs_free_tier,
      };
    }

    if (bucket.minuteTimestamps.length >= limits.rate_limit_per_min) {
      const oldest = bucket.minuteTimestamps[0] ?? nowMs;
      const retryAfterMs = Math.max(1, oldest + ONE_MINUTE_MS - nowMs);
      return {
        allowed: false,
        reason: "per_minute_limit",
        retryAfterMs,
        remainingPerMinute: 0,
        remainingDaily,
        limitPerMinute: limits.rate_limit_per_min,
        dailyLimit: limits.daily_runs_free_tier,
      };
    }

    return {
      allowed: true,
      retryAfterMs: 0,
      remainingPerMinute,
      remainingDaily,
      limitPerMinute: limits.rate_limit_per_min,
      dailyLimit: limits.daily_runs_free_tier,
    };
  }

  consume(
    languageId: string,
    limits: Pick<
      PackResourceLimits,
      "rate_limit_per_min" | "daily_runs_free_tier"
    >,
  ): RateLimitCheckResult {
    const check = this.peek(languageId, limits);
    if (!check.allowed) {
      return check;
    }

    const nowMs = this.now();
    const bucket = this.getOrCreateBucket(languageId, nowMs);
    bucket.minuteTimestamps.push(nowMs);
    bucket.dayCount += 1;

    return {
      allowed: true,
      retryAfterMs: 0,
      remainingPerMinute: Math.max(
        0,
        limits.rate_limit_per_min - bucket.minuteTimestamps.length,
      ),
      remainingDaily: Math.max(0, limits.daily_runs_free_tier - bucket.dayCount),
      limitPerMinute: limits.rate_limit_per_min,
      dailyLimit: limits.daily_runs_free_tier,
    };
  }

  reset(languageId?: string): void {
    if (languageId) {
      this.buckets.delete(languageId);
    } else {
      this.buckets.clear();
    }
  }
}
