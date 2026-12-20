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

export const SQLITE_WASM_ESTIMATED_DOWNLOAD_MB = 1.5;

export type SqlCellValue = string | number | boolean | null;

export interface SqlQueryResultSet {
  columns: string[];
  rows: SqlCellValue[][];
  rowCount: number;
  truncated: boolean;
}

export interface SqlSchemaSeed {
  id: string;
  statements: string[];
}

export interface SqliteWasmLoadState {
  stage: "idle" | "downloading" | "ready" | "unavailable" | "error";
  estimatedDownloadMb: number;
  percent: number;
  message: LocalizedText;
}

/**
 * Pluggable adapter interface prepared for in-memory SQLite/WASM
 * (e.g. sql.js or @sqlite.org/sqlite-wasm) with fresh ephemeral DB per run.
 */
export interface SqliteWasmAdapter {
  isReady(): boolean;
  load(onProgress?: (state: SqliteWasmLoadState) => void): Promise<void>;
  executeInMemory(params: {
    sql: string;
    seed?: SqlSchemaSeed;
    timeoutMs: number;
    maxRows: number;
  }): Promise<{
    resultSets: SqlQueryResultSet[];
    error?: string;
  }>;
  dispose?(): Promise<void> | void;
}

export interface SqlWasmRunnerOptions {
  adapter?: SqliteWasmAdapter;
  defaultSeed?: SqlSchemaSeed;
  maxRows?: number;
  now?: () => number;
}

const DISALLOWED_SQL_PATTERNS = [
  /\bATTACH\s+DATABASE\b/i,
  /\bLOAD_EXTENSION\b/i,
  /\bPRAGMA\s+writable_schema\b/i,
];

export function validateSqlSandboxPolicy(sql: string): {
  allowed: boolean;
  reason?: string;
} {
  for (const pattern of DISALLOWED_SQL_PATTERNS) {
    if (pattern.test(sql)) {
      return {
        allowed: false,
        reason:
          "Sentencia SQL bloqueada por la política de sandbox en memoria (sin ATTACH DATABASE ni extensiones). / SQL statement blocked by in-memory sandbox policy.",
      };
    }
  }
  return { allowed: true };
}

export function formatSqlResultSets(resultSets: readonly SqlQueryResultSet[]): string {
  if (resultSets.length === 0) {
    return "";
  }

  return resultSets
    .map((set) => {
      const header = set.columns.join(" | ");
      const rows = set.rows.map((row) =>
        row.map((cell) => (cell === null ? "NULL" : String(cell))).join(" | "),
      );
      return [header, ...rows].join("\n");
    })
    .join("\n\n");
}

export class SqlWasmRunner implements LanguageRunner {
  readonly runnerKind = "sqlite_wasm" as const;

  private readonly adapter?: SqliteWasmAdapter;
  private readonly defaultSeed?: SqlSchemaSeed;
  private readonly maxRows: number;
  private readonly now: () => number;
  private loadState: SqliteWasmLoadState;

  constructor(options: SqlWasmRunnerOptions = {}) {
    this.adapter = options.adapter;
    this.defaultSeed = options.defaultSeed;
    this.maxRows = options.maxRows ?? 500;
    this.now = options.now ?? (() => Date.now());
    this.loadState = {
      stage: "idle",
      estimatedDownloadMb: SQLITE_WASM_ESTIMATED_DOWNLOAD_MB,
      percent: 0,
      message: {
        es: `SQL (SQLite/WASM en memoria) requiere una descarga bajo demanda de ~${SQLITE_WASM_ESTIMATED_DOWNLOAD_MB} MB.`,
        en: `SQL (in-memory SQLite/WASM) requires an on-demand download of ~${SQLITE_WASM_ESTIMATED_DOWNLOAD_MB} MB.`,
      },
    };
  }

  getLoadState(): SqliteWasmLoadState {
    return { ...this.loadState };
  }

  isReady(): boolean {
    return this.adapter?.isReady() ?? false;
  }

  async prepare(
    onProgress?: (state: SqliteWasmLoadState) => void,
  ): Promise<SqliteWasmLoadState> {
    const emit = (next: SqliteWasmLoadState) => {
      this.loadState = next;
      onProgress?.({ ...next });
    };

    if (!this.adapter) {
      emit({
        stage: "unavailable",
        estimatedDownloadMb: SQLITE_WASM_ESTIMATED_DOWNLOAD_MB,
        percent: 0,
        message: {
          es: "La interfaz para SQLite/WASM en memoria está lista, pero el módulo WASM aún no está conectado.",
          en: "The in-memory SQLite/WASM interface is ready, but the WASM module is not yet connected.",
        },
      });
      return this.getLoadState();
    }

    try {
      await this.adapter.load((state) => emit(state));
      emit({
        stage: "ready",
        estimatedDownloadMb: SQLITE_WASM_ESTIMATED_DOWNLOAD_MB,
        percent: 100,
        message: {
          es: "SQLite/WASM en memoria listo para consultas.",
          en: "In-memory SQLite/WASM ready for queries.",
        },
      });
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      emit({
        stage: "error",
        estimatedDownloadMb: SQLITE_WASM_ESTIMATED_DOWNLOAD_MB,
        percent: this.loadState.percent,
        message: {
          es: `Error al inicializar SQLite/WASM: ${detail}`,
          en: `Failed to initialize SQLite/WASM: ${detail}`,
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
          stderr: sizeCheck.message ?? "SQL source size limit exceeded.",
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

    const policyCheck = validateSqlSandboxPolicy(context.code);
    if (!policyCheck.allowed) {
      return {
        result: ExecutionResultSchema.parse({
          status: "compile_error",
          stdout: "",
          stderr: policyCheck.reason ?? "Disallowed SQL statement.",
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
      const notice: LocalizedText = {
        es: `SQL (SQLite/WASM en memoria, ~${SQLITE_WASM_ESTIMATED_DOWNLOAD_MB} MB) está en estado local_on_demand: interfaz preparada, módulo WASM aún no conectado.`,
        en: `SQL (in-memory SQLite/WASM, ~${SQLITE_WASM_ESTIMATED_DOWNLOAD_MB} MB) is in local_on_demand status: interface prepared, WASM module not yet connected.`,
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

    const execResult = await this.adapter.executeInMemory({
      sql: context.code,
      seed: this.defaultSeed,
      timeoutMs: context.overrideTimeoutMs ?? context.limits.timeout_ms,
      maxRows: this.maxRows,
    });

    const durationMs = Math.max(0, this.now() - startedAt);
    const formattedStdout = formatSqlResultSets(execResult.resultSets);

    const stdoutTrunc = truncateOutputByBytes(
      formattedStdout,
      context.overrideStdoutMaxBytes ?? context.limits.stdout_max_kb * 1024,
      "stdout",
      `${context.limits.stdout_max_kb} KB`,
    );
    const stderrTrunc = truncateOutputByBytes(
      execResult.error ?? "",
      context.overrideStderrMaxBytes ?? context.limits.stderr_max_kb * 1024,
      "stderr",
      `${context.limits.stderr_max_kb} KB`,
    );
    const truncated =
      stdoutTrunc.truncated ||
      stderrTrunc.truncated ||
      execResult.resultSets.some((set) => set.truncated);

    const evalSummary = evaluateTestCases(
      stdoutTrunc.output,
      context.testCases,
      durationMs,
    );

    const status = execResult.error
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
        exitCode: execResult.error ? 1 : 0,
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
