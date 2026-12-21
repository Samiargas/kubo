import {
  type ExecutionLimits,
  type ExecutionResult,
  ExecutionResultSchema,
  type TestCase,
} from "@/lib/contracts";
import {
  evaluateTestCases,
  getUtf8ByteLength,
  truncateOutputByBytes,
  validateSourceSize,
} from "../guards";
import type {
  CodeRunner,
  LanguageRunner,
  RunnerExecutionContext,
  RunnerExecutionOutput,
} from "../types";

export interface WorkerRunMessage {
  type: "run";
  code: string;
  stdin: string;
  stdoutMaxBytes: number;
  stderrMaxBytes: number;
}

export interface WorkerDoneMessage {
  type: "done";
  stdout: string;
  stderr: string;
  stdoutOverflowed: boolean;
  stderrOverflowed: boolean;
  isCompileError: boolean;
  errorMessage: string | null;
}

export interface WorkerPartialMessage {
  type: "partial";
  stdout: string;
  stderr: string;
}

export type WorkerOutboundMessage = WorkerDoneMessage | WorkerPartialMessage;

/**
 * Minimal Worker interface implemented by both browser Web Workers and
 * test harnesses (e.g. Node worker_threads adapters).
 */
export interface IsolatedWorkerLike {
  postMessage(message: WorkerRunMessage): void;
  terminate(): void | Promise<number>;
  onMessage(handler: (data: WorkerOutboundMessage) => void): void;
  onError(handler: (message: string) => void): void;
  cleanup?(): void;
}

export type WorkerFactory = (workerSource: string) => IsolatedWorkerLike;

/**
 * Generates the self-contained JavaScript Web Worker source code.
 *
 * Security measures enforced inside the worker:
 * - Disables/shadows network APIs (fetch, XMLHttpRequest, WebSocket, EventSource, importScripts)
 * - Shadows worker host messaging globals inside user code scope
 * - Intercepts console.{log,info,warn,error,debug}
 * - Caps internal stdout/stderr buffers slightly above configured limits to avoid OOM
 */
export function buildJavaScriptWorkerSource(): string {
  return `
"use strict";
(function () {
  var hostPostMessage = typeof self !== "undefined" && typeof self.postMessage === "function"
    ? self.postMessage.bind(self)
    : null;

  var blockedNetworkApis = [
    "fetch",
    "XMLHttpRequest",
    "WebSocket",
    "EventSource",
    "importScripts",
    "indexedDB",
    "caches",
    "BroadcastChannel",
    "Worker",
    "SharedWorker"
  ];
  for (var i = 0; i < blockedNetworkApis.length; i++) {
    var apiName = blockedNetworkApis[i];
    try {
      Object.defineProperty(self, apiName, {
        value: function () {
          throw new Error("Restricted API is disabled inside the CodeLearn sandbox (" + apiName + ")");
        },
        writable: false,
        configurable: false
      });
    } catch (_) {
      try {
        self[apiName] = undefined;
      } catch (_) {}
    }
  }

  function formatValue(value, seen) {
    if (value === null) return "null";
    if (value === undefined) return "undefined";
    var t = typeof value;
    if (t === "string") return value;
    if (t === "number" || t === "boolean" || t === "bigint" || t === "symbol") {
      return String(value);
    }
    if (value instanceof Error) {
      return value.name + ": " + value.message;
    }
    if (t === "function") {
      return "[Function" + (value.name ? ": " + value.name : "") + "]";
    }
    if (!seen) seen = new WeakSet();
    if (seen.has(value)) return "[Circular]";
    seen.add(value);
    try {
      return JSON.stringify(value, function (_k, v) {
        if (typeof v === "bigint") return v.toString() + "n";
        if (v !== null && typeof v === "object") {
          if (seen.has(v) && v !== value) return "[Circular]";
          seen.add(v);
        }
        return v;
      });
    } catch (_) {
      return Object.prototype.toString.call(value);
    }
  }

  function utf8Len(str) {
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(str).byteLength;
    }
    return str.length * 2;
  }

  function handleRun(msg) {
    var stdoutParts = [];
    var stderrParts = [];
    var stdoutBytes = 0;
    var stderrBytes = 0;
    var stdoutCap = Math.max(256, (msg.stdoutMaxBytes || 65536) + 256);
    var stderrCap = Math.max(256, (msg.stderrMaxBytes || 65536) + 256);
    var stdoutOverflowed = false;
    var stderrOverflowed = false;
    var lastPartialSentAt = 0;

    function maybeSendPartial() {
      var now = Date.now();
      if (hostPostMessage && now - lastPartialSentAt >= 50) {
        lastPartialSentAt = now;
        hostPostMessage({
          type: "partial",
          stdout: stdoutParts.join(""),
          stderr: stderrParts.join("")
        });
      }
    }

    function appendStdout(line) {
      if (stdoutOverflowed) return;
      var text = line + "\\n";
      var bytes = utf8Len(text);
      if (stdoutBytes + bytes > stdoutCap) {
        var remaining = Math.max(0, stdoutCap - stdoutBytes);
        if (remaining > 0) {
          stdoutParts.push(text.slice(0, remaining));
          stdoutBytes += remaining;
        }
        stdoutOverflowed = true;
        maybeSendPartial();
        return;
      }
      stdoutParts.push(text);
      stdoutBytes += bytes;
      maybeSendPartial();
    }

    function appendStderr(line) {
      if (stderrOverflowed) return;
      var text = line + "\\n";
      var bytes = utf8Len(text);
      if (stderrBytes + bytes > stderrCap) {
        var remaining = Math.max(0, stderrCap - stderrBytes);
        if (remaining > 0) {
          stderrParts.push(text.slice(0, remaining));
          stderrBytes += remaining;
        }
        stderrOverflowed = true;
        maybeSendPartial();
        return;
      }
      stderrParts.push(text);
      stderrBytes += bytes;
      maybeSendPartial();
    }

    var sandboxConsole = Object.freeze({
      log: function () {
        var args = [];
        for (var j = 0; j < arguments.length; j++) args.push(formatValue(arguments[j]));
        appendStdout(args.join(" "));
      },
      info: function () {
        var args = [];
        for (var j = 0; j < arguments.length; j++) args.push(formatValue(arguments[j]));
        appendStdout(args.join(" "));
      },
      debug: function () {
        var args = [];
        for (var j = 0; j < arguments.length; j++) args.push(formatValue(arguments[j]));
        appendStdout(args.join(" "));
      },
      warn: function () {
        var args = [];
        for (var j = 0; j < arguments.length; j++) args.push(formatValue(arguments[j]));
        appendStderr(args.join(" "));
      },
      error: function () {
        var args = [];
        for (var j = 0; j < arguments.length; j++) args.push(formatValue(arguments[j]));
        appendStderr(args.join(" "));
      }
    });

    var stdinValue = typeof msg.stdin === "string" ? msg.stdin : "";
    var readInput = function () {
      return stdinValue;
    };

    var userFn;
    try {
      userFn = new Function(
        "console",
        "readInput",
        "__input",
        "fetch",
        "XMLHttpRequest",
        "WebSocket",
        "EventSource",
        "importScripts",
        "self",
        "globalThis",
        "postMessage",
        "close",
        '"use strict";\\n' + String(msg.code || "")
      );
    } catch (syntaxErr) {
      var compileMsg = formatValue(syntaxErr);
      appendStderr(compileMsg);
      if (hostPostMessage) {
        hostPostMessage({
          type: "done",
          stdout: stdoutParts.join(""),
          stderr: stderrParts.join(""),
          stdoutOverflowed: stdoutOverflowed,
          stderrOverflowed: stderrOverflowed,
          isCompileError: true,
          errorMessage: compileMsg
        });
      }
      return;
    }

    var runtimeError = null;
    try {
      userFn(
        sandboxConsole,
        readInput,
        stdinValue,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined
      );
    } catch (err) {
      runtimeError = formatValue(err);
      appendStderr(runtimeError);
    }

    if (hostPostMessage) {
      hostPostMessage({
        type: "done",
        stdout: stdoutParts.join(""),
        stderr: stderrParts.join(""),
        stdoutOverflowed: stdoutOverflowed,
        stderrOverflowed: stderrOverflowed,
        isCompileError: false,
        errorMessage: runtimeError
      });
    }
  }

  self.onmessage = function (event) {
    var msg = event && event.data;
    if (!msg || msg.type !== "run") return;
    handleRun(msg);
  };
})();
`;
}

export function createBrowserBlobWorker(
  workerSource: string,
): IsolatedWorkerLike {
  if (
    typeof Worker === "undefined" ||
    typeof Blob === "undefined" ||
    typeof URL === "undefined" ||
    typeof URL.createObjectURL !== "function"
  ) {
    throw new Error(
      "Web Worker API is unavailable in this environment (SSR or unsupported runtime).",
    );
  }

  const blob = new Blob([workerSource], { type: "application/javascript" });
  const blobUrl = URL.createObjectURL(blob);
  const worker = new Worker(blobUrl, { name: "codelearn-js-sandbox" });

  let cleanedUp = false;
  const cleanup = () => {
    if (!cleanedUp) {
      cleanedUp = true;
      URL.revokeObjectURL(blobUrl);
    }
  };

  return {
    postMessage(message: WorkerRunMessage) {
      worker.postMessage(message);
    },
    terminate() {
      worker.terminate();
      cleanup();
    },
    onMessage(handler: (data: WorkerOutboundMessage) => void) {
      worker.onmessage = (event: MessageEvent<WorkerOutboundMessage>) => {
        handler(event.data);
      };
    },
    onError(handler: (message: string) => void) {
      worker.onerror = (event: ErrorEvent) => {
        handler(event.message || "Unexpected Web Worker error");
      };
    },
    cleanup,
  };
}

export interface JavaScriptWorkerRunnerOptions {
  workerFactory?: WorkerFactory;
  now?: () => number;
}

export class JavaScriptWorkerRunner implements LanguageRunner, CodeRunner {
  readonly runnerKind = "js_worker" as const;
  readonly runtime = "browser-worker" as const;

  private readonly workerFactory: WorkerFactory;
  private readonly now: () => number;

  constructor(options: JavaScriptWorkerRunnerOptions = {}) {
    this.workerFactory = options.workerFactory ?? createBrowserBlobWorker;
    this.now = options.now ?? (() => Date.now());
  }

  /**
   * Implements both the extensible LanguageRunner contract and the legacy
   * Phase 1 CodeRunner contract.
   */
  execute(context: RunnerExecutionContext): Promise<RunnerExecutionOutput>;
  execute(params: {
    code: string;
    testCases: TestCase[];
    limits: ExecutionLimits;
  }): Promise<ExecutionResult>;
  async execute(
    input:
      | RunnerExecutionContext
      | {
          code: string;
          testCases: TestCase[];
          limits: ExecutionLimits;
        },
  ): Promise<RunnerExecutionOutput | ExecutionResult> {
    if ("pack" in input) {
      return this.executeWithContext(input);
    }

    const stdoutMaxBytes = Math.max(1024, Math.floor(input.limits.maxOutputBytes / 2));
    const stderrMaxBytes = Math.max(1024, Math.floor(input.limits.maxOutputBytes / 2));
    const output = await this.runIsolated({
      code: input.code,
      stdin: "",
      testCases: input.testCases,
      timeoutMs: input.limits.timeoutMs,
      sourceMaxKb: 32,
      stdoutMaxBytes,
      stderrMaxBytes,
      stdoutLimitLabel: `${Math.round(stdoutMaxBytes / 1024)} KB`,
      stderrLimitLabel: `${Math.round(stderrMaxBytes / 1024)} KB`,
    });

    return output.result;
  }

  async executeWithContext(
    context: RunnerExecutionContext,
  ): Promise<RunnerExecutionOutput> {
    const timeoutMs = context.overrideTimeoutMs ?? context.limits.timeout_ms;
    const stdoutMaxBytes =
      context.overrideStdoutMaxBytes ?? context.limits.stdout_max_kb * 1024;
    const stderrMaxBytes =
      context.overrideStderrMaxBytes ?? context.limits.stderr_max_kb * 1024;

    return this.runIsolated({
      code: context.code,
      stdin: context.stdin,
      testCases: context.testCases,
      timeoutMs,
      sourceMaxKb: context.limits.source_max_kb,
      stdoutMaxBytes,
      stderrMaxBytes,
      stdoutLimitLabel:
        context.overrideStdoutMaxBytes !== undefined
          ? `${context.overrideStdoutMaxBytes} B`
          : `${context.limits.stdout_max_kb} KB`,
      stderrLimitLabel:
        context.overrideStderrMaxBytes !== undefined
          ? `${context.overrideStderrMaxBytes} B`
          : `${context.limits.stderr_max_kb} KB`,
    });
  }

  private async runIsolated(params: {
    code: string;
    stdin: string;
    testCases: TestCase[];
    timeoutMs: number;
    sourceMaxKb: number;
    stdoutMaxBytes: number;
    stderrMaxBytes: number;
    stdoutLimitLabel: string;
    stderrLimitLabel: string;
  }): Promise<RunnerExecutionOutput> {
    const startedAt = this.now();

    // 1. Validate source_max_kb BEFORE spawning any worker
    const sizeCheck = validateSourceSize(params.code, params.sourceMaxKb);
    if (!sizeCheck.valid) {
      const result = ExecutionResultSchema.parse({
        status: "compile_error",
        stdout: "",
        stderr: sizeCheck.message ?? "Source size limit exceeded.",
        exitCode: 1,
        durationMs: Math.max(0, this.now() - startedAt),
        truncated: false,
        testResults: [],
        passedTests: 0,
        totalTests: params.testCases.length,
        executedAt: new Date(this.now()).toISOString(),
      });
      return { result, cacheable: true };
    }

    // 2. Spawn isolated worker
    let worker: IsolatedWorkerLike;
    try {
      worker = this.workerFactory(buildJavaScriptWorkerSource());
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to initialize isolated JavaScript Web Worker.";
      const result = ExecutionResultSchema.parse({
        status: "runtime_error",
        stdout: "",
        stderr: message,
        exitCode: null,
        durationMs: Math.max(0, this.now() - startedAt),
        truncated: false,
        testResults: [],
        passedTests: 0,
        totalTests: params.testCases.length,
        executedAt: new Date(this.now()).toISOString(),
      });
      return { result, cacheable: false };
    }

    return new Promise<RunnerExecutionOutput>((resolve) => {
      let settled = false;
      let latestPartialStdout = "";
      let latestPartialStderr = "";

      const finish = (
        raw: {
          stdout: string;
          stderr: string;
          timedOut: boolean;
          isCompileError: boolean;
          hasRuntimeError: boolean;
          stdoutOverflowed: boolean;
          stderrOverflowed: boolean;
        },
        terminateWorker: boolean,
      ) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);

        if (terminateWorker) {
          try {
            void worker.terminate();
          } catch {
            // Best-effort worker termination
          }
        }
        worker.cleanup?.();

        const durationMs = Math.max(0, this.now() - startedAt);
        const stdoutTrunc = truncateOutputByBytes(
          raw.stdout,
          params.stdoutMaxBytes,
          "stdout",
          params.stdoutLimitLabel,
        );
        const stderrTrunc = truncateOutputByBytes(
          raw.stderr,
          params.stderrMaxBytes,
          "stderr",
          params.stderrLimitLabel,
        );

        const truncated =
          stdoutTrunc.truncated ||
          stderrTrunc.truncated ||
          raw.stdoutOverflowed ||
          raw.stderrOverflowed;

        // If worker signaled overflow right at boundary without exceeding maxBytes
        // after slicing, guarantee a clear readable notice is appended.
        let finalStdout = stdoutTrunc.output;
        if (raw.stdoutOverflowed && !stdoutTrunc.truncated) {
          finalStdout = truncateOutputByBytes(
            `${raw.stdout} `,
            Math.max(1, getUtf8ByteLength(raw.stdout)),
            "stdout",
            params.stdoutLimitLabel,
          ).output;
        }
        let finalStderr = stderrTrunc.output;
        if (raw.stderrOverflowed && !stderrTrunc.truncated) {
          finalStderr = truncateOutputByBytes(
            `${raw.stderr} `,
            Math.max(1, getUtf8ByteLength(raw.stderr)),
            "stderr",
            params.stderrLimitLabel,
          ).output;
        }

        const evalSummary = evaluateTestCases(
          finalStdout,
          params.testCases,
          durationMs,
        );

        let status: ExecutionResult["status"];
        let exitCode: number | null;
        if (raw.timedOut) {
          status = "timeout";
          exitCode = null;
        } else if (raw.isCompileError) {
          status = "compile_error";
          exitCode = 1;
        } else if (raw.hasRuntimeError) {
          status = "runtime_error";
          exitCode = 1;
        } else if (truncated && params.testCases.length === 0) {
          status = "output_limit";
          exitCode = 0;
        } else if (
          params.testCases.length > 0 &&
          evalSummary.passedTests < evalSummary.totalTests
        ) {
          status = "failed";
          exitCode = 0;
        } else {
          status = "passed";
          exitCode = 0;
        }

        const result = ExecutionResultSchema.parse({
          status,
          stdout: finalStdout,
          stderr: finalStderr,
          exitCode,
          durationMs,
          truncated,
          testResults: evalSummary.testResults,
          passedTests: evalSummary.passedTests,
          totalTests: evalSummary.totalTests,
          executedAt: new Date(this.now()).toISOString(),
        });

        resolve({
          result,
          cacheable: true,
        });
      };

      const timer = setTimeout(() => {
        const timeoutNotice = `Ejecución detenida: se superó el límite de tiempo de ${params.timeoutMs} ms (posible bucle infinito). / Execution terminated: exceeded ${params.timeoutMs} ms timeout (possible infinite loop).`;
        const combinedStderr = latestPartialStderr
          ? `${latestPartialStderr}\n${timeoutNotice}`
          : timeoutNotice;

        finish(
          {
            stdout: latestPartialStdout,
            stderr: combinedStderr,
            timedOut: true,
            isCompileError: false,
            hasRuntimeError: false,
            stdoutOverflowed: false,
            stderrOverflowed: false,
          },
          true,
        );
      }, params.timeoutMs);

      worker.onMessage((msg) => {
        if (settled) return;
        if (msg.type === "partial") {
          latestPartialStdout = msg.stdout;
          latestPartialStderr = msg.stderr;
          return;
        }
        if (msg.type === "done") {
          finish(
            {
              stdout: msg.stdout,
              stderr: msg.stderr,
              timedOut: false,
              isCompileError: msg.isCompileError,
              hasRuntimeError: !msg.isCompileError && msg.errorMessage !== null,
              stdoutOverflowed: msg.stdoutOverflowed,
              stderrOverflowed: msg.stderrOverflowed,
            },
            true,
          );
        }
      });

      worker.onError((errorMsg) => {
        if (settled) return;
        finish(
          {
            stdout: latestPartialStdout,
            stderr: latestPartialStderr
              ? `${latestPartialStderr}\n${errorMsg}`
              : errorMsg,
            timedOut: false,
            isCompileError: false,
            hasRuntimeError: true,
            stdoutOverflowed: false,
            stderrOverflowed: false,
          },
          true,
        );
      });

      worker.postMessage({
        type: "run",
        code: params.code,
        stdin: params.stdin,
        stdoutMaxBytes: params.stdoutMaxBytes,
        stderrMaxBytes: params.stderrMaxBytes,
      });
    });
  }
}
