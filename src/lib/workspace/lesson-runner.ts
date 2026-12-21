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
  type PyodideLoadProgress,
  type PythonPyodideRunner,
  type RunnerExecutionOutput,
  validateSourceSize,
} from "@/lib/execution";

export interface LessonRunResponse {
  result: ExecutionResult;
  pack: LanguagePackManifest;
  cacheHit: boolean;
  rateLimited: boolean;
  retryAfterMs?: number;
  honestNotice?: LocalizedText;
  runtimeProgress?: PyodideLoadProgress;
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

export function getWorkspacePyodideRunner(
  engine?: ExecutionEngine,
): PythonPyodideRunner | undefined {
  const target = engine ?? getWorkspaceExecutionEngine();
  return target.getRunner<PythonPyodideRunner>("pyodide_lazy");
}

function buildPreRunNoticeResponse(params: {
  pack: LanguagePackManifest;
  totalTests: number;
  notice: LocalizedText;
  status: ExecutionResult["status"];
  exitCode: number | null;
  runtimeProgress?: PyodideLoadProgress;
  rateLimited?: boolean;
  retryAfterMs?: number;
}): LessonRunResponse {
  return {
    result: ExecutionResultSchema.parse({
      status: params.status,
      stdout: "",
      stderr:
        params.status === "compile_error"
          ? params.notice.es
          : `${params.notice.es} / ${params.notice.en}`,
      exitCode: params.exitCode,
      durationMs: 0,
      truncated: false,
      testResults: [],
      passedTests: 0,
      totalTests: params.totalTests,
      executedAt: new Date().toISOString(),
    }),
    pack: params.pack,
    cacheHit: false,
    rateLimited: params.rateLimited ?? false,
    retryAfterMs: params.retryAfterMs,
    honestNotice: params.status === "compile_error" ? undefined : params.notice,
    runtimeProgress: params.runtimeProgress,
    testLogs: {},
  };
}

/**
 * Executes a universal lesson for the selected adapter language.
 *
 * - For `javascript` (`local_instant`) and `python` (`local_on_demand` with
 *   Pyodide): validates `source_max_kb`, checks SHA-256 hash cache, lazily
 *   loads Pyodide on first Python run, consumes 1 rate-limit token for the
 *   entire test suite, and executes every `TestCase` with `tc.input` as `stdin`.
 * - For `rust` (`server_sandbox`): delegates honestly to `ExecutionEngine` so
 *   status/notices remain truthful.
 */
export async function executeUniversalLesson(params: {
  lesson: UniversalLesson;
  language: UniversalAdapterLanguage;
  code: string;
  customStdin?: string;
  bypassCache?: boolean;
  engine?: ExecutionEngine;
  onRuntimeProgress?: (progress: PyodideLoadProgress) => void;
}): Promise<LessonRunResponse> {
  const engine = params.engine ?? getWorkspaceExecutionEngine();
  const pack = engine.getPack(params.language);

  if (!pack) {
    throw new Error(`Language pack "${params.language}" is not registered.`);
  }

  const isLocalSuiteRunner =
    (pack.runner === "js_worker" || pack.runner === "pyodide_lazy") &&
    pack.honest_metadata.ready_for_execution;

  // Non-local-runnable packs (e.g. Rust remote sandbox) delegate directly to engine
  if (!isLocalSuiteRunner) {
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

  // Validate source_max_kb BEFORE triggering any Pyodide download or consuming quota
  const sizeCheck = validateSourceSize(params.code, pack.limits.source_max_kb);
  if (!sizeCheck.valid) {
    const message = sizeCheck.message ?? "Source code exceeds limit.";
    return buildPreRunNoticeResponse({
      pack,
      totalTests:
        params.customStdin !== undefined ? 0 : params.lesson.testCases.length,
      status: "compile_error",
      exitCode: 1,
      notice: { es: message, en: message },
    });
  }

  const pyRunner =
    pack.runner === "pyodide_lazy"
      ? getWorkspacePyodideRunner(engine)
      : undefined;

  if (pack.runner === "pyodide_lazy" && !pyRunner) {
    throw new Error("PythonPyodideRunner is not registered.");
  }

  // Custom stdin quick run (no test suite)
  if (params.customStdin !== undefined) {
    if (pyRunner && !pyRunner.isReady()) {
      const loadState = await pyRunner.prepare({
        confirmDownload: true,
        onProgress: params.onRuntimeProgress,
      });
      if (loadState.stage !== "ready") {
        return buildPreRunNoticeResponse({
          pack,
          totalTests: 0,
          status: "runtime_error",
          exitCode: null,
          notice: loadState.message,
          runtimeProgress: loadState,
        });
      }
    }

    const response = await engine.execute({
      language_id: params.language,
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

  // Full test-suite run for JavaScript / Python in isolated Web Workers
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

  // Lazy-load Pyodide before consuming a rate-limit token so offline first-load
  // attempts never burn the user's quota.
  if (pyRunner && !pyRunner.isReady()) {
    const loadState = await pyRunner.prepare({
      confirmDownload: true,
      onProgress: params.onRuntimeProgress,
    });
    if (loadState.stage !== "ready") {
      return buildPreRunNoticeResponse({
        pack,
        totalTests: params.lesson.testCases.length,
        status: "runtime_error",
        exitCode: null,
        notice: loadState.message,
        runtimeProgress: loadState,
      });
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

    return buildPreRunNoticeResponse({
      pack,
      totalTests: params.lesson.testCases.length,
      status: "runtime_error",
      exitCode: null,
      notice,
      rateLimited: true,
      retryAfterMs: rateCheck.retryAfterMs,
    });
  }

  const jsRunner =
    pack.runner === "js_worker"
      ? engine.getRunner<JavaScriptWorkerRunner>("js_worker")
      : undefined;

  if (pack.runner === "js_worker" && !jsRunner) {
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
  let allCacheable = true;
  let lastHonestNotice: LocalizedText | undefined;

  for (const tc of params.lesson.testCases) {
    const context = {
      pack,
      limits: pack.limits,
      lessonId: params.lesson.id,
      code: params.code,
      stdin: tc.input,
      testCases: [tc],
      overrideTimeoutMs: effectiveTimeoutMs,
    };

    const runOutput: RunnerExecutionOutput = jsRunner
      ? await jsRunner.executeWithContext(context)
      : await pyRunner!.execute(context);

    if (!runOutput.cacheable) {
      allCacheable = false;
    }
    if (runOutput.honestNotice) {
      lastHonestNotice = runOutput.honestNotice;
    }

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

    // Stop early on compile error, timeout, or non-cacheable runtime failure
    if (
      single.status === "compile_error" ||
      single.status === "timeout" ||
      !runOutput.cacheable
    ) {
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

  if (!params.bypassCache && allCacheable) {
    // Ensure hash is computed identically and stored in engine cache
    computeExecutionCacheHash(cacheKeyInput);
    engine.cache.set(cacheKeyInput, { result: finalResult });
  }

  return {
    result: finalResult,
    pack,
    cacheHit: false,
    rateLimited: false,
    honestNotice: lastHonestNotice,
    testLogs,
  };
}
