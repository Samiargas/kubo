import { ExecutionResultSchema, type LocalizedText } from "@/lib/contracts";
import {
  evaluateTestCases,
  truncateOutputByBytes,
  validateSourceSize,
} from "../guards";
import type {
  LanguageRunner,
  RunnerExecutionContext,
  RunnerExecutionOutput,
} from "../types";

export const PYODIDE_ESTIMATED_DOWNLOAD_MB = 14;
export const PYODIDE_ESTIMATED_DOWNLOAD_BYTES =
  PYODIDE_ESTIMATED_DOWNLOAD_MB * 1024 * 1024;

export type PyodideLoadStage =
  | "idle"
  | "consent_required"
  | "downloading"
  | "initializing"
  | "ready"
  | "unavailable"
  | "error";

export interface PyodideLoadProgress {
  stage: PyodideLoadStage;
  loadedBytes: number;
  totalBytes: number;
  percent: number;
  estimatedDownloadMb: number;
  message: LocalizedText;
}

export interface PyodideDownloadNotice {
  estimatedDownloadMb: number;
  estimatedDownloadBytes: number;
  requiresUserConfirmation: boolean;
  offlineAfterDownload: boolean;
  title: LocalizedText;
  description: LocalizedText;
}

export interface PyodideExecutionOutput {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut?: boolean;
}

/**
 * Pluggable runtime adapter for connecting a real Pyodide WebAssembly worker
 * in Wave 2 without changing the runner or engine contracts.
 */
export interface PyodideRuntimeAdapter {
  isReady(): boolean;
  load(
    onProgress?: (progress: PyodideLoadProgress) => void,
  ): Promise<void>;
  runPython(params: {
    code: string;
    stdin: string;
    timeoutMs: number;
  }): Promise<PyodideExecutionOutput>;
  dispose?(): Promise<void> | void;
}

export interface PythonPyodideRunnerOptions {
  adapter?: PyodideRuntimeAdapter;
  estimatedDownloadMb?: number;
  now?: () => number;
}

export class PythonPyodideRunner implements LanguageRunner {
  readonly runnerKind = "pyodide_lazy" as const;

  private readonly adapter?: PyodideRuntimeAdapter;
  private readonly estimatedDownloadMb: number;
  private readonly now: () => number;
  private loadState: PyodideLoadProgress;

  constructor(options: PythonPyodideRunnerOptions = {}) {
    this.adapter = options.adapter;
    this.estimatedDownloadMb =
      options.estimatedDownloadMb ?? PYODIDE_ESTIMATED_DOWNLOAD_MB;
    this.now = options.now ?? (() => Date.now());
    this.loadState = {
      stage: "idle",
      loadedBytes: 0,
      totalBytes: this.estimatedDownloadMb * 1024 * 1024,
      percent: 0,
      estimatedDownloadMb: this.estimatedDownloadMb,
      message: {
        es: `Python (Pyodide) requiere una descarga bajo demanda de ~${this.estimatedDownloadMb} MB antes de ejecutarse.`,
        en: `Python (Pyodide) requires an on-demand download of ~${this.estimatedDownloadMb} MB before executing.`,
      },
    };
  }

  getDownloadNotice(): PyodideDownloadNotice {
    return {
      estimatedDownloadMb: this.estimatedDownloadMb,
      estimatedDownloadBytes: this.estimatedDownloadMb * 1024 * 1024,
      requiresUserConfirmation: true,
      offlineAfterDownload: true,
      title: {
        es: `Descarga bajo demanda de Python (~${this.estimatedDownloadMb} MB)`,
        en: `On-demand Python runtime download (~${this.estimatedDownloadMb} MB)`,
      },
      description: {
        es: `Pyodide ejecuta Python en WebAssembly localmente sin servidor. La primera carga descarga ~${this.estimatedDownloadMb} MB y luego queda disponible sin conexión.`,
        en: `Pyodide runs Python locally in WebAssembly without a server. The first load downloads ~${this.estimatedDownloadMb} MB and can run offline afterwards.`,
      },
    };
  }

  getLoadState(): PyodideLoadProgress {
    return { ...this.loadState };
  }

  isReady(): boolean {
    return this.adapter?.isReady() ?? false;
  }

  /**
   * Lazy-loads Pyodide with explicit user confirmation and structured progress
   * reporting. Never starts a ~14 MB download silently without confirmation.
   */
  async prepare(options?: {
    confirmDownload?: boolean;
    onProgress?: (progress: PyodideLoadProgress) => void;
  }): Promise<PyodideLoadProgress> {
    const emit = (next: PyodideLoadProgress) => {
      this.loadState = next;
      options?.onProgress?.({ ...next });
    };

    const totalBytes = this.estimatedDownloadMb * 1024 * 1024;

    if (!options?.confirmDownload) {
      emit({
        stage: "consent_required",
        loadedBytes: 0,
        totalBytes,
        percent: 0,
        estimatedDownloadMb: this.estimatedDownloadMb,
        message: {
          es: `Confirma la descarga de Pyodide (~${this.estimatedDownloadMb} MB) para habilitar la ejecución local de Python.`,
          en: `Confirm the Pyodide download (~${this.estimatedDownloadMb} MB) to enable local Python execution.`,
        },
      });
      return this.getLoadState();
    }

    if (!this.adapter) {
      emit({
        stage: "unavailable",
        loadedBytes: 0,
        totalBytes,
        percent: 0,
        estimatedDownloadMb: this.estimatedDownloadMb,
        message: {
          es: `El runtime Pyodide (~${this.estimatedDownloadMb} MB) está preparado con carga diferida, pero todavía no está conectado en esta oleada.`,
          en: `The Pyodide runtime (~${this.estimatedDownloadMb} MB) is ready for lazy loading, but is not yet connected in this wave.`,
        },
      });
      return this.getLoadState();
    }

    if (this.adapter.isReady()) {
      emit({
        stage: "ready",
        loadedBytes: totalBytes,
        totalBytes,
        percent: 100,
        estimatedDownloadMb: this.estimatedDownloadMb,
        message: {
          es: "Runtime Python (Pyodide) listo para ejecutar localmente.",
          en: "Python (Pyodide) runtime ready for local execution.",
        },
      });
      return this.getLoadState();
    }

    try {
      emit({
        stage: "downloading",
        loadedBytes: 0,
        totalBytes,
        percent: 0,
        estimatedDownloadMb: this.estimatedDownloadMb,
        message: {
          es: `Descargando Pyodide (~${this.estimatedDownloadMb} MB)...`,
          en: `Downloading Pyodide (~${this.estimatedDownloadMb} MB)...`,
        },
      });

      await this.adapter.load((progress) => emit(progress));

      emit({
        stage: "ready",
        loadedBytes: totalBytes,
        totalBytes,
        percent: 100,
        estimatedDownloadMb: this.estimatedDownloadMb,
        message: {
          es: "Runtime Python (Pyodide) inicializado correctamente.",
          en: "Python (Pyodide) runtime initialized successfully.",
        },
      });
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      emit({
        stage: "error",
        loadedBytes: this.loadState.loadedBytes,
        totalBytes,
        percent: this.loadState.percent,
        estimatedDownloadMb: this.estimatedDownloadMb,
        message: {
          es: `No se pudo cargar Pyodide: ${detail}`,
          en: `Failed to load Pyodide: ${detail}`,
        },
      });
    }

    return this.getLoadState();
  }

  async execute(context: RunnerExecutionContext): Promise<RunnerExecutionOutput> {
    const startedAt = this.now();
    const sizeCheck = validateSourceSize(
      context.code,
      context.limits.source_max_kb,
    );

    if (!sizeCheck.valid) {
      return {
        result: ExecutionResultSchema.parse({
          status: "compile_error",
          stdout: "",
          stderr: sizeCheck.message ?? "Source code exceeds limit.",
          exitCode: 1,
          durationMs: Math.max(0, this.now() - startedAt),
          truncated: false,
          testResults: [],
          passedTests: 0,
          totalTests: context.testCases.length,
          executedAt: new Date(this.now()).toISOString(),
        }),
        cacheable: true,
      };
    }

    if (!this.adapter || !this.adapter.isReady()) {
      const notice: LocalizedText = !this.adapter
        ? {
            es: `Python (Pyodide, ~${this.estimatedDownloadMb} MB) está en estado local_on_demand: interfaz de carga diferida lista, runtime aún no conectado.`,
            en: `Python (Pyodide, ~${this.estimatedDownloadMb} MB) is in local_on_demand status: lazy-loading interface ready, runtime not yet connected.`,
          }
        : {
            es: `Debes descargar e inicializar Pyodide (~${this.estimatedDownloadMb} MB) antes de ejecutar código Python.`,
            en: `Download and initialize Pyodide (~${this.estimatedDownloadMb} MB) before running Python code.`,
          };

      return {
        result: ExecutionResultSchema.parse({
          status: "runtime_error",
          stdout: "",
          stderr: `${notice.es} / ${notice.en}`,
          exitCode: null,
          durationMs: Math.max(0, this.now() - startedAt),
          truncated: false,
          testResults: [],
          passedTests: 0,
          totalTests: context.testCases.length,
          executedAt: new Date(this.now()).toISOString(),
        }),
        cacheable: false,
        honestNotice: notice,
      };
    }

    const timeoutMs = context.overrideTimeoutMs ?? context.limits.timeout_ms;
    const raw = await this.adapter.runPython({
      code: context.code,
      stdin: context.stdin,
      timeoutMs,
    });

    const stdoutTrunc = truncateOutputByBytes(
      raw.stdout,
      context.overrideStdoutMaxBytes ?? context.limits.stdout_max_kb * 1024,
      "stdout",
      `${context.limits.stdout_max_kb} KB`,
    );
    const stderrTrunc = truncateOutputByBytes(
      raw.stderr,
      context.overrideStderrMaxBytes ?? context.limits.stderr_max_kb * 1024,
      "stderr",
      `${context.limits.stderr_max_kb} KB`,
    );

    const durationMs = Math.max(0, this.now() - startedAt);
    const evalSummary = evaluateTestCases(
      stdoutTrunc.output,
      context.testCases,
      durationMs,
    );
    const truncated = stdoutTrunc.truncated || stderrTrunc.truncated;

    const status = raw.timedOut
      ? "timeout"
      : raw.exitCode !== 0
        ? "runtime_error"
        : truncated && context.testCases.length === 0
          ? "output_limit"
          : context.testCases.length > 0 &&
              evalSummary.passedTests < evalSummary.totalTests
            ? "failed"
            : "passed";

    return {
      result: ExecutionResultSchema.parse({
        status,
        stdout: stdoutTrunc.output,
        stderr: stderrTrunc.output,
        exitCode: raw.exitCode,
        durationMs,
        truncated,
        testResults: evalSummary.testResults,
        passedTests: evalSummary.passedTests,
        totalTests: evalSummary.totalTests,
        executedAt: new Date(this.now()).toISOString(),
      }),
      cacheable: true,
    };
  }
}
