import {
  type TutorRequest,
  TutorRequestSchema,
  type UniversalLesson,
} from "@/lib/contracts";
import { buildLocalSocraticFallback } from "./fallback";
import {
  checkTutorInputLimits,
  DEFAULT_TUTOR_LIMITS,
  formatRateLimitMessage,
  type TutorCostLimits,
  TutorRateLimiter,
} from "./limits";
import {
  type TutorClient,
  TutorClientError,
  type TutorErrorBody,
  type TutorResponse,
} from "./types";

export interface BrowserTutorClientOptions {
  endpoint?: string;
  timeoutMs?: number;
  limits?: TutorCostLimits;
  rateLimiter?: TutorRateLimiter;
  fetchImpl?: typeof fetch;
  isOnline?: () => boolean;
}

const CLIENT_RATE_KEY = "browser-session";

/**
 * Browser client for the Socratic tutor:
 * - Validates input and enforces local rate limits before touching the network.
 * - Detects offline mode and falls back cleanly to local Socratic guidance
 *   (`mode: "offline_fallback"`).
 * - Sends code and question to `POST /api/tutor` only when explicitly invoked.
 */
export function createBrowserTutorClient(
  options: BrowserTutorClientOptions = {},
): TutorClient {
  const endpoint = options.endpoint ?? "/api/tutor";
  const limits = options.limits ?? DEFAULT_TUTOR_LIMITS;
  const timeoutMs =
    options.timeoutMs ?? Math.max(limits.providerTimeoutMs + 3_000, 48_000);
  const rateLimiter =
    options.rateLimiter ??
    new TutorRateLimiter({
      rateLimitPerMinute: limits.rateLimitPerMinute,
      dailyFreeTierLimit: limits.dailyFreeTierLimit,
    });
  const isOnline =
    options.isOnline ??
    (() =>
      typeof navigator === "undefined" ? true : navigator.onLine !== false);

  return {
    async ask(
      rawRequest: TutorRequest,
      lesson?: UniversalLesson,
    ): Promise<TutorResponse> {
      const parsed = TutorRequestSchema.safeParse(rawRequest);
      if (!parsed.success) {
        throw new TutorClientError({
          message:
            rawRequest.locale === "es"
              ? "Revisa tu pregunta antes de enviarla al tutor."
              : "Check your question before sending it to the tutor.",
          code: "validation_error",
          httpStatus: 400,
        });
      }

      const request = parsed.data;
      const inputCheck = checkTutorInputLimits(request, limits);
      if (!inputCheck.ok) {
        throw new TutorClientError({
          message:
            inputCheck.reason ??
            (request.locale === "es"
              ? "Tu consulta supera el límite permitido."
              : "Your request exceeds the allowed tutor limit."),
          code: "input_limit_exceeded",
          httpStatus: 400,
        });
      }

      const localRate = rateLimiter.consume(CLIENT_RATE_KEY);
      if (!localRate.allowed) {
        throw new TutorClientError({
          message: formatRateLimitMessage(localRate, request.locale),
          code: "rate_limited",
          httpStatus: 429,
          retryAfterMs: localRate.retryAfterMs,
          quota: localRate.quota,
        });
      }

      if (!isOnline()) {
        return buildLocalSocraticFallback({
          request,
          lesson,
          deliveryMode: "offline_fallback",
          fallbackReason: "client_offline",
          quota: localRate.quota,
        });
      }

      const fetchFn = options.fetchImpl ?? globalThis.fetch;
      const controller = new AbortController();
      const timeoutHandle = setTimeout(() => {
        controller.abort();
      }, timeoutMs);

      try {
        const response = await fetchFn(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(request),
          signal: controller.signal,
        });

        if (response.ok) {
          return (await response.json()) as TutorResponse;
        }

        // Surface explicit 4xx validation / rate-limit errors honestly
        if (response.status >= 400 && response.status < 500) {
          let errorBody: Partial<TutorErrorBody> | null = null;
          try {
            errorBody = (await response.json()) as Partial<TutorErrorBody>;
          } catch {
            errorBody = null;
          }

          throw new TutorClientError({
            message:
              errorBody?.error ??
              (request.locale === "es"
                ? "No se pudo procesar tu consulta al tutor."
                : "Could not process your tutor request."),
            code: errorBody?.code ?? "validation_error",
            httpStatus: response.status,
            retryAfterMs: errorBody?.retryAfterMs,
            quota: errorBody?.quota,
          });
        }

        // 5xx: fall back honestly to local Socratic clues
        return buildLocalSocraticFallback({
          request,
          lesson,
          deliveryMode: "offline_fallback",
          fallbackReason: "network_error",
          quota: localRate.quota,
        });
      } catch (err) {
        if (err instanceof TutorClientError) {
          throw err;
        }
        return buildLocalSocraticFallback({
          request,
          lesson,
          deliveryMode: "offline_fallback",
          fallbackReason: isOnline() ? "network_error" : "client_offline",
          quota: localRate.quota,
        });
      } finally {
        clearTimeout(timeoutHandle);
      }
    },
  };
}
