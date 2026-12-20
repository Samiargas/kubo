import type {
  Locale,
  TutorConversationMessage,
  TutorRequest,
  TutorRequestInput,
  UniversalAdapterLanguage,
  UniversalLesson,
} from "@/lib/contracts";

export type {
  Locale,
  TutorConversationMessage,
  TutorRequest,
  TutorRequestInput,
  UniversalAdapterLanguage,
};

/**
 * Honest delivery mode reported by the tutor service and UI.
 * - `ai_provider`: answered by a configured server-side LLM provider.
 * - `provider_unavailable`: server responded with local Socratic fallback because
 *   no API key is configured, or the upstream provider failed/timed out.
 * - `offline_fallback`: browser generated local Socratic guidance while offline
 *   or when `/api/tutor` was unreachable.
 */
export type TutorDeliveryMode =
  | "ai_provider"
  | "provider_unavailable"
  | "offline_fallback";

export type TutorFallbackReason =
  | "no_api_key"
  | "provider_error"
  | "provider_timeout"
  | "client_offline"
  | "network_error";

export type TutorHintLevel = 1 | 2 | 3;

export interface TutorQuotaInfo {
  remainingPerMinute: number;
  remainingDaily: number;
  limitPerMinute: number;
  dailyLimit: number;
}

export interface TutorResponse {
  message: string;
  hintLevelUsed: number;
  mode: TutorDeliveryMode;
  fallbackReason?: TutorFallbackReason;
  provider?: string;
  notice?: string;
  truncatedCode?: boolean;
  quota?: TutorQuotaInfo;
  generatedAt: string;
}

export type TutorErrorCode =
  | "invalid_json"
  | "validation_error"
  | "input_limit_exceeded"
  | "rate_limited"
  | "internal_error";

export interface TutorValidationIssue {
  path: string;
  message: string;
}

export interface TutorErrorBody {
  error: string;
  code: TutorErrorCode;
  retryAfterMs?: number;
  issues?: TutorValidationIssue[];
  quota?: TutorQuotaInfo;
}

export interface TutorClient {
  ask(request: TutorRequest, lesson?: UniversalLesson): Promise<TutorResponse>;
}

export class TutorClientError extends Error {
  readonly code: TutorErrorCode;
  readonly httpStatus: number;
  readonly retryAfterMs?: number;
  readonly quota?: TutorQuotaInfo;

  constructor(params: {
    message: string;
    code: TutorErrorCode;
    httpStatus: number;
    retryAfterMs?: number;
    quota?: TutorQuotaInfo;
  }) {
    super(params.message);
    this.name = "TutorClientError";
    this.code = params.code;
    this.httpStatus = params.httpStatus;
    this.retryAfterMs = params.retryAfterMs;
    this.quota = params.quota;
  }
}
