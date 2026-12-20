import type {
  ExecutionLimits,
  ExecutionResult,
  LocalizedText,
  TestCase,
} from "@/lib/contracts";
import type {
  LanguagePackManifest,
  LanguagePackRunnerKind,
  LanguagePackStatus,
  PackResourceLimits,
} from "./pack-schema";

/**
 * Legacy/core interface preserved for backwards compatibility with Phase 1.
 */
export interface CodeRunner {
  readonly runtime: string;
  execute(params: {
    code: string;
    testCases: TestCase[];
    limits: ExecutionLimits;
  }): Promise<ExecutionResult>;
}

export interface ExecutionPreviewMetadata {
  kind: "html_css_iframe";
  srcDoc: string;
  sandbox: "allow-scripts";
  csp: string;
  referrerPolicy: "no-referrer";
  allow: "";
  warnings: string[];
}

export interface ExecutionRequest {
  language_id: string;
  code: string;
  lesson_id?: string;
  stdin?: string;
  css?: string;
  testCases?: TestCase[];
  /**
   * Optional tighter override for runtime limits (never allowed to exceed
   * pack security ceilings, except explicit test overrides when configured).
   */
  limitOverrides?: Partial<
    Pick<
      PackResourceLimits,
      "timeout_ms" | "source_max_kb" | "stdout_max_kb" | "stderr_max_kb"
    >
  >;
  bypassCache?: boolean;
}

export interface EngineExecutionResponse {
  result: ExecutionResult;
  language_id: string;
  packVersion: string;
  packStatus: LanguagePackStatus;
  cacheHit: boolean;
  cacheKey: string;
  rateLimited: boolean;
  retryAfterMs?: number;
  honestNotice?: LocalizedText;
  preview?: ExecutionPreviewMetadata;
  /**
   * Indicates whether this response is deterministic enough to be stored in the
   * hash cache (false for rate limits or disconnected remote/lazy runners).
   */
  cacheable: boolean;
}

export interface RunnerExecutionContext {
  pack: LanguagePackManifest;
  code: string;
  lessonId: string;
  stdin: string;
  css?: string;
  testCases: TestCase[];
  limits: PackResourceLimits;
  /**
   * Optional byte-level caps used by tests or callers that need tighter bounds
   * than KB granularity.
   */
  overrideStdoutMaxBytes?: number;
  overrideStderrMaxBytes?: number;
  overrideTimeoutMs?: number;
}

export interface RunnerExecutionOutput {
  result: ExecutionResult;
  cacheable: boolean;
  honestNotice?: LocalizedText;
  preview?: ExecutionPreviewMetadata;
}

export interface LanguageRunner {
  readonly runnerKind: LanguagePackRunnerKind;
  execute(context: RunnerExecutionContext): Promise<RunnerExecutionOutput>;
}
