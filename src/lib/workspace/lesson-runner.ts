import {
  type ExecutionResult,
  ExecutionResultSchema,
  type LocalizedText,
  type TestCaseResult,
  type UniversalAdapterLanguage,
  type UniversalLesson,
} from "@/lib/contracts";
import {
  computeExecutionCacheHash,
  createExecutionEngine,
  type EngineExecutionResponse,
  type ExecutionEngine,
  type JavaScriptWorkerRunner,
  type LanguagePackManifest,
} from "@/lib/execution";

export interface LessonRunResponse {
  result: ExecutionResult;
  pack: LanguagePackManifest;
  cacheHit: boolean;
  rateLimited: boolean;
  retryAfterMs?: number;
  honestNotice?: LocalizedText;
  /**
   * Per-test stdout/stderr map keyed by `testCase.id` so the UI can inspect
   * each test case cleanly.
   */
  testLogs: Record<string, { stdout: string; stderr: string }>;
}

let sharedEngine: ExecutionEngine | null = null;

export function getWorkspaceExecutionEngine(): ExecutionEngine {
  if (!sharedEngine) {
    sharedEngine = createExecutionEngine();
  }
  return sharedEngine;
}

/**
 * Executes a universal lesson for the selected adapter language.
 *
 * - For `javascript` (`local_instant`): checks SHA-256 hash cache and consumes
 *   1 rate-limit token for the entire test suite, then executes every `TestCase`
 *   in its own isolated Web Worker with `tc.input` as `stdin`.
 * - For `python` (`local_on_demand`) and `rust` (`server_sandbox`): delegates
 *   honestly to `ExecutionEngine` so status/notices remain truthful.
 */
export async function executeUniversalLesson(params: {
  lesson: UniversalLesson;
  language: UniversalAdapterLanguage;
  code: string;
  customStdin?: string;
  bypassCache?: boolean;
  engine?: ExecutionEngine;
}): Promise<LessonRunResponse> {
  const engine = params.engine ?? getWorkspaceExecutionEngine();
  const pack = engine.getPack(params.language);

  if (!pack) {
    throw new Error(`Language pack "${params.language}" is not registered.`);
  }

  // Non-local-instant packs (Python lazy / Rust remote) delegate directly to engine
  if (pack.runner !== "js_worker") {
    const response: EngineExecutionResponse = await engine.execute({
      language_id: params.language,
      code: params.code,
      lesson_id: params.lesson.id,
      stdin: params.customStdin ?? params.lesson.testCases[0]?.input ?? "",
      testCases: params.lesson.testCases,
      bypassCache: params.bypassCache,
    });

    return {
      result: response.result,
      pack,
      cacheHit: response.cacheHit,
      rateLimited: response.rateLimited,
      retryAfterMs: response.retryAfterMs,
      honestNotice: response.honestNotice ?? pack.honest_metadata.notice,
      testLogs: {},
    };
  }

  // Custom stdin quick run (no test suite)
  if (params.customStdin !== undefined) {
    const response = await engine.execute({
      language_id: "javascript",
      code: params.code,
      lesson_id: `${params.lesson.id}::custom::${params.customStdin}`,
      stdin: params.customStdin,
      testCases: [],
      limitOverrides: params.lesson.executionLimits
        ? { timeout_ms: params.lesson.executionLimits.timeoutMs }
        : undefined,
      bypassCache: params.bypassCache,
    });

    return {
      result: response.result,
      pack,
      cacheHit: response.cacheHit,
      rateLimited: response.rateLimited,
      retryAfterMs: response.retryAfterMs,
      honestNotice: response.honestNotice,
      testLogs: {},
    };
  }

  // Full test-suite run for JavaScript in isolated Web Workers
  const cacheKeyInput = {
    language_id: pack.language_id,
    version: pack.version,
    code: params.code,
    lesson_id: `${params.lesson.id}::suite`,
  };

  if (!params.bypassCache) {
    const cached = engine.cache.get(cacheKeyInput);
    if (cached) {
      const testLogs: Record<string, { stdout: string; stderr: string }> = {};
      for (const tc of cached.result.testResults) {
        testLogs[tc.testCaseId] = {
          stdout: tc.actualOutput,
          stderr: tc.error ?? "",
        };
      }
      return {
        result: cached.result,
        pack,
        cacheHit: true,
        rateLimited: false,
        testLogs,
      };
    }
  }

  // Consume 1 rate-limit token for the whole test suite
  const rateCheck = engine.rateLimiter.consume(pack.language_id, pack.limits);
  if (!rateCheck.allowed) {
    const retrySec = Math.max(1, Math.ceil(rateCheck.retryAfterMs / 1000));
    const notice: LocalizedText =
      rateCheck.reason === "daily_free_tier_limit"
        ? {
            es: `Has alcanzado el límite diario gratuito (${pack.limits.daily_runs_free_tier} ejecuciones) para ${pack.name.es}.`,
            en: `You have reached the daily free-tier limit (${pack.limits.daily_runs_free_tier} runs) for ${pack.name.en}.`,
          }
        : {
            es: `Límite de velocidad alcanzado (${pack.limits.rate_limit_per_min}/min). Intenta de nuevo en ${retrySec}s.`,
            en: `Rate limit reached (${pack.limits.rate_limit_per_min}/min). Try again in ${retrySec}s.`,
          };

    const result = ExecutionResultSchema.parse({
      status: "runtime_error",
      stdout: "",
      stderr: notice.es,
      exitCode: null,
      durationMs: 0,
      truncated: false,
      testResults: [],
      passedTests: 0,
      totalTests: params.lesson.testCases.length,
      executedAt: new Date().toISOString(),
    });

    return {
      result,
      pack,
      cacheHit: false,
      rateLimited: true,
      retryAfterMs: rateCheck.retryAfterMs,
      honestNotice: notice,
      testLogs: {},
    };
  }

  const jsRunner = engine.getRunner<JavaScriptWorkerRunner>("js_worker");
  if (!jsRunner) {
    throw new Error("JavaScriptWorkerRunner is not registered.");
  }

  const effectiveTimeoutMs = params.lesson.executionLimits
    ? Math.min(pack.limits.timeout_ms, params.lesson.executionLimits.timeoutMs)
    : pack.limits.timeout_ms;

  const aggregatedTestResults: TestCaseResult[] = [];
  const testLogs: Record<string, { stdout: string; stderr: string }> = {};
  const stdoutLines: string[] = [];
  const stderrLines: string[] = [];

  let totalDurationMs = 0;
  let anyTruncated = false;
  let fatalStatus: ExecutionResult["status"] | null = null;
  let lastExitCode: number | null = 0;

  for (const tc of params.lesson.testCases) {
    const runOutput = await jsRunner.executeWithContext({
      pack,
      limits: pack.limits,
      lessonId: params.lesson.id,
      code: params.code,
      stdin: tc.input,
      testCases: [tc],
      overrideTimeoutMs: effectiveTimeoutMs,
    });

    const single = runOutput.result;
    totalDurationMs += single.durationMs;
    if (single.truncated) {
      anyTruncated = true;
    }

    const tcResult = single.testResults[0] ?? {
      testCaseId: tc.id,
      passed: false,
      actualOutput: single.stdout,
      expectedOutput: tc.hidden ? undefined : tc.expectedOutput,
      error: single.stderr || undefined,
      durationMs: single.durationMs,
    };

    const enrichedResult: TestCaseResult = {
      ...tcResult,
      error: single.stderr ? single.stderr.trim() : tcResult.error,
    };

    aggregatedTestResults.push(enrichedResult);
    testLogs[tc.id] = {
      stdout: single.stdout,
      stderr: single.stderr,
    };

    if (!tc.hidden && single.stdout.trim()) {
      stdoutLines.push(`[${tc.name.es}] ${single.stdout.trim()}`);
    }
    if (single.stderr.trim()) {
      stderrLines.push(single.stderr.trim());
    }

    // Stop early on compile error or timeout to avoid repeating identical failures
    if (single.status === "compile_error" || single.status === "timeout") {
      fatalStatus = single.status;
      lastExitCode = single.exitCode;
      break;
    }

    if (single.status === "runtime_error" && fatalStatus === null) {
      fatalStatus = "runtime_error";
      lastExitCode = single.exitCode;
    }
  }

  const passedTests = aggregatedTestResults.filter((r) => r.passed).length;
  const totalTests = params.lesson.testCases.length;

  let finalStatus: ExecutionResult["status"];
  if (fatalStatus) {
    finalStatus = fatalStatus;
  } else if (passedTests === totalTests && totalTests > 0) {
    finalStatus = "passed";
  } else {
    finalStatus = "failed";
  }

  // Deduplicate identical stderr lines across test cases
  const uniqueStderr = Array.from(new Set(stderrLines)).join("\n");

  const finalResult = ExecutionResultSchema.parse({
    status: finalStatus,
    stdout: stdoutLines.join("\n"),
    stderr: uniqueStderr,
    exitCode: lastExitCode,
    durationMs: totalDurationMs,
    truncated: anyTruncated,
    testResults: aggregatedTestResults,
    passedTests,
    totalTests,
    executedAt: new Date().toISOString(),
  });

  if (!params.bypassCache) {
    // Ensure hash is computed identically and stored in engine cache
    computeExecutionCacheHash(cacheKeyInput);
    engine.cache.set(cacheKeyInput, { result: finalResult });
  }

  return {
    result: finalResult,
    pack,
    cacheHit: false,
    rateLimited: false,
    testLogs,
  };
}
