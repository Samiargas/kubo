import { ExecutionResultSchema, type LocalizedText } from "@/lib/contracts";
import {
  computeExecutionCacheHash,
  type ExecutionCacheKeyInput,
  ExecutionResultCache,
} from "./cache";
import type {
  LanguagePackManifest,
  LanguagePackRunnerKind,
  PackResourceLimits,
} from "./pack-schema";
import { LocalExecutionRateLimiter } from "./rate-limiter";
import {
  getDefaultLanguagePackRegistry,
  type LanguagePackRegistry,
} from "./registry";
import { RemoteSandboxRunner } from "./remote-sandbox";
import { HtmlCssPreviewRunner } from "./runners/html-css-preview";
import { JavaScriptWorkerRunner } from "./runners/javascript-worker-runner";
import { LogicOnlyRunner } from "./runners/logic-only-runner";
import { PythonPyodideRunner } from "./runners/python-pyodide-runner";
import { SqlWasmRunner } from "./runners/sql-wasm-runner";
import type {
  EngineExecutionResponse,
  ExecutionRequest,
  LanguageRunner,
} from "./types";

export interface ExecutionEngineOptions {
  registry?: LanguagePackRegistry;
  cache?: ExecutionResultCache;
  rateLimiter?: LocalExecutionRateLimiter;
  runners?: Partial<Record<LanguagePackRunnerKind, LanguageRunner>>;
  now?: () => number;
}

function clampLimits(
  base: PackResourceLimits,
  overrides?: ExecutionRequest["limitOverrides"],
): PackResourceLimits {
  if (!overrides) {
    return base;
  }

  return {
    ...base,
    timeout_ms:
      overrides.timeout_ms !== undefined
        ? Math.min(base.timeout_ms, Math.max(1, overrides.timeout_ms))
        : base.timeout_ms,
    source_max_kb:
      overrides.source_max_kb !== undefined
        ? Math.min(base.source_max_kb, Math.max(1, overrides.source_max_kb))
        : base.source_max_kb,
    stdout_max_kb:
      overrides.stdout_max_kb !== undefined
        ? Math.min(base.stdout_max_kb, Math.max(1, overrides.stdout_max_kb))
        : base.stdout_max_kb,
    stderr_max_kb:
      overrides.stderr_max_kb !== undefined
        ? Math.min(base.stderr_max_kb, Math.max(1, overrides.stderr_max_kb))
        : base.stderr_max_kb,
  };
}

export class ExecutionEngine {
  readonly registry: LanguagePackRegistry;
  readonly cache: ExecutionResultCache;
  readonly rateLimiter: LocalExecutionRateLimiter;

  private readonly runners = new Map<LanguagePackRunnerKind, LanguageRunner>();
  private readonly now: () => number;

  constructor(options: ExecutionEngineOptions = {}) {
    this.now = options.now ?? (() => Date.now());
    this.registry = options.registry ?? getDefaultLanguagePackRegistry();
    this.cache = options.cache ?? new ExecutionResultCache({ now: this.now });
    this.rateLimiter =
      options.rateLimiter ?? new LocalExecutionRateLimiter({ now: this.now });

    const defaults: LanguageRunner[] = [
      options.runners?.js_worker ??
        new JavaScriptWorkerRunner({ now: this.now }),
      options.runners?.html_css_iframe ??
        new HtmlCssPreviewRunner({ now: this.now }),
      options.runners?.pyodide_lazy ??
        new PythonPyodideRunner({ now: this.now }),
      options.runners?.sqlite_wasm ?? new SqlWasmRunner({ now: this.now }),
      options.runners?.remote_json_stdio_v1 ??
        new RemoteSandboxRunner({ now: this.now }),
      options.runners?.logic_only ?? new LogicOnlyRunner({ now: this.now }),
    ];

    for (const runner of defaults) {
      this.runners.set(runner.runnerKind, runner);
    }
  }

  registerRunner(runner: LanguageRunner): void {
    this.runners.set(runner.runnerKind, runner);
  }

  getRunner<T extends LanguageRunner = LanguageRunner>(
    kind: LanguagePackRunnerKind,
  ): T | undefined {
    return this.runners.get(kind) as T | undefined;
  }

  getPack(languageId: string): LanguagePackManifest | undefined {
    return this.registry.getByLanguageId(languageId);
  }

  listPacks(): LanguagePackManifest[] {
    return this.registry.listAll();
  }

  async execute(request: ExecutionRequest): Promise<EngineExecutionResponse> {
    const pack = this.registry.getByLanguageId(request.language_id);
    if (!pack) {
      throw new Error(
        `Unknown language pack "${request.language_id}". Register it in LanguagePackRegistry first.`,
      );
    }

    const lessonId = request.lesson_id ?? "scratchpad";
    const cacheKeyInput: ExecutionCacheKeyInput = {
      language_id: pack.language_id,
      version: pack.version,
      code: request.code,
      lesson_id: lessonId,
    };
    const cacheKey = computeExecutionCacheHash(cacheKeyInput);

    // 1. Check hash cache before consuming rate limit
    if (!request.bypassCache) {
      const cached = this.cache.get(cacheKeyInput);
      if (cached) {
        return {
          result: cached.result,
          language_id: pack.language_id,
          packVersion: pack.version,
          packStatus: pack.status,
          cacheHit: true,
          cacheKey,
          rateLimited: false,
          preview: cached.preview,
          cacheable: true,
        };
      }
    }

    // 2. Enforce local rate limit (per-minute + daily free tier)
    const rateCheck = this.rateLimiter.consume(pack.language_id, pack.limits);
    if (!rateCheck.allowed) {
      const retrySec = Math.max(1, Math.ceil(rateCheck.retryAfterMs / 1000));
      const notice: LocalizedText =
        rateCheck.reason === "daily_free_tier_limit"
          ? {
              es: `Has alcanzado el límite diario gratuito (${pack.limits.daily_runs_free_tier} ejecuciones) para ${pack.name.es}.`,
              en: `You have reached the daily free-tier limit (${pack.limits.daily_runs_free_tier} runs) for ${pack.name.en}.`,
            }
          : {
              es: `Límite de velocidad alcanzado (${pack.limits.rate_limit_per_min}/min) para ${pack.name.es}. Intenta de nuevo en ${retrySec}s.`,
              en: `Rate limit reached (${pack.limits.rate_limit_per_min}/min) for ${pack.name.en}. Try again in ${retrySec}s.`,
            };

      const result = ExecutionResultSchema.parse({
        status: "runtime_error",
        stdout: "",
        stderr: `${notice.es} / ${notice.en}`,
        exitCode: null,
        durationMs: 0,
        truncated: false,
        testResults: [],
        passedTests: 0,
        totalTests: request.testCases?.length ?? 0,
        executedAt: new Date(this.now()).toISOString(),
      });

      return {
        result,
        language_id: pack.language_id,
        packVersion: pack.version,
        packStatus: pack.status,
        cacheHit: false,
        cacheKey,
        rateLimited: true,
        retryAfterMs: rateCheck.retryAfterMs,
        honestNotice: notice,
        cacheable: false,
      };
    }

    // 3. Resolve runner and execute within clamped pack limits
    const runner = this.runners.get(pack.runner);
    if (!runner) {
      throw new Error(
        `No runner registered for runner kind "${pack.runner}" (language "${pack.language_id}").`,
      );
    }

    const effectiveLimits = clampLimits(pack.limits, request.limitOverrides);
    const runnerOutput = await runner.execute({
      pack,
      code: request.code,
      lessonId,
      stdin: request.stdin ?? "",
      css: request.css,
      testCases: request.testCases ?? [],
      limits: effectiveLimits,
    });

    if (runnerOutput.cacheable && !request.bypassCache) {
      this.cache.set(cacheKeyInput, {
        result: runnerOutput.result,
        preview: runnerOutput.preview,
      });
    }

    return {
      result: runnerOutput.result,
      language_id: pack.language_id,
      packVersion: pack.version,
      packStatus: pack.status,
      cacheHit: false,
      cacheKey,
      rateLimited: false,
      honestNotice: runnerOutput.honestNotice,
      preview: runnerOutput.preview,
      cacheable: runnerOutput.cacheable,
    };
  }
}

export function createExecutionEngine(
  options?: ExecutionEngineOptions,
): ExecutionEngine {
  return new ExecutionEngine(options);
}
