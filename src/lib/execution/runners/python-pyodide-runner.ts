import {
  type ExecutionResult,
  ExecutionResultSchema,
  type LocalizedText,
} from "@/lib/contracts";
import {
  evaluateTestCases,
  getUtf8ByteLength,
  truncateOutputByBytes,
  validateSourceSize,
} from "../guards";
import type {
  LanguageRunner,
  RunnerExecutionContext,
  RunnerExecutionOutput,
} from "../types";

export const PYODIDE_VERSION = "0.27.5";
export const PYODIDE_DEFAULT_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
export const PYODIDE_CACHE_NAME = `codelearn-pyodide-v${PYODIDE_VERSION}`;
export const PYODIDE_DEFAULT_LOAD_TIMEOUT_MS = 60_000;

export const PYODIDE_ESTIMATED_DOWNLOAD_MB = 14;
export const PYODIDE_ESTIMATED_DOWNLOAD_BYTES =
  PYODIDE_ESTIMATED_DOWNLOAD_MB * 1024 * 1024;

export type PyodideLoadStage =
  | "idle"
  | "consent_required"
  | "downloading"
  | "initializing"
  | "ready"
  | "offline"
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

export const SSR_IDLE_PYODIDE_PROGRESS: Readonly<PyodideLoadProgress> =
  Object.freeze({
    stage: "idle",
    loadedBytes: 0,
    totalBytes: PYODIDE_ESTIMATED_DOWNLOAD_BYTES,
    percent: 0,
    estimatedDownloadMb: PYODIDE_ESTIMATED_DOWNLOAD_MB,
    message: Object.freeze({
      es: `Python (Pyodide) se descarga bajo demanda (~${PYODIDE_ESTIMATED_DOWNLOAD_MB} MB) la primera vez que pulsas Ejecutar.`,
      en: `Python (Pyodide) downloads on demand (~${PYODIDE_ESTIMATED_DOWNLOAD_MB} MB) the first time you press Run.`,
    }),
  });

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
  isCompileError?: boolean;
  stdoutOverflowed?: boolean;
  stderrOverflowed?: boolean;
}

export interface PyodideWorkerInitMessage {
  type: "init";
  indexURL: string;
  estimatedTotalBytes: number;
  cacheName: string;
}

export interface PyodideWorkerRunMessage {
  type: "run";
  runId: number;
  code: string;
  stdin: string;
  stdoutMaxBytes: number;
  stderrMaxBytes: number;
}

export type PyodideWorkerInboundMessage =
  | PyodideWorkerInitMessage
  | PyodideWorkerRunMessage;

export interface PyodideWorkerProgressMessage {
  type: "progress";
  stage: "downloading" | "initializing";
  loadedBytes: number;
  totalBytes: number;
  percent: number;
}

export interface PyodideWorkerReadyMessage {
  type: "ready";
}

export interface PyodideWorkerInitErrorMessage {
  type: "init_error";
  message: string;
  isOffline?: boolean;
}

export interface PyodideWorkerPartialMessage {
  type: "partial";
  runId: number;
  stdout: string;
  stderr: string;
}

export interface PyodideWorkerDoneMessage {
  type: "done";
  runId: number;
  stdout: string;
  stderr: string;
  stdoutOverflowed: boolean;
  stderrOverflowed: boolean;
  isCompileError: boolean;
  exitCode: number | null;
  errorMessage: string | null;
}

export type PyodideWorkerOutboundMessage =
  | PyodideWorkerProgressMessage
  | PyodideWorkerReadyMessage
  | PyodideWorkerInitErrorMessage
  | PyodideWorkerPartialMessage
  | PyodideWorkerDoneMessage;

/**
 * Minimal Worker interface implemented by both browser Web Workers and
 * test harnesses (e.g. Node worker_threads adapters).
 */
export interface PyodideIsolatedWorkerLike {
  postMessage(message: PyodideWorkerInboundMessage): void;
  terminate(): void | Promise<number>;
  onMessage(handler: (data: PyodideWorkerOutboundMessage) => void): void;
  onError(handler: (message: string) => void): void;
  cleanup?(): void;
}

export type PyodideWorkerFactory = (
  workerSource: string,
) => PyodideIsolatedWorkerLike;

/**
 * Pluggable runtime adapter for executing Python inside a dedicated Pyodide
 * WebAssembly worker without coupling runner or engine contracts to the DOM.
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
    stdoutMaxBytes?: number;
    stderrMaxBytes?: number;
  }): Promise<PyodideExecutionOutput>;
  dispose?(): Promise<void> | void;
}

export class PyodideOfflineError extends Error {
  constructor(
    message = "No internet connection is available to download Python (Pyodide) for the first time.",
  ) {
    super(message);
    this.name = "PyodideOfflineError";
  }
}

export class PyodideUnavailableError extends Error {
  constructor(
    message = "Web Worker API is unavailable in this environment (SSR or unsupported runtime).",
  ) {
    super(message);
    this.name = "PyodideUnavailableError";
  }
}

function buildOfflineNotice(estimatedDownloadMb: number): LocalizedText {
  return {
    es: `Sin conexión a internet: Python (Pyodide, ~${estimatedDownloadMb} MB) necesita conexión la primera vez para descargar el runtime. Conéctate una vez y después funcionará sin conexión.`,
    en: `No internet connection: Python (Pyodide, ~${estimatedDownloadMb} MB) requires an internet connection on first use to download the runtime. Connect once and it will work offline afterwards.`,
  };
}

function formatMb(bytes: number): string {
  return (Math.max(0, bytes) / (1024 * 1024)).toFixed(1);
}

function isLikelyNetworkError(message: string): boolean {
  return /failed to fetch|networkerror|load failed|err_internet_disconnected|offline|fetch/i.test(
    message,
  );
}

function defaultIsOnline(): boolean {
  if (typeof navigator === "undefined" || typeof navigator.onLine !== "boolean") {
    return true;
  }
  return navigator.onLine;
}

/**
 * Checks whether the core Pyodide runtime artifacts are already stored in the
 * browser Cache API so offline execution can proceed after the first download.
 */
export async function hasCachedPyodideRuntime(
  indexURL: string = PYODIDE_DEFAULT_INDEX_URL,
  cacheName: string = PYODIDE_CACHE_NAME,
): Promise<boolean> {
  if (typeof caches === "undefined" || typeof caches.open !== "function") {
    return false;
  }

  try {
    const normalized = indexURL.endsWith("/") ? indexURL : `${indexURL}/`;
    const cache = await caches.open(cacheName);
    const [jsMatch, wasmMatch] = await Promise.all([
      cache.match(`${normalized}pyodide.js`),
      cache.match(`${normalized}pyodide.asm.wasm`),
    ]);
    return Boolean(jsMatch && wasmMatch);
  } catch {
    return false;
  }
}

/**
 * Generates the self-contained Web Worker script that lazily downloads Pyodide,
 * caches assets in Cache API for offline reuse, reports download progress,
 * locks down network APIs after runtime initialization, and executes user
 * Python code with isolated stdin/stdout/stderr streams.
 */
export function buildPyodideWorkerSource(): string {
  return `
"use strict";
(function () {
  var hostPostMessage = typeof self !== "undefined" && typeof self.postMessage === "function"
    ? self.postMessage.bind(self)
    : null;
  var nativeFetch = typeof self.fetch === "function" ? self.fetch.bind(self) : null;
  var nativeImportScripts = typeof self.importScripts === "function"
    ? self.importScripts.bind(self)
    : null;

  var pyodideInstance = null;
  var runHelper = null;
  var initStarted = false;

  function lockDownNetworkApis() {
    var blockedNetworkApis = [
      "fetch",
      "XMLHttpRequest",
      "WebSocket",
      "EventSource",
      "importScripts"
    ];
    for (var i = 0; i < blockedNetworkApis.length; i++) {
      var apiName = blockedNetworkApis[i];
      try {
        Object.defineProperty(self, apiName, {
          value: function () {
            throw new Error("Network access is disabled inside the CodeLearn sandbox (" + apiName + ")");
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
  }

  var PYTHON_RUNNER_BOOTSTRAP = [
    "import io",
    "import sys",
    "import traceback",
    "",
    "class _BoundedStream(io.TextIOBase):",
    "    def __init__(self, max_bytes, on_overflow_or_write):",
    "        super().__init__()",
    "        self.max_bytes = max(256, int(max_bytes) + 256)",
    "        self._parts = []",
    "        self._bytes = 0",
    "        self.overflowed = False",
    "        self._on_write = on_overflow_or_write",
    "",
    "    def writable(self):",
    "        return True",
    "",
    "    def write(self, data):",
    "        if data is None:",
    "            return 0",
    "        text = data if isinstance(data, str) else str(data)",
    "        if not text:",
    "            return 0",
    "        if self.overflowed:",
    "            return len(text)",
    "        encoded = text.encode('utf-8')",
    "        if self._bytes + len(encoded) > self.max_bytes:",
    "            remaining = max(0, self.max_bytes - self._bytes)",
    "            if remaining > 0:",
    "                clipped = encoded[:remaining].decode('utf-8', errors='ignore')",
    "                if clipped:",
    "                    self._parts.append(clipped)",
    "                    self._bytes += len(clipped.encode('utf-8'))",
    "            self.overflowed = True",
    "            self._on_write()",
    "            return len(text)",
    "        self._parts.append(text)",
    "        self._bytes += len(encoded)",
    "        self._on_write()",
    "        return len(text)",
    "",
    "    def writelines(self, lines):",
    "        for line in lines:",
    "            self.write(line)",
    "",
    "    def flush(self):",
    "        pass",
    "",
    "    def getvalue(self):",
    "        return ''.join(self._parts)",
    "",
    "def _codelearn_run(code, stdin_text, stdout_max_bytes, stderr_max_bytes, on_partial):",
    "    old_stdin = sys.stdin",
    "    old_stdout = sys.stdout",
    "    old_stderr = sys.stderr",
    "    out_stream = None",
    "    err_stream = None",
    "",
    "    def _notify():",
    "        if on_partial is not None and out_stream is not None and err_stream is not None:",
    "            try:",
    "                on_partial(out_stream.getvalue(), err_stream.getvalue())",
    "            except Exception:",
    "                pass",
    "",
    "    out_stream = _BoundedStream(stdout_max_bytes, _notify)",
    "    err_stream = _BoundedStream(stderr_max_bytes, _notify)",
    "    stdin_stream = io.StringIO(stdin_text if isinstance(stdin_text, str) else '')",
    "",
    "    def _safe_input(prompt=''):",
    "        if prompt:",
    "            sys.stdout.write(str(prompt))",
    "            sys.stdout.flush()",
    "        line = sys.stdin.readline()",
    "        if line == '':",
    "            raise EOFError('EOF when reading a line')",
    "        return line.rstrip('\\r\\n')",
    "",
    "    is_compile_error = False",
    "    exit_code = 0",
    "    error_message = None",
    "",
    "    sys.stdin = stdin_stream",
    "    sys.stdout = out_stream",
    "    sys.stderr = err_stream",
    "    try:",
    "        try:",
    "            compiled = compile(code, '<main.py>', 'exec')",
    "        except SyntaxError as exc:",
    "            is_compile_error = True",
    "            exit_code = 1",
    "            formatted = ''.join(traceback.format_exception_only(type(exc), exc)).rstrip()",
    "            if formatted:",
    "                err_stream.write(formatted + '\\n')",
    "            error_message = formatted or str(exc)",
    "        else:",
    "            ns = {'__name__': '__main__', 'input': _safe_input}",
    "            try:",
    "                exec(compiled, ns, ns)",
    "            except SystemExit as exc:",
    "                code_val = exc.code",
    "                if code_val is None or code_val == 0:",
    "                    exit_code = 0",
    "                elif isinstance(code_val, int):",
    "                    exit_code = code_val",
    "                    error_message = f'SystemExit: {code_val}'",
    "                else:",
    "                    exit_code = 1",
    "                    msg = str(code_val)",
    "                    err_stream.write(msg + '\\n')",
    "                    error_message = msg",
    "            except BaseException as exc:",
    "                exit_code = 1",
    "                tb = exc.__traceback__.tb_next if exc.__traceback__ is not None else None",
    "                formatted = ''.join(traceback.format_exception(type(exc), exc, tb)).rstrip()",
    "                if formatted:",
    "                    err_stream.write(formatted + '\\n')",
    "                error_message = f'{type(exc).__name__}: {exc}'",
    "    finally:",
    "        sys.stdin = old_stdin",
    "        sys.stdout = old_stdout",
    "        sys.stderr = old_stderr",
    "",
    "    return {",
    "        'stdout': out_stream.getvalue(),",
    "        'stderr': err_stream.getvalue(),",
    "        'stdoutOverflowed': bool(out_stream.overflowed),",
    "        'stderrOverflowed': bool(err_stream.overflowed),",
    "        'isCompileError': bool(is_compile_error),",
    "        'exitCode': int(exit_code),",
    "        'errorMessage': error_message,",
    "    }",
  ].join("\\n");

  async function handleInit(msg) {
    if (initStarted) return;
    initStarted = true;

    var rawIndex = typeof msg.indexURL === "string" ? msg.indexURL : "";
    var indexURL = rawIndex.endsWith("/") ? rawIndex : rawIndex + "/";
    var estimatedTotal = Math.max(1024 * 1024, msg.estimatedTotalBytes || (14 * 1024 * 1024));
    var cacheName = msg.cacheName || "codelearn-pyodide";

    var loadedBytes = 0;
    var totalBytes = estimatedTotal;
    var lastProgressAt = 0;
    var lastPercent = 0;
    var blobUrlsToRevoke = [];

    function emitProgress(stage, force) {
      var now = Date.now();
      if (!force && now - lastProgressAt < 80) return;
      lastProgressAt = now;
      if (loadedBytes > totalBytes) {
        totalBytes = loadedBytes;
      }
      var rawPercent = Math.round((loadedBytes / Math.max(1, totalBytes)) * 100);
      var capped = stage === "initializing"
        ? Math.max(92, Math.min(99, rawPercent))
        : Math.max(0, Math.min(95, rawPercent));
      if (capped < lastPercent) {
        capped = lastPercent;
      }
      lastPercent = capped;
      if (hostPostMessage) {
        hostPostMessage({
          type: "progress",
          stage: stage,
          loadedBytes: loadedBytes,
          totalBytes: totalBytes,
          percent: capped
        });
      }
    }

    function cleanupTempUrls() {
      for (var i = 0; i < blobUrlsToRevoke.length; i++) {
        try {
          URL.revokeObjectURL(blobUrlsToRevoke[i]);
        } catch (_) {}
      }
      blobUrlsToRevoke = [];
    }

    var cache = null;
    if (typeof caches !== "undefined" && typeof caches.open === "function") {
      try {
        cache = await caches.open(cacheName);
      } catch (_) {
        cache = null;
      }
    }

    async function cachedFetch(input, init) {
      var url = typeof input === "string"
        ? input
        : (input && typeof input.url === "string" ? input.url : String(input));

      if (cache) {
        try {
          var hit = await cache.match(url);
          if (hit) {
            var hitClone = hit.clone();
            try {
              var hitBuf = await hitClone.arrayBuffer();
              loadedBytes += hitBuf.byteLength;
              emitProgress("downloading", false);
            } catch (_) {}
            return hit;
          }
        } catch (_) {}
      }

      if (!nativeFetch) {
        throw new Error("Fetch API is unavailable in this Web Worker.");
      }

      var response = await nativeFetch(input, init);
      if (!response.ok) {
        throw new Error("HTTP " + response.status + " while loading " + url);
      }

      var headerLen = parseInt(response.headers.get("content-length") || "0", 10);
      if (!Number.isNaN(headerLen) && headerLen > 0) {
        totalBytes = Math.max(totalBytes, loadedBytes + headerLen);
      }

      var rebuilt;
      if (response.body && typeof response.body.getReader === "function") {
        var reader = response.body.getReader();
        var chunks = [];
        var received = 0;
        while (true) {
          var part = await reader.read();
          if (part.done) break;
          if (part.value) {
            chunks.push(part.value);
            received += part.value.byteLength;
            loadedBytes += part.value.byteLength;
            emitProgress("downloading", false);
          }
        }
        var combined = new Uint8Array(received);
        var offset = 0;
        for (var j = 0; j < chunks.length; j++) {
          combined.set(chunks[j], offset);
          offset += chunks[j].byteLength;
        }
        var headers = new Headers(response.headers);
        headers.delete("content-encoding");
        headers.delete("content-length");
        rebuilt = new Response(combined, {
          status: response.status,
          statusText: response.statusText,
          headers: headers
        });
      } else {
        var rawBuf = await response.arrayBuffer();
        loadedBytes += rawBuf.byteLength;
        emitProgress("downloading", false);
        var fallbackHeaders = new Headers(response.headers);
        fallbackHeaders.delete("content-encoding");
        fallbackHeaders.delete("content-length");
        rebuilt = new Response(rawBuf, {
          status: response.status,
          statusText: response.statusText,
          headers: fallbackHeaders
        });
      }

      if (cache) {
        try {
          await cache.put(url, rebuilt.clone());
        } catch (_) {}
      }

      return rebuilt;
    }

    try {
      emitProgress("downloading", true);

      // 1. Fetch & load pyodide.js via Blob URL so it is cached for offline reuse
      var pyodideJsUrl = indexURL + "pyodide.js";
      var pyodideJsResp = await cachedFetch(pyodideJsUrl);
      var pyodideJsText = await pyodideJsResp.text();
      var pyodideJsBlob = new Blob([pyodideJsText], { type: "application/javascript" });
      var pyodideJsBlobUrl = URL.createObjectURL(pyodideJsBlob);
      blobUrlsToRevoke.push(pyodideJsBlobUrl);

      if (!nativeImportScripts) {
        throw new Error("importScripts is unavailable in this Web Worker.");
      }
      nativeImportScripts(pyodideJsBlobUrl);

      // 2. Best-effort prefetch of pyodide.asm.js for offline reuse
      var asmBlobUrl = null;
      try {
        var asmResp = await cachedFetch(indexURL + "pyodide.asm.js");
        var asmText = await asmResp.text();
        var asmBlob = new Blob([asmText], { type: "application/javascript" });
        asmBlobUrl = URL.createObjectURL(asmBlob);
        blobUrlsToRevoke.push(asmBlobUrl);
      } catch (_) {
        asmBlobUrl = null;
      }

      // Redirect fetch & pyodide.asm.js importScripts through cached loaders during init
      self.fetch = cachedFetch;
      if (asmBlobUrl) {
        self.importScripts = function () {
          var mapped = [];
          for (var k = 0; k < arguments.length; k++) {
            var arg = arguments[k];
            if (typeof arg === "string" && /pyodide\\.asm\\.js(\\?.*)?$/.test(arg)) {
              mapped.push(asmBlobUrl);
            } else {
              mapped.push(arg);
            }
          }
          return nativeImportScripts.apply(self, mapped);
        };
      }

      if (typeof self.loadPyodide !== "function") {
        throw new Error("loadPyodide was not exposed by pyodide.js.");
      }

      emitProgress("initializing", true);
      pyodideInstance = await self.loadPyodide({ indexURL: indexURL });

      await pyodideInstance.runPythonAsync(PYTHON_RUNNER_BOOTSTRAP);
      runHelper = pyodideInstance.globals.get("_codelearn_run");

      cleanupTempUrls();
      lockDownNetworkApis();

      if (hostPostMessage) {
        hostPostMessage({ type: "ready" });
      }
    } catch (err) {
      cleanupTempUrls();
      var detail = err instanceof Error ? err.message : String(err);
      var offline = (typeof navigator !== "undefined" && navigator.onLine === false) ||
        /failed to fetch|networkerror|load failed|err_internet_disconnected/i.test(detail);
      if (hostPostMessage) {
        hostPostMessage({
          type: "init_error",
          message: detail,
          isOffline: offline
        });
      }
    }
  }

  function handleRun(msg) {
    if (!pyodideInstance || !runHelper) {
      if (hostPostMessage) {
        hostPostMessage({
          type: "done",
          runId: msg.runId,
          stdout: "",
          stderr: "Pyodide runtime is not initialized.",
          stdoutOverflowed: false,
          stderrOverflowed: false,
          isCompileError: false,
          exitCode: 1,
          errorMessage: "Pyodide runtime is not initialized."
        });
      }
      return;
    }

    var lastPartialSentAt = 0;
    function onPartial(stdout, stderr) {
      var now = Date.now();
      if (hostPostMessage && now - lastPartialSentAt >= 50) {
        lastPartialSentAt = now;
        hostPostMessage({
          type: "partial",
          runId: msg.runId,
          stdout: String(stdout || ""),
          stderr: String(stderr || "")
        });
      }
    }

    var pyResult = null;
    try {
      pyResult = runHelper(
        String(msg.code || ""),
        typeof msg.stdin === "string" ? msg.stdin : "",
        msg.stdoutMaxBytes || 131072,
        msg.stderrMaxBytes || 131072,
        onPartial
      );
      var jsResult = pyResult && typeof pyResult.toJs === "function"
        ? pyResult.toJs({ dict_converter: Object.fromEntries })
        : pyResult;

      if (hostPostMessage) {
        hostPostMessage({
          type: "done",
          runId: msg.runId,
          stdout: String((jsResult && jsResult.stdout) || ""),
          stderr: String((jsResult && jsResult.stderr) || ""),
          stdoutOverflowed: Boolean(jsResult && jsResult.stdoutOverflowed),
          stderrOverflowed: Boolean(jsResult && jsResult.stderrOverflowed),
          isCompileError: Boolean(jsResult && jsResult.isCompileError),
          exitCode: jsResult && typeof jsResult.exitCode === "number" ? jsResult.exitCode : 0,
          errorMessage: jsResult && jsResult.errorMessage ? String(jsResult.errorMessage) : null
        });
      }
    } catch (err) {
      var errMsg = err instanceof Error ? err.message : String(err);
      if (hostPostMessage) {
        hostPostMessage({
          type: "done",
          runId: msg.runId,
          stdout: "",
          stderr: errMsg,
          stdoutOverflowed: false,
          stderrOverflowed: false,
          isCompileError: false,
          exitCode: 1,
          errorMessage: errMsg
        });
      }
    } finally {
      if (pyResult && typeof pyResult.destroy === "function") {
        try {
          pyResult.destroy();
        } catch (_) {}
      }
    }
  }

  self.onmessage = function (event) {
    var msg = event && event.data;
    if (!msg) return;
    if (msg.type === "init") {
      void handleInit(msg);
      return;
    }
    if (msg.type === "run") {
      handleRun(msg);
    }
  };
})();
`;
}

export function createBrowserPyodideWorker(
  workerSource: string,
): PyodideIsolatedWorkerLike {
  if (
    typeof Worker === "undefined" ||
    typeof Blob === "undefined" ||
    typeof URL === "undefined" ||
    typeof URL.createObjectURL !== "function"
  ) {
    throw new PyodideUnavailableError();
  }

  const blob = new Blob([workerSource], { type: "application/javascript" });
  const blobUrl = URL.createObjectURL(blob);
  const worker = new Worker(blobUrl, { name: "codelearn-pyodide-sandbox" });

  let cleanedUp = false;
  const cleanup = () => {
    if (!cleanedUp) {
      cleanedUp = true;
      URL.revokeObjectURL(blobUrl);
    }
  };

  return {
    postMessage(message: PyodideWorkerInboundMessage) {
      worker.postMessage(message);
    },
    terminate() {
      worker.terminate();
      cleanup();
    },
    onMessage(handler: (data: PyodideWorkerOutboundMessage) => void) {
      worker.onmessage = (event: MessageEvent<PyodideWorkerOutboundMessage>) => {
        handler(event.data);
      };
    },
    onError(handler: (message: string) => void) {
      worker.onerror = (event: ErrorEvent) => {
        handler(event.message || "Unexpected Pyodide Web Worker error");
      };
    },
    cleanup,
  };
}

export interface PyodideWorkerAdapterOptions {
  workerFactory?: PyodideWorkerFactory;
  indexURL?: string;
  cacheName?: string;
  estimatedDownloadMb?: number;
  isOnline?: () => boolean;
  hasCachedRuntime?: () => Promise<boolean>;
  loadTimeoutMs?: number;
}

interface PendingRunState {
  runId: number;
  timeoutMs: number;
  timer: ReturnType<typeof setTimeout>;
  partialStdout: string;
  partialStderr: string;
  resolve: (output: PyodideExecutionOutput) => void;
}

/**
 * Dedicated Web Worker adapter that lazy-loads Pyodide only when `load()` is
 * called, reuses the initialized worker across test cases, and terminates it
 * immediately with `worker.terminate()` on timeout/infinite loop.
 */
export class PyodideWorkerAdapter implements PyodideRuntimeAdapter {
  private readonly workerFactory: PyodideWorkerFactory;
  private readonly indexURL: string;
  private readonly cacheName: string;
  private readonly estimatedDownloadMb: number;
  private readonly isOnline: () => boolean;
  private readonly hasCachedRuntime: () => Promise<boolean>;
  private readonly loadTimeoutMs: number;

  private worker: PyodideIsolatedWorkerLike | null = null;
  private ready = false;
  private loadPromise: Promise<void> | null = null;
  private loadListeners = new Set<(progress: PyodideLoadProgress) => void>();
  private runQueue: Promise<void> = Promise.resolve();
  private activeRun: PendingRunState | null = null;
  private nextRunId = 1;

  constructor(options: PyodideWorkerAdapterOptions = {}) {
    this.workerFactory = options.workerFactory ?? createBrowserPyodideWorker;
    this.indexURL = options.indexURL ?? PYODIDE_DEFAULT_INDEX_URL;
    this.cacheName = options.cacheName ?? PYODIDE_CACHE_NAME;
    this.estimatedDownloadMb =
      options.estimatedDownloadMb ?? PYODIDE_ESTIMATED_DOWNLOAD_MB;
    this.isOnline = options.isOnline ?? defaultIsOnline;
    this.hasCachedRuntime =
      options.hasCachedRuntime ??
      (() => hasCachedPyodideRuntime(this.indexURL, this.cacheName));
    this.loadTimeoutMs =
      options.loadTimeoutMs ?? PYODIDE_DEFAULT_LOAD_TIMEOUT_MS;
  }

  isReady(): boolean {
    return this.ready && this.worker !== null;
  }

  private emitLoadProgress(progress: PyodideLoadProgress): void {
    for (const listener of this.loadListeners) {
      listener(progress);
    }
  }

  private terminateActiveWorker(): void {
    const active = this.worker;
    this.worker = null;
    this.ready = false;
    this.loadPromise = null;

    if (active) {
      try {
        void active.terminate();
      } catch {
        // Best-effort worker termination
      }
      active.cleanup?.();
    }
  }

  async load(
    onProgress?: (progress: PyodideLoadProgress) => void,
  ): Promise<void> {
    if (onProgress) {
      this.loadListeners.add(onProgress);
    }

    if (this.isReady()) {
      if (onProgress) {
        this.loadListeners.delete(onProgress);
      }
      return;
    }

    if (this.loadPromise) {
      try {
        await this.loadPromise;
      } finally {
        if (onProgress) {
          this.loadListeners.delete(onProgress);
        }
      }
      return;
    }

    const totalBytes = this.estimatedDownloadMb * 1024 * 1024;

    const currentLoad = (async () => {
      if (!this.isOnline()) {
        const cached = await this.hasCachedRuntime();
        if (!cached) {
          throw new PyodideOfflineError(
            buildOfflineNotice(this.estimatedDownloadMb).en,
          );
        }
      }

      const worker = this.workerFactory(buildPyodideWorkerSource());
      this.worker = worker;

      await new Promise<void>((resolve, reject) => {
        let settled = false;

        const clearLoadTimer = () => {
          clearTimeout(loadTimer);
        };

        const failInit = (err: Error) => {
          if (settled) return;
          settled = true;
          clearLoadTimer();
          this.terminateActiveWorker();
          reject(err);
        };

        const loadTimer = setTimeout(() => {
          failInit(
            new Error(
              `Timed out while loading Pyodide after ${this.loadTimeoutMs} ms.`,
            ),
          );
        }, this.loadTimeoutMs);

        worker.onMessage((msg) => {
          if (this.worker !== worker) return;

          if (msg.type === "progress") {
            const safeTotal = Math.max(1, msg.totalBytes || totalBytes);
            const message: LocalizedText =
              msg.stage === "initializing"
                ? {
                    es: `Inicializando Python (Pyodide)... ${msg.percent}%`,
                    en: `Initializing Python (Pyodide)... ${msg.percent}%`,
                  }
                : {
                    es: `Descargando Pyodide (${formatMb(msg.loadedBytes)} / ${formatMb(safeTotal)} MB · ${msg.percent}%)...`,
                    en: `Downloading Pyodide (${formatMb(msg.loadedBytes)} / ${formatMb(safeTotal)} MB · ${msg.percent}%)...`,
                  };
            this.emitLoadProgress({
              stage: msg.stage,
              loadedBytes: msg.loadedBytes,
              totalBytes: safeTotal,
              percent: msg.percent,
              estimatedDownloadMb: this.estimatedDownloadMb,
              message,
            });
            return;
          }

          if (msg.type === "ready") {
            if (settled) return;
            settled = true;
            clearLoadTimer();
            this.ready = true;
            resolve();
            return;
          }

          if (msg.type === "init_error") {
            const offline =
              Boolean(msg.isOffline) ||
              !this.isOnline() ||
              isLikelyNetworkError(msg.message);
            failInit(
              offline
                ? new PyodideOfflineError(msg.message)
                : new Error(msg.message),
            );
            return;
          }

          if (msg.type === "partial") {
            if (this.activeRun && this.activeRun.runId === msg.runId) {
              this.activeRun.partialStdout = msg.stdout;
              this.activeRun.partialStderr = msg.stderr;
            }
            return;
          }

          if (msg.type === "done") {
            if (this.activeRun && this.activeRun.runId === msg.runId) {
              const finished = this.activeRun;
              this.activeRun = null;
              clearTimeout(finished.timer);
              finished.resolve({
                stdout: msg.stdout,
                stderr: msg.stderr,
                exitCode: msg.exitCode,
                timedOut: false,
                isCompileError: msg.isCompileError,
                stdoutOverflowed: msg.stdoutOverflowed,
                stderrOverflowed: msg.stderrOverflowed,
              });
            }
          }
        });

        worker.onError((errorMsg) => {
          if (this.worker !== worker) return;

          if (!settled) {
            const offline = !this.isOnline() || isLikelyNetworkError(errorMsg);
            failInit(
              offline
                ? new PyodideOfflineError(errorMsg)
                : new Error(errorMsg),
            );
            return;
          }

          const running = this.activeRun;
          this.activeRun = null;
          this.terminateActiveWorker();
          if (running) {
            clearTimeout(running.timer);
            running.resolve({
              stdout: running.partialStdout,
              stderr: running.partialStderr
                ? `${running.partialStderr}\n${errorMsg}`
                : errorMsg,
              exitCode: 1,
              timedOut: false,
              isCompileError: false,
              stdoutOverflowed: false,
              stderrOverflowed: false,
            });
          }
        });

        worker.postMessage({
          type: "init",
          indexURL: this.indexURL,
          estimatedTotalBytes: totalBytes,
          cacheName: this.cacheName,
        });
      });
    })();

    this.loadPromise = currentLoad;

    try {
      await currentLoad;
    } catch (err) {
      if (this.loadPromise === currentLoad) {
        this.loadPromise = null;
      }
      throw err;
    } finally {
      if (onProgress) {
        this.loadListeners.delete(onProgress);
      }
    }
  }

  async runPython(params: {
    code: string;
    stdin: string;
    timeoutMs: number;
    stdoutMaxBytes?: number;
    stderrMaxBytes?: number;
  }): Promise<PyodideExecutionOutput> {
    let releaseQueue!: () => void;
    const prevQueue = this.runQueue;
    this.runQueue = new Promise<void>((resolve) => {
      releaseQueue = resolve;
    });

    await prevQueue;
    try {
      return await this.runPythonExclusive(params);
    } finally {
      releaseQueue();
    }
  }

  private async runPythonExclusive(params: {
    code: string;
    stdin: string;
    timeoutMs: number;
    stdoutMaxBytes?: number;
    stderrMaxBytes?: number;
  }): Promise<PyodideExecutionOutput> {
    const worker = this.worker;
    if (!worker || !this.ready) {
      return {
        stdout: "",
        stderr:
          "El runtime Pyodide no está inicializado. / Pyodide runtime is not initialized.",
        exitCode: null,
        timedOut: false,
        isCompileError: false,
        stdoutOverflowed: false,
        stderrOverflowed: false,
      };
    }

    const runId = this.nextRunId++;
    const timeoutMs = Math.max(1, params.timeoutMs);

    return new Promise<PyodideExecutionOutput>((resolve) => {
      const timer = setTimeout(() => {
        const running = this.activeRun;
        if (!running || running.runId !== runId) {
          return;
        }
        this.activeRun = null;
        this.terminateActiveWorker();

        const timeoutNotice = `Ejecución detenida: se superó el límite de tiempo de ${timeoutMs} ms (posible bucle infinito). / Execution terminated: exceeded ${timeoutMs} ms timeout (possible infinite loop).`;
        const combinedStderr = running.partialStderr
          ? `${running.partialStderr}\n${timeoutNotice}`
          : timeoutNotice;

        running.resolve({
          stdout: running.partialStdout,
          stderr: combinedStderr,
          exitCode: null,
          timedOut: true,
          isCompileError: false,
          stdoutOverflowed: false,
          stderrOverflowed: false,
        });
      }, timeoutMs);

      this.activeRun = {
        runId,
        timeoutMs,
        timer,
        partialStdout: "",
        partialStderr: "",
        resolve,
      };

      worker.postMessage({
        type: "run",
        runId,
        code: params.code,
        stdin: params.stdin,
        stdoutMaxBytes: params.stdoutMaxBytes ?? 128 * 1024,
        stderrMaxBytes: params.stderrMaxBytes ?? 128 * 1024,
      });
    });
  }

  dispose(): void {
    if (this.activeRun) {
      const running = this.activeRun;
      this.activeRun = null;
      clearTimeout(running.timer);
      running.resolve({
        stdout: running.partialStdout,
        stderr:
          "Ejecución cancelada al cerrar el worker de Python. / Execution canceled when closing Python worker.",
        exitCode: null,
        timedOut: false,
      });
    }
    this.terminateActiveWorker();
  }
}

export interface PythonPyodideRunnerOptions {
  adapter?: PyodideRuntimeAdapter;
  workerFactory?: PyodideWorkerFactory;
  indexURL?: string;
  cacheName?: string;
  isOnline?: () => boolean;
  hasCachedRuntime?: () => Promise<boolean>;
  loadTimeoutMs?: number;
  autoLoadOnExecute?: boolean;
  estimatedDownloadMb?: number;
  now?: () => number;
}

export class PythonPyodideRunner implements LanguageRunner {
  readonly runnerKind = "pyodide_lazy" as const;

  private readonly adapter: PyodideRuntimeAdapter;
  private readonly autoLoadOnExecute: boolean;
  private readonly estimatedDownloadMb: number;
  private readonly now: () => number;
  private readonly listeners = new Set<(progress: PyodideLoadProgress) => void>();
  private loadState: PyodideLoadProgress;

  constructor(options: PythonPyodideRunnerOptions = {}) {
    this.estimatedDownloadMb =
      options.estimatedDownloadMb ?? PYODIDE_ESTIMATED_DOWNLOAD_MB;
    this.autoLoadOnExecute = options.autoLoadOnExecute ?? true;
    this.now = options.now ?? (() => Date.now());
    this.adapter =
      options.adapter ??
      new PyodideWorkerAdapter({
        workerFactory: options.workerFactory,
        indexURL: options.indexURL,
        cacheName: options.cacheName,
        estimatedDownloadMb: this.estimatedDownloadMb,
        isOnline: options.isOnline,
        hasCachedRuntime: options.hasCachedRuntime,
        loadTimeoutMs: options.loadTimeoutMs,
      });
    this.loadState = {
      stage: "idle",
      loadedBytes: 0,
      totalBytes: this.estimatedDownloadMb * 1024 * 1024,
      percent: 0,
      estimatedDownloadMb: this.estimatedDownloadMb,
      message: {
        es: `Python (Pyodide) se descarga bajo demanda (~${this.estimatedDownloadMb} MB) la primera vez que pulsas Ejecutar.`,
        en: `Python (Pyodide) downloads on demand (~${this.estimatedDownloadMb} MB) the first time you press Run.`,
      },
    };
  }

  private emitLoadState(next: PyodideLoadProgress): void {
    this.loadState = { ...next };
    for (const listener of this.listeners) {
      listener(this.loadState);
    }
  }

  subscribeLoadState(
    listener: (progress: PyodideLoadProgress) => void,
  ): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Returns a referentially stable snapshot suitable for `useSyncExternalStore`.
   */
  getLoadStateSnapshot(): Readonly<PyodideLoadProgress> {
    return this.loadState;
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
    return this.adapter.isReady();
  }

  dispose(): void {
    void this.adapter.dispose?.();
    this.emitLoadState({
      stage: "idle",
      loadedBytes: 0,
      totalBytes: this.estimatedDownloadMb * 1024 * 1024,
      percent: 0,
      estimatedDownloadMb: this.estimatedDownloadMb,
      message: {
        es: `Python (Pyodide) se descarga bajo demanda (~${this.estimatedDownloadMb} MB) la primera vez que pulsas Ejecutar.`,
        en: `Python (Pyodide) downloads on demand (~${this.estimatedDownloadMb} MB) the first time you press Run.`,
      },
    });
  }

  /**
   * Lazy-loads Pyodide with explicit confirmation and structured progress
   * reporting. Never starts the ~14 MB download silently before user action.
   */
  async prepare(options?: {
    confirmDownload?: boolean;
    onProgress?: (progress: PyodideLoadProgress) => void;
  }): Promise<PyodideLoadProgress> {
    const emit = (next: PyodideLoadProgress) => {
      this.emitLoadState(next);
      options?.onProgress?.({ ...this.loadState });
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

    if (this.adapter.isReady()) {
      emit({
        stage: "ready",
        loadedBytes: totalBytes,
        totalBytes,
        percent: 100,
        estimatedDownloadMb: this.estimatedDownloadMb,
        message: {
          es: "Python (Pyodide) listo en tu navegador (funciona sin conexión).",
          en: "Python (Pyodide) ready in your browser (works offline).",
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
          es: "Python (Pyodide) listo en tu navegador (funciona sin conexión).",
          en: "Python (Pyodide) ready in your browser (works offline).",
        },
      });
    } catch (err) {
      if (err instanceof PyodideOfflineError) {
        emit({
          stage: "offline",
          loadedBytes: 0,
          totalBytes,
          percent: 0,
          estimatedDownloadMb: this.estimatedDownloadMb,
          message: buildOfflineNotice(this.estimatedDownloadMb),
        });
      } else if (err instanceof PyodideUnavailableError) {
        emit({
          stage: "unavailable",
          loadedBytes: 0,
          totalBytes,
          percent: 0,
          estimatedDownloadMb: this.estimatedDownloadMb,
          message: {
            es: "Este entorno no admite Web Workers para ejecutar Pyodide en el navegador.",
            en: "This environment does not support Web Workers for running Pyodide in the browser.",
          },
        });
      } else {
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
    }

    return this.getLoadState();
  }

  async execute(context: RunnerExecutionContext): Promise<RunnerExecutionOutput> {
    const startedAt = this.now();

    // 1. Validate source_max_kb BEFORE downloading Pyodide or spawning any worker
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

    // 2. Lazy-load Pyodide on first execution when enabled
    if (!this.adapter.isReady()) {
      if (!this.autoLoadOnExecute) {
        const notice: LocalizedText = {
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

      const loadState = await this.prepare({ confirmDownload: true });
      if (loadState.stage !== "ready") {
        return {
          result: ExecutionResultSchema.parse({
            status: "runtime_error",
            stdout: "",
            stderr: `${loadState.message.es} / ${loadState.message.en}`,
            exitCode: null,
            durationMs: Math.max(0, this.now() - startedAt),
            truncated: false,
            testResults: [],
            passedTests: 0,
            totalTests: context.testCases.length,
            executedAt: new Date(this.now()).toISOString(),
          }),
          cacheable: false,
          honestNotice: loadState.message,
        };
      }
    }

    const timeoutMs = context.overrideTimeoutMs ?? context.limits.timeout_ms;
    const stdoutMaxBytes =
      context.overrideStdoutMaxBytes ?? context.limits.stdout_max_kb * 1024;
    const stderrMaxBytes =
      context.overrideStderrMaxBytes ?? context.limits.stderr_max_kb * 1024;
    const stdoutLimitLabel =
      context.overrideStdoutMaxBytes !== undefined
        ? `${context.overrideStdoutMaxBytes} B`
        : `${context.limits.stdout_max_kb} KB`;
    const stderrLimitLabel =
      context.overrideStderrMaxBytes !== undefined
        ? `${context.overrideStderrMaxBytes} B`
        : `${context.limits.stderr_max_kb} KB`;

    // Measure code execution separately from initial ~14 MB download
    const execStartedAt = this.now();
    const raw = await this.adapter.runPython({
      code: context.code,
      stdin: context.stdin,
      timeoutMs,
      stdoutMaxBytes,
      stderrMaxBytes,
    });
    const durationMs = Math.max(0, this.now() - execStartedAt);

    if (raw.timedOut) {
      this.emitLoadState({
        stage: "idle",
        loadedBytes: 0,
        totalBytes: this.estimatedDownloadMb * 1024 * 1024,
        percent: 0,
        estimatedDownloadMb: this.estimatedDownloadMb,
        message: {
          es: "El worker de Python se reinició tras un tiempo límite excedido. Se recargará rápidamente desde caché en la próxima ejecución.",
          en: "The Python worker was reset after timing out. It will reload quickly from cache on the next run.",
        },
      });
    } else if (!this.adapter.isReady()) {
      this.emitLoadState({
        stage: "idle",
        loadedBytes: 0,
        totalBytes: this.estimatedDownloadMb * 1024 * 1024,
        percent: 0,
        estimatedDownloadMb: this.estimatedDownloadMb,
        message: {
          es: `Python (Pyodide) se descarga bajo demanda (~${this.estimatedDownloadMb} MB) la primera vez que pulsas Ejecutar.`,
          en: `Python (Pyodide) downloads on demand (~${this.estimatedDownloadMb} MB) the first time you press Run.`,
        },
      });
    }

    const stdoutTrunc = truncateOutputByBytes(
      raw.stdout,
      stdoutMaxBytes,
      "stdout",
      stdoutLimitLabel,
    );
    const stderrTrunc = truncateOutputByBytes(
      raw.stderr,
      stderrMaxBytes,
      "stderr",
      stderrLimitLabel,
    );

    const truncated =
      stdoutTrunc.truncated ||
      stderrTrunc.truncated ||
      Boolean(raw.stdoutOverflowed) ||
      Boolean(raw.stderrOverflowed);

    let finalStdout = stdoutTrunc.output;
    if (raw.stdoutOverflowed && !stdoutTrunc.truncated) {
      finalStdout = truncateOutputByBytes(
        `${raw.stdout} `,
        Math.max(1, getUtf8ByteLength(raw.stdout)),
        "stdout",
        stdoutLimitLabel,
      ).output;
    }
    let finalStderr = stderrTrunc.output;
    if (raw.stderrOverflowed && !stderrTrunc.truncated) {
      finalStderr = truncateOutputByBytes(
        `${raw.stderr} `,
        Math.max(1, getUtf8ByteLength(raw.stderr)),
        "stderr",
        stderrLimitLabel,
      ).output;
    }

    const evalSummary = evaluateTestCases(
      finalStdout,
      context.testCases,
      durationMs,
    );

    let status: ExecutionResult["status"];
    if (raw.timedOut) {
      status = "timeout";
    } else if (raw.isCompileError) {
      status = "compile_error";
    } else if (raw.exitCode !== 0) {
      status = "runtime_error";
    } else if (truncated && context.testCases.length === 0) {
      status = "output_limit";
    } else if (
      context.testCases.length > 0 &&
      evalSummary.passedTests < evalSummary.totalTests
    ) {
      status = "failed";
    } else {
      status = "passed";
    }

    return {
      result: ExecutionResultSchema.parse({
        status,
        stdout: finalStdout,
        stderr: finalStderr,
        exitCode: raw.timedOut ? null : raw.exitCode,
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
