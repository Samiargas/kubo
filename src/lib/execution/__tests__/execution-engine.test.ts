import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { Worker as NodeWorker } from "node:worker_threads";

import { UniversalLessonSchema } from "@/lib/contracts";
import { executeUniversalLesson } from "@/lib/workspace/lesson-runner";
import { buildJavaScriptWorkerSource } from "../runners/javascript-worker-runner";
import {
  assertSafeSandboxAttribute,
  buildPyodideWorkerSource,
  buildSafeHtmlCssPreview,
  computeExecutionCacheHash,
  createExecutionEngine,
  createLanguagePackRegistry,
  ExecutionResultCache,
  handleJsonStdioV1Execute,
  HTML_CSS_IFRAME_SANDBOX,
  JavaScriptWorkerRunner,
  LanguagePackManifestSchema,
  LocalExecutionRateLimiter,
  PythonPyodideRunner,
  REMOTE_PROTOCOL_VERSION,
  REMOTE_SANDBOX_LANGUAGES,
  sha256Hex,
  SqlWasmRunner,
  truncateOutput,
  truncateOutputByBytes,
  type IsolatedWorkerLike,
  type PyodideIsolatedWorkerLike,
  type PyodideLoadProgress,
  type PyodideWorkerFactory,
  type PyodideWorkerInboundMessage,
  type PyodideWorkerOutboundMessage,
  type WorkerFactory,
  type WorkerOutboundMessage,
  type WorkerRunMessage,
} from "../index";

/**
 * Real Node `worker_threads` adapter for `JavaScriptWorkerRunner`, executing
 * the exact same browser worker script (`buildJavaScriptWorkerSource`) inside
 * an isolated OS worker thread so infinite loops and `worker.terminate()` are
 * tested for real.
 */
function createNodeThreadWorkerFactory(onTerminate?: () => void): WorkerFactory {
  return (workerSource: string): IsolatedWorkerLike => {
    const shimmedSource = `
const { parentPort } = require("node:worker_threads");
const self = globalThis;
self.postMessage = (data) => parentPort.postMessage(data);
parentPort.on("message", (data) => {
  if (typeof self.onmessage === "function") {
    self.onmessage({ data });
  }
});
${workerSource}
`;
    const thread = new NodeWorker(shimmedSource, { eval: true });
    let terminated = false;

    return {
      postMessage(message: WorkerRunMessage) {
        thread.postMessage(message);
      },
      terminate() {
        if (!terminated) {
          terminated = true;
          onTerminate?.();
        }
        return thread.terminate();
      },
      onMessage(handler: (data: WorkerOutboundMessage) => void) {
        thread.on("message", (data: WorkerOutboundMessage) => {
          handler(data);
        });
      },
      onError(handler: (message: string) => void) {
        thread.on("error", (err: Error) => {
          handler(err.message);
        });
      },
    };
  };
}

/**
 * Real Node `worker_threads` adapter speaking the exact
 * `PyodideWorkerInboundMessage` / `PyodideWorkerOutboundMessage` protocol so
 * lazy loading, progress reporting, stdout/stderr/stdin, truncation, and real
 * OS-thread `worker.terminate()` on infinite loops are exercised deterministically.
 */
function createNodePyodideWorkerFactory(options?: {
  onSpawn?: () => void;
  onTerminate?: () => void;
  simulateInitFailure?: { message: string; isOffline?: boolean };
}): PyodideWorkerFactory {
  const workerScript = `
const { parentPort } = require("node:worker_threads");
const initFailure = ${JSON.stringify(options?.simulateInitFailure ?? null)};

parentPort.on("message", (msg) => {
  if (!msg) return;

  if (msg.type === "init") {
    const total = msg.estimatedTotalBytes || 14 * 1024 * 1024;
    parentPort.postMessage({
      type: "progress",
      stage: "downloading",
      loadedBytes: Math.round(total * 0.45),
      totalBytes: total,
      percent: 45,
    });
    if (initFailure) {
      parentPort.postMessage({
        type: "init_error",
        message: initFailure.message,
        isOffline: Boolean(initFailure.isOffline),
      });
      return;
    }
    parentPort.postMessage({
      type: "progress",
      stage: "initializing",
      loadedBytes: total,
      totalBytes: total,
      percent: 94,
    });
    parentPort.postMessage({ type: "ready" });
    return;
  }

  if (msg.type === "run") {
    const code = String(msg.code || "");
    const stdin = String(msg.stdin || "");

    if (code.includes("while True:")) {
      parentPort.postMessage({
        type: "partial",
        runId: msg.runId,
        stdout: "loop-start\\n",
        stderr: "",
      });
      while (true) {}
    }

    if (code.includes("SYNTAX_ERR")) {
      parentPort.postMessage({
        type: "done",
        runId: msg.runId,
        stdout: "",
        stderr: "SyntaxError: invalid syntax\\n",
        stdoutOverflowed: false,
        stderrOverflowed: false,
        isCompileError: true,
        exitCode: 1,
        errorMessage: "SyntaxError: invalid syntax",
      });
      return;
    }

    if (code.includes("RUNTIME_ERR")) {
      parentPort.postMessage({
        type: "done",
        runId: msg.runId,
        stdout: "",
        stderr: "TypeError: ord() expected a character\\n",
        stdoutOverflowed: false,
        stderrOverflowed: false,
        isCompileError: false,
        exitCode: 1,
        errorMessage: "TypeError: ord() expected a character",
      });
      return;
    }

    if (code.includes("OVERFLOW_STDOUT")) {
      const longOut = "🚀".repeat(300) + "\\n";
      parentPort.postMessage({
        type: "done",
        runId: msg.runId,
        stdout: longOut,
        stderr: "",
        stdoutOverflowed: true,
        stderrOverflowed: false,
        isCompileError: false,
        exitCode: 0,
        errorMessage: null,
      });
      return;
    }

    if (code.includes("ECHO_STDIN")) {
      parentPort.postMessage({
        type: "done",
        runId: msg.runId,
        stdout: "STDIN:" + stdin + "\\n",
        stderr: "WARN:sample\\n",
        stdoutOverflowed: false,
        stderrOverflowed: false,
        isCompileError: false,
        exitCode: 0,
        errorMessage: null,
      });
      return;
    }

    // Minimal real evaluators for the 5 universal lessons' reference solutions
    if (code.includes("ch.encode(\\"utf-8\\")")) {
      const ch = stdin.replace(/[\\r\\n]+$/, "");
      const cp = ch.codePointAt(0);
      const category = cp <= 0x7f ? "ASCII" : "NO_ASCII";
      const unicodeHex = "U+" + cp.toString(16).toUpperCase().padStart(4, "0");
      const bytes = Array.from(Buffer.from(ch, "utf8"));
      const hexBytes = bytes.map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
      parentPort.postMessage({
        type: "done",
        runId: msg.runId,
        stdout: ch + " | " + category + " | " + unicodeHex + " | " + hexBytes + " | " + bytes.length + "B\\n",
        stderr: "",
        stdoutOverflowed: false,
        stderrOverflowed: false,
        isCompileError: false,
        exitCode: 0,
        errorMessage: null,
      });
      return;
    }

    if (code.includes("tiene_descuento")) {
      const lines = stdin.trim().split(/\\r?\\n/);
      const producto = lines[0].trim();
      const precio = Number.parseFloat(lines[1].trim());
      const cantidad = Number.parseInt(lines[2].trim(), 10);
      const tiene = lines[3].trim() === "true";
      const subtotal = precio * cantidad;
      const total = subtotal - (tiene ? subtotal * 0.1 : 0);
      parentPort.postMessage({
        type: "done",
        runId: msg.runId,
        stdout: producto + ": " + cantidad + " x " + precio.toFixed(2) + " = " + total.toFixed(2) + " (descuento: " + (tiene ? "si" : "no") + ")\\n",
        stderr: "",
        stdoutOverflowed: false,
        stderrOverflowed: false,
        isCompileError: false,
        exitCode: 0,
        errorMessage: null,
      });
      return;
    }

    if (code.includes("tiene_boleto")) {
      const lines = stdin.trim().split(/\\r?\\n/);
      const edad = Number.parseInt(lines[0].trim(), 10);
      const conAdulto = lines[1].trim() === "true";
      const tieneBoleto = lines[2].trim() === "true";
      const out = !tieneBoleto
        ? "DENEGADO: sin boleto"
        : edad >= 18
          ? "PERMITIDO: entrada general"
          : edad >= 13 && conAdulto
            ? "PERMITIDO: con adulto"
            : "DENEGADO: edad insuficiente";
      parentPort.postMessage({
        type: "done",
        runId: msg.runId,
        stdout: out + "\\n",
        stderr: "",
        stdoutOverflowed: false,
        stderrOverflowed: false,
        isCompileError: false,
        exitCode: 0,
        errorMessage: null,
      });
      return;
    }

    if (code.includes("calidos")) {
      const temps = stdin.trim().split(/\\s+/).map((x) => Number.parseInt(x, 10));
      let suma = 0;
      let calidos = 0;
      let max = temps[0];
      for (const t of temps) {
        suma += t;
        if (t >= 20) calidos += 1;
        if (t > max) max = t;
      }
      parentPort.postMessage({
        type: "done",
        runId: msg.runId,
        stdout: "total=" + temps.length + " suma=" + suma + " calidos=" + calidos + " max=" + max + "\\n",
        stderr: "",
        stdoutOverflowed: false,
        stderrOverflowed: false,
        isCompileError: false,
        exitCode: 0,
        errorMessage: null,
      });
      return;
    }

    if (code.includes("calcular_promedio")) {
      const notas = stdin.trim().split(/\\s+/).map((x) => Number.parseInt(x, 10));
      const prom = notas.reduce((a, b) => a + b, 0) / notas.length;
      const nivel = prom >= 90 ? "Excelente" : prom >= 75 ? "Bueno" : prom >= 60 ? "Suficiente" : "Por mejorar";
      parentPort.postMessage({
        type: "done",
        runId: msg.runId,
        stdout: "Promedio: " + prom.toFixed(1) + " | Nivel: " + nivel + "\\n",
        stderr: "",
        stdoutOverflowed: false,
        stderrOverflowed: false,
        isCompileError: false,
        exitCode: 0,
        errorMessage: null,
      });
      return;
    }

    parentPort.postMessage({
      type: "done",
      runId: msg.runId,
      stdout: "ok\\n",
      stderr: "",
      stdoutOverflowed: false,
      stderrOverflowed: false,
      isCompileError: false,
      exitCode: 0,
      errorMessage: null,
    });
  }
});
`;

  return (source: string): PyodideIsolatedWorkerLike => {
    assert.ok(source.includes("loadPyodide"), "Expected real Pyodide worker script");
    assert.ok(source.includes("lockDownNetworkApis"), "Expected network lockdown in Pyodide worker");
    options?.onSpawn?.();

    const thread = new NodeWorker(workerScript, { eval: true });
    let terminated = false;

    return {
      postMessage(message: PyodideWorkerInboundMessage) {
        thread.postMessage(message);
      },
      terminate() {
        if (!terminated) {
          terminated = true;
          options?.onTerminate?.();
        }
        return thread.terminate();
      },
      onMessage(handler: (data: PyodideWorkerOutboundMessage) => void) {
        thread.on("message", (data: PyodideWorkerOutboundMessage) => {
          handler(data);
        });
      },
      onError(handler: (message: string) => void) {
        thread.on("error", (err: Error) => {
          handler(err.message);
        });
      },
    };
  };
}

describe("LanguagePackRegistry & Schema Limits", () => {
  it("loads and validates all declarative packs with honest statuses", () => {
    const registry = createLanguagePackRegistry();
    const allPacks = registry.listAll();

    assert.equal(allPacks.length, 15);

    const localInstantIds = registry
      .listByStatus("local_instant")
      .map((p) => p.language_id)
      .sort();
    assert.deepEqual(localInstantIds, ["html_css", "javascript"]);

    const localOnDemandIds = registry
      .listByStatus("local_on_demand")
      .map((p) => p.language_id)
      .sort();
    assert.deepEqual(localOnDemandIds, ["python", "sql"]);

    const pythonPack = registry.getByLanguageId("python")!;
    assert.equal(pythonPack.status, "local_on_demand");
    assert.equal(pythonPack.runner, "pyodide_lazy");
    assert.equal(pythonPack.honest_metadata.wave, 2);
    assert.equal(pythonPack.honest_metadata.ready_for_execution, true);
    assert.equal(pythonPack.honest_metadata.requires_initial_download, true);
    assert.ok(!/Oleada 1|Wave 1/i.test(pythonPack.honest_metadata.notice.es));
    assert.ok(!/Oleada 1|Wave 1/i.test(pythonPack.honest_metadata.notice.en));

    const logicOnlyIds = registry
      .listByStatus("logic_only")
      .map((p) => p.language_id);
    assert.deepEqual(logicOnlyIds, ["logic_foundations"]);

    const serverSandboxIds = registry
      .listByStatus("server_sandbox")
      .map((p) => p.language_id)
      .sort();
    assert.deepEqual(serverSandboxIds, [...REMOTE_SANDBOX_LANGUAGES].sort());

    for (const pack of allPacks) {
      assert.equal(pack.limits.network, "disabled");
      assert.ok(
        pack.limits.compile_timeout_ms >= 5000 &&
          pack.limits.compile_timeout_ms <= 10000,
      );
      assert.ok(pack.limits.timeout_ms >= 2000 && pack.limits.timeout_ms <= 5000);
      assert.ok(pack.limits.cpu_quota >= 0.5 && pack.limits.cpu_quota <= 1);
      assert.ok(pack.limits.pids_limit >= 32 && pack.limits.pids_limit <= 64);
      assert.ok(pack.limits.disk_tmp_mb >= 16 && pack.limits.disk_tmp_mb <= 64);
      assert.ok(
        pack.limits.source_max_kb >= 16 && pack.limits.source_max_kb <= 64,
      );
      assert.ok(
        pack.limits.stdout_max_kb >= 64 && pack.limits.stdout_max_kb <= 256,
      );
      assert.ok(
        pack.limits.stderr_max_kb >= 64 && pack.limits.stderr_max_kb <= 256,
      );
      assert.ok(
        pack.limits.rate_limit_per_min >= 10 &&
          pack.limits.rate_limit_per_min <= 20,
      );
      if (!pack.heavy_toolchain) {
        assert.ok(pack.limits.memory_mb <= 256);
      } else {
        assert.ok(pack.limits.memory_mb <= 512);
      }
    }
  });

  it("rejects memory_mb > 256 when heavy_toolchain is false", () => {
    const registry = createLanguagePackRegistry();
    const jsPack = registry.getByLanguageId("javascript")!;
    const invalidPack = {
      ...jsPack,
      heavy_toolchain: false,
      limits: {
        ...jsPack.limits,
        memory_mb: 512,
      },
    };

    const parsed = LanguagePackManifestSchema.safeParse(invalidPack);
    assert.equal(parsed.success, false);
  });
});

describe("JavaScriptWorkerRunner: Timeout, Console Capture, Source Size & Truncation", () => {
  it("captures console.log and evaluates test cases cleanly", async () => {
    const registry = createLanguagePackRegistry();
    const jsPack = registry.getByLanguageId("javascript")!;
    const runner = new JavaScriptWorkerRunner({
      workerFactory: createNodeThreadWorkerFactory(),
    });

    const out = await runner.execute({
      pack: jsPack,
      code: 'const n = 21;\nconsole.log("Hola", n * 2);',
      lessonId: "js-intro-1",
      stdin: "",
      testCases: [
        {
          id: "tc-1",
          name: { es: "Salida básica", en: "Basic output" },
          input: "",
          expectedOutput: "Hola 42",
          comparison: "trimmed",
          hidden: false,
          weight: 1,
        },
      ],
      limits: jsPack.limits,
    });

    assert.equal(out.result.status, "passed");
    assert.equal(out.result.stdout.trim(), "Hola 42");
    assert.equal(out.result.stderr, "");
    assert.equal(out.result.passedTests, 1);
    assert.equal(out.result.totalTests, 1);
    assert.equal(out.result.truncated, false);
  });

  it("kills infinite loops with worker.terminate() once timeout_ms is exceeded", async () => {
    const registry = createLanguagePackRegistry();
    const jsPack = registry.getByLanguageId("javascript")!;
    let terminateCalls = 0;

    const runner = new JavaScriptWorkerRunner({
      workerFactory: createNodeThreadWorkerFactory(() => {
        terminateCalls += 1;
      }),
    });

    const startedAt = Date.now();
    const out = await runner.execute({
      pack: jsPack,
      code: "while (true) {}",
      lessonId: "js-infinite-loop",
      stdin: "",
      testCases: [],
      limits: jsPack.limits,
      overrideTimeoutMs: 150,
    });
    const elapsedMs = Date.now() - startedAt;

    assert.equal(out.result.status, "timeout");
    assert.equal(out.result.exitCode, null);
    assert.equal(terminateCalls, 1);
    assert.match(out.result.stderr, /150 ms/);
    assert.ok(
      elapsedMs < 2000,
      `Expected fast termination after 150ms timeout, took ${elapsedMs}ms`,
    );
  });

  it("validates source_max_kb BEFORE spawning any worker", async () => {
    const registry = createLanguagePackRegistry();
    const jsPack = registry.getByLanguageId("javascript")!;
    let workerSpawned = false;

    const runner = new JavaScriptWorkerRunner({
      workerFactory: (src) => {
        workerSpawned = true;
        return createNodeThreadWorkerFactory()(src);
      },
    });

    const oversizedCode = `// ${"x".repeat(jsPack.limits.source_max_kb * 1024 + 128)}`;
    const out = await runner.execute({
      pack: jsPack,
      code: oversizedCode,
      lessonId: "js-oversized",
      stdin: "",
      testCases: [],
      limits: jsPack.limits,
    });

    assert.equal(workerSpawned, false);
    assert.equal(out.result.status, "compile_error");
    assert.match(out.result.stderr, /32 KB/);
  });

  it("truncates oversized stdout with a readable notice and sets truncated=true", async () => {
    const registry = createLanguagePackRegistry();
    const jsPack = registry.getByLanguageId("javascript")!;
    const runner = new JavaScriptWorkerRunner({
      workerFactory: createNodeThreadWorkerFactory(),
    });

    const out = await runner.execute({
      pack: jsPack,
      code: 'for (let i = 0; i < 400; i++) { console.log("linea-" + i + "-" + "A".repeat(40)); }',
      lessonId: "js-output-trunc",
      stdin: "",
      testCases: [],
      limits: jsPack.limits,
      overrideStdoutMaxBytes: 512,
    });

    assert.equal(out.result.truncated, true);
    assert.equal(out.result.status, "output_limit");
    assert.match(out.result.stdout, /truncada|truncated/i);
    assert.ok(Buffer.byteLength(out.result.stdout, "utf8") <= 512);
  });
});

describe("Output Truncation Utility", () => {
  it("preserves UTF-8 boundaries and adds readable truncation notice", () => {
    const emojiStream = "🚀".repeat(500); // 4 bytes each = 2000 bytes
    const truncated = truncateOutputByBytes(emojiStream, 256, "stdout", "256 B");

    assert.equal(truncated.truncated, true);
    assert.ok(truncated.finalBytes <= 256);
    assert.match(truncated.output, /Salida stdout truncada/);
    assert.ok(!truncated.output.includes("\uFFFD"));
  });

  it("does not modify output within KB limits", () => {
    const small = "ok\n";
    const res = truncateOutput(small, 64, "stderr");
    assert.equal(res.truncated, false);
    assert.equal(res.output, small);
  });
});

describe("Hash-based Execution Cache & Local Rate Limiter", () => {
  it("computes standard SHA-256 hashes over { language_id, version, code, lesson_id }", () => {
    const sample = "codelearn-sha256-check-🚀";
    const expectedSha = createHash("sha256").update(sample, "utf8").digest("hex");
    assert.equal(sha256Hex(sample), expectedSha);

    const baseKey = {
      language_id: "javascript",
      version: "1.0.0",
      code: 'console.log("hi")',
      lesson_id: "lesson-1",
    };

    const h1 = computeExecutionCacheHash(baseKey);
    const hSame = computeExecutionCacheHash({ ...baseKey });
    const hDiffLang = computeExecutionCacheHash({
      ...baseKey,
      language_id: "python",
    });
    const hDiffVersion = computeExecutionCacheHash({
      ...baseKey,
      version: "1.0.1",
    });
    const hDiffCode = computeExecutionCacheHash({
      ...baseKey,
      code: 'console.log("bye")',
    });
    const hDiffLesson = computeExecutionCacheHash({
      ...baseKey,
      lesson_id: "lesson-2",
    });

    assert.equal(h1, hSame);
    assert.equal(h1.length, 64);
    assert.notEqual(h1, hDiffLang);
    assert.notEqual(h1, hDiffVersion);
    assert.notEqual(h1, hDiffCode);
    assert.notEqual(h1, hDiffLesson);
  });

  it("caches execution results in ExecutionEngine and skips re-running worker on cache hit", async () => {
    let workerSpawns = 0;
    const jsRunner = new JavaScriptWorkerRunner({
      workerFactory: (src) => {
        workerSpawns += 1;
        return createNodeThreadWorkerFactory()(src);
      },
    });

    const engine = createExecutionEngine({
      runners: { js_worker: jsRunner },
    });

    const first = await engine.execute({
      language_id: "javascript",
      lesson_id: "lesson-cache-1",
      code: 'console.log("cached-value")',
    });
    const second = await engine.execute({
      language_id: "javascript",
      lesson_id: "lesson-cache-1",
      code: 'console.log("cached-value")',
    });

    assert.equal(first.cacheHit, false);
    assert.equal(second.cacheHit, true);
    assert.equal(first.cacheKey, second.cacheKey);
    assert.equal(second.result.stdout.trim(), "cached-value");
    assert.equal(workerSpawns, 1);

    // Changing lesson_id produces a cache miss
    const third = await engine.execute({
      language_id: "javascript",
      lesson_id: "lesson-cache-2",
      code: 'console.log("cached-value")',
    });
    assert.equal(third.cacheHit, false);
    assert.equal(workerSpawns, 2);
  });

  it("evicts expired entries based on TTL", () => {
    let nowMs = 1_000_000;
    const cache = new ExecutionResultCache({
      ttlMs: 5_000,
      now: () => nowMs,
    });

    const key = {
      language_id: "javascript",
      version: "1.0.0",
      code: "console.log(1)",
      lesson_id: "l1",
    };

    cache.set(key, {
      result: {
        status: "passed",
        stdout: "1\n",
        stderr: "",
        exitCode: 0,
        durationMs: 5,
        truncated: false,
        testResults: [],
        passedTests: 0,
        totalTests: 0,
        executedAt: new Date(nowMs).toISOString(),
      },
    });

    assert.notEqual(cache.get(key), null);
    nowMs += 5_001;
    assert.equal(cache.get(key), null);
  });

  it("enforces local per-minute and daily free-tier rate limits", () => {
    let nowMs = Date.UTC(2026, 11, 20, 12, 0, 0);
    const limiter = new LocalExecutionRateLimiter({ now: () => nowMs });
    const limits = { rate_limit_per_min: 10, daily_runs_free_tier: 12 };

    for (let i = 0; i < 10; i++) {
      assert.equal(limiter.consume("rust", limits).allowed, true);
    }

    const blockedMinute = limiter.consume("rust", limits);
    assert.equal(blockedMinute.allowed, false);
    assert.equal(blockedMinute.reason, "per_minute_limit");
    assert.ok(blockedMinute.retryAfterMs > 0);

    // Advance 61 seconds -> minute window clears, 2 daily runs remain
    nowMs += 61_000;
    assert.equal(limiter.consume("rust", limits).allowed, true);
    assert.equal(limiter.consume("rust", limits).allowed, true);

    const blockedDaily = limiter.consume("rust", limits);
    assert.equal(blockedDaily.allowed, false);
    assert.equal(blockedDaily.reason, "daily_free_tier_limit");
  });
});

describe("HTML/CSS Safe Preview, Deferred Runners & /api/execute (json_stdio_v1)", () => {
  it("generates safe iframe preview strictly with sandbox='allow-scripts' and no allow-same-origin", () => {
    const built = buildSafeHtmlCssPreview({
      html: '<base href="https://evil.example"><h1 class="t">Hola</h1>',
      css: ".t { color: teal; }",
    });

    assert.equal(built.valid, true);
    assert.equal(built.preview?.sandbox, HTML_CSS_IFRAME_SANDBOX);
    assert.equal(built.preview?.sandbox, "allow-scripts");
    assert.ok(!built.preview?.srcDoc.includes("<base"));
    assert.ok(built.preview?.srcDoc.includes("Content-Security-Policy"));
    assert.ok((built.preview?.warnings.length ?? 0) > 0);

    assert.throws(() =>
      assertSafeSandboxAttribute("allow-scripts allow-same-origin"),
    );
  });

  it("exposes honest lazy-loading download notice for Python Pyodide and SQL WASM", async () => {
    const pyRunner = new PythonPyodideRunner();
    const notice = pyRunner.getDownloadNotice();
    assert.ok(notice.estimatedDownloadMb > 0);
    assert.equal(notice.requiresUserConfirmation, true);

    const consentState = await pyRunner.prepare({ confirmDownload: false });
    assert.equal(consentState.stage, "consent_required");

    // In Node without Worker API or custom workerFactory, reports unavailable cleanly
    const unavailableState = await pyRunner.prepare({ confirmDownload: true });
    assert.equal(unavailableState.stage, "unavailable");

    const sqlRunner = new SqlWasmRunner();
    const registry = createLanguagePackRegistry();
    const sqlPack = registry.getByLanguageId("sql")!;
    const blockedSql = await sqlRunner.execute({
      pack: sqlPack,
      code: "ATTACH DATABASE 'foo.db' AS foo;",
      lessonId: "sql-1",
      stdin: "",
      testCases: [],
      limits: sqlPack.limits,
    });
    assert.equal(blockedSql.result.status, "compile_error");
  });

  it("responds with clear runner_unavailable status on /api/execute (json_stdio_v1) for all 10 remote languages", async () => {
    const registry = createLanguagePackRegistry();

    for (const languageId of REMOTE_SANDBOX_LANGUAGES) {
      const pack = registry.getByLanguageId(languageId)!;
      const response = await handleJsonStdioV1Execute({
        protocol: REMOTE_PROTOCOL_VERSION,
        language_id: languageId,
        version: pack.version,
        lesson_id: "lesson-remote-1",
        code: "// sample",
        stdin: "",
        limits: {
          compile_timeout_ms: pack.limits.compile_timeout_ms,
          timeout_ms: pack.limits.timeout_ms,
          memory_mb: pack.limits.memory_mb,
          cpu_quota: pack.limits.cpu_quota,
          pids_limit: pack.limits.pids_limit,
          disk_tmp_mb: pack.limits.disk_tmp_mb,
          source_max_kb: pack.limits.source_max_kb,
          stdout_max_kb: pack.limits.stdout_max_kb,
          stderr_max_kb: pack.limits.stderr_max_kb,
          network: "disabled",
        },
      });

      assert.equal(response.httpStatus, 503);
      assert.equal(response.body.protocol, "json_stdio_v1");
      assert.equal(response.body.language_id, languageId);
      assert.equal(response.body.status, "runner_unavailable");
      assert.equal(response.body.connected, false);
      assert.ok(response.body.message.es.length > 0);
      assert.ok(response.body.message.en.length > 0);
    }
  });
});

describe("PythonPyodideRunner (Wave 2): Lazy Worker, Progress, Stdin/Stdout/Stderr, Truncation, Timeout & Offline", () => {
  it("loads lazily only on first execution, reports progress, and reuses the worker", async () => {
    const registry = createLanguagePackRegistry();
    const pyPack = registry.getByLanguageId("python")!;
    let workerSpawns = 0;
    const stages: PyodideLoadProgress["stage"][] = [];

    const runner = new PythonPyodideRunner({
      workerFactory: createNodePyodideWorkerFactory({
        onSpawn: () => {
          workerSpawns += 1;
        },
      }),
    });

    const unsubscribe = runner.subscribeLoadState((p) => {
      stages.push(p.stage);
    });

    // Instantiating runner MUST NOT spawn a worker
    assert.equal(workerSpawns, 0);
    assert.equal(runner.isReady(), false);

    const first = await runner.execute({
      pack: pyPack,
      code: "ECHO_STDIN",
      lessonId: "py-1",
      stdin: "hola-py",
      testCases: [],
      limits: pyPack.limits,
    });

    assert.equal(workerSpawns, 1);
    assert.equal(runner.isReady(), true);
    assert.ok(stages.includes("downloading"));
    assert.ok(stages.includes("initializing"));
    assert.equal(stages[stages.length - 1], "ready");
    assert.equal(first.result.status, "passed");
    assert.equal(first.result.stdout.trim(), "STDIN:hola-py");
    assert.equal(first.result.stderr.trim(), "WARN:sample");

    // Second run reuses the warm worker without re-downloading
    const second = await runner.execute({
      pack: pyPack,
      code: "ECHO_STDIN",
      lessonId: "py-2",
      stdin: "segunda",
      testCases: [],
      limits: pyPack.limits,
    });
    assert.equal(workerSpawns, 1);
    assert.equal(second.result.stdout.trim(), "STDIN:segunda");

    unsubscribe();
    runner.dispose();
  });

  it("classifies SyntaxError as compile_error and runtime exceptions as runtime_error", async () => {
    const registry = createLanguagePackRegistry();
    const pyPack = registry.getByLanguageId("python")!;
    const runner = new PythonPyodideRunner({
      workerFactory: createNodePyodideWorkerFactory(),
    });

    const syntaxOut = await runner.execute({
      pack: pyPack,
      code: "SYNTAX_ERR",
      lessonId: "py-syntax",
      stdin: "",
      testCases: [],
      limits: pyPack.limits,
    });
    assert.equal(syntaxOut.result.status, "compile_error");
    assert.match(syntaxOut.result.stderr, /SyntaxError/);

    const runtimeOut = await runner.execute({
      pack: pyPack,
      code: "RUNTIME_ERR",
      lessonId: "py-runtime",
      stdin: "",
      testCases: [],
      limits: pyPack.limits,
    });
    assert.equal(runtimeOut.result.status, "runtime_error");
    assert.match(runtimeOut.result.stderr, /TypeError/);

    runner.dispose();
  });

  it("validates source_max_kb BEFORE spawning any Pyodide worker", async () => {
    const registry = createLanguagePackRegistry();
    const pyPack = registry.getByLanguageId("python")!;
    let workerSpawns = 0;

    const runner = new PythonPyodideRunner({
      workerFactory: createNodePyodideWorkerFactory({
        onSpawn: () => {
          workerSpawns += 1;
        },
      }),
    });

    const oversized = `# ${"a".repeat(pyPack.limits.source_max_kb * 1024 + 128)}`;
    const out = await runner.execute({
      pack: pyPack,
      code: oversized,
      lessonId: "py-oversized",
      stdin: "",
      testCases: [],
      limits: pyPack.limits,
    });

    assert.equal(workerSpawns, 0);
    assert.equal(out.result.status, "compile_error");
    assert.match(out.result.stderr, /32 KB/);
  });

  it("truncates oversized UTF-8 stdout cleanly and sets truncated=true", async () => {
    const registry = createLanguagePackRegistry();
    const pyPack = registry.getByLanguageId("python")!;
    const runner = new PythonPyodideRunner({
      workerFactory: createNodePyodideWorkerFactory(),
    });

    const out = await runner.execute({
      pack: pyPack,
      code: "OVERFLOW_STDOUT",
      lessonId: "py-trunc",
      stdin: "",
      testCases: [],
      limits: pyPack.limits,
      overrideStdoutMaxBytes: 512,
    });

    assert.equal(out.result.truncated, true);
    assert.equal(out.result.status, "output_limit");
    assert.match(out.result.stdout, /truncada|truncated/i);
    assert.ok(Buffer.byteLength(out.result.stdout, "utf8") <= 512);
    assert.ok(!out.result.stdout.includes("\uFFFD"));

    runner.dispose();
  });

  it("kills infinite Python loops with worker.terminate() on timeout_ms and recovers", async () => {
    const registry = createLanguagePackRegistry();
    const pyPack = registry.getByLanguageId("python")!;
    let workerSpawns = 0;
    let terminateCalls = 0;

    const runner = new PythonPyodideRunner({
      workerFactory: createNodePyodideWorkerFactory({
        onSpawn: () => {
          workerSpawns += 1;
        },
        onTerminate: () => {
          terminateCalls += 1;
        },
      }),
    });

    await runner.prepare({ confirmDownload: true });
    assert.equal(workerSpawns, 1);

    const startedAt = Date.now();
    const timedOut = await runner.execute({
      pack: pyPack,
      code: "while True:\n    pass\n",
      lessonId: "py-loop",
      stdin: "",
      testCases: [],
      limits: pyPack.limits,
      overrideTimeoutMs: 150,
    });
    const elapsedMs = Date.now() - startedAt;

    assert.equal(timedOut.result.status, "timeout");
    assert.equal(timedOut.result.exitCode, null);
    assert.equal(terminateCalls, 1);
    assert.match(timedOut.result.stderr, /150 ms/);
    assert.ok(
      elapsedMs < 2000,
      `Expected fast termination after 150ms timeout, took ${elapsedMs}ms`,
    );

    // Next run spawns a fresh worker and succeeds
    const recovered = await runner.execute({
      pack: pyPack,
      code: "ECHO_STDIN",
      lessonId: "py-recover",
      stdin: "de-nuevo",
      testCases: [],
      limits: pyPack.limits,
    });
    assert.equal(workerSpawns, 2);
    assert.equal(recovered.result.status, "passed");
    assert.equal(recovered.result.stdout.trim(), "STDIN:de-nuevo");

    runner.dispose();
  });

  it("shows clear offline notice before first download and allows cached offline execution", async () => {
    const registry = createLanguagePackRegistry();
    const pyPack = registry.getByLanguageId("python")!;
    let workerSpawns = 0;

    const offlineRunner = new PythonPyodideRunner({
      workerFactory: createNodePyodideWorkerFactory({
        onSpawn: () => {
          workerSpawns += 1;
        },
      }),
      isOnline: () => false,
      hasCachedRuntime: async () => false,
    });

    const outOffline = await offlineRunner.execute({
      pack: pyPack,
      code: "ECHO_STDIN",
      lessonId: "py-offline",
      stdin: "hola",
      testCases: [],
      limits: pyPack.limits,
    });

    assert.equal(workerSpawns, 0);
    assert.equal(offlineRunner.getLoadState().stage, "offline");
    assert.equal(outOffline.cacheable, false);
    assert.ok(outOffline.honestNotice);
    assert.match(outOffline.honestNotice.es, /Sin conexión/i);
    assert.match(outOffline.honestNotice.en, /No internet connection/i);

    const cachedOfflineRunner = new PythonPyodideRunner({
      workerFactory: createNodePyodideWorkerFactory({
        onSpawn: () => {
          workerSpawns += 1;
        },
      }),
      isOnline: () => false,
      hasCachedRuntime: async () => true,
    });

    const outCached = await cachedOfflineRunner.execute({
      pack: pyPack,
      code: "ECHO_STDIN",
      lessonId: "py-offline-cached",
      stdin: "cache-ok",
      testCases: [],
      limits: pyPack.limits,
    });

    assert.equal(workerSpawns, 1);
    assert.equal(outCached.result.status, "passed");
    assert.equal(outCached.result.stdout.trim(), "STDIN:cache-ok");

    cachedOfflineRunner.dispose();
  });

  it("executes all 5 universal lessons' real testCases with Python via executeUniversalLesson", async () => {
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const universalDir = path.resolve(testDir, "../../../../content/universal");
    const lessonFiles = readdirSync(universalDir)
      .filter((name) => name.endsWith(".json"))
      .sort();
    assert.equal(lessonFiles.length, 5);

    let workerSpawns = 0;
    const pyRunner = new PythonPyodideRunner({
      workerFactory: createNodePyodideWorkerFactory({
        onSpawn: () => {
          workerSpawns += 1;
        },
      }),
    });
    const engine = createExecutionEngine({
      runners: { pyodide_lazy: pyRunner },
    });

    for (const fileName of lessonFiles) {
      const raw = JSON.parse(
        readFileSync(path.join(universalDir, fileName), "utf8"),
      ) as unknown;
      const lesson = UniversalLessonSchema.parse(raw);

      const firstRun = await executeUniversalLesson({
        lesson,
        language: "python",
        code: lesson.adapters.python.referenceSolution,
        engine,
      });

      assert.equal(firstRun.result.status, "passed", `Failed lesson ${lesson.id}`);
      assert.equal(
        firstRun.result.passedTests,
        lesson.testCases.length,
        `Not all testCases passed for ${lesson.id}`,
      );
      assert.equal(firstRun.cacheHit, false);
      assert.equal(
        Object.keys(firstRun.testLogs).length,
        lesson.testCases.length,
      );

      // Second identical run hits cache without re-running worker
      const cachedRun = await executeUniversalLesson({
        lesson,
        language: "python",
        code: lesson.adapters.python.referenceSolution,
        engine,
      });
      assert.equal(cachedRun.cacheHit, true);
      assert.equal(cachedRun.result.status, "passed");
    }

    // All 5 lessons shared the same single lazily-spawned worker
    assert.equal(workerSpawns, 1);

    // Worker script sanity: disables network APIs only after loadPyodide completes
    const src = buildPyodideWorkerSource();
    assert.ok(src.indexOf("await self.loadPyodide") < src.indexOf("lockDownNetworkApis();"));

    pyRunner.dispose();
  });

  it("serializes Python bootstrap cleanly into the worker Blob without unterminated string literals", async () => {
    const workerSource = buildPyodideWorkerSource();
    const blob = new Blob([workerSource], { type: "application/javascript" });
    const blobSource = await blob.text();

    assert.ok(
      blobSource.includes("/pyodide\\.asm\\.js(\\?.*)?$/"),
      "Expected worker source to preserve the pyodide.asm.js regex literal",
    );

    let capturedPythonSource = "";
    let blobUrlCounter = 0;

    interface MockWorkerSandbox {
      self?: MockWorkerSandbox;
      postMessage: (msg: PyodideWorkerOutboundMessage) => void;
      fetch: (input: string | URL) => Promise<Response>;
      importScripts: (...urls: string[]) => void;
      URL: {
        createObjectURL: (obj: Blob) => string;
        revokeObjectURL: (url: string) => void;
      };
      Blob: typeof Blob;
      Headers: typeof Headers;
      Response: typeof Response;
      Uint8Array: typeof Uint8Array;
      Date: typeof Date;
      loadPyodide?: () => Promise<{
        runPythonAsync: (pyCode: string) => Promise<void>;
        globals: { get: (name: string) => () => null };
      }>;
      onmessage?: (event: { data: PyodideWorkerInboundMessage }) => void;
    }

    let resolveReady!: () => void;
    let rejectReady!: (err: Error) => void;
    const readyPromise = new Promise<void>((resolve, reject) => {
      resolveReady = resolve;
      rejectReady = reject;
    });

    const sandbox: MockWorkerSandbox = {
      postMessage(msg: PyodideWorkerOutboundMessage) {
        if (msg.type === "ready") {
          resolveReady();
        } else if (msg.type === "init_error") {
          rejectReady(new Error(msg.message));
        }
      },
      async fetch() {
        return new Response("/* mock pyodide asset */", {
          status: 200,
          headers: { "content-type": "application/javascript" },
        });
      },
      importScripts() {
        sandbox.loadPyodide = async () => ({
          async runPythonAsync(pyCode: string) {
            capturedPythonSource = pyCode;
          },
          globals: {
            get() {
              return () => null;
            },
          },
        });
      },
      URL: {
        createObjectURL() {
          blobUrlCounter += 1;
          return `blob:mock-${blobUrlCounter}`;
        },
        revokeObjectURL() {},
      },
      Blob,
      Headers,
      Response,
      Uint8Array,
      Date,
    };
    sandbox.self = sandbox;

    vm.runInNewContext(blobSource, sandbox);
    const onMessage = sandbox.onmessage;
    if (typeof onMessage !== "function") {
      assert.fail("Expected worker script to register self.onmessage");
    }

    onMessage({
      data: {
        type: "init",
        indexURL: "https://cdn.example.test/pyodide/",
        estimatedTotalBytes: 1024 * 1024,
        cacheName: "test-cache",
      },
    });

    await readyPromise;

    assert.ok(capturedPythonSource.length > 0);
    assert.ok(
      capturedPythonSource.includes("class _BoundedStream(io.TextIOBase):"),
    );
    assert.ok(capturedPythonSource.includes("def _codelearn_run("));
    assert.equal(capturedPythonSource.includes("\r"), false);
    assert.ok(capturedPythonSource.includes("return line.rstrip('\\r\\n')"));
    assert.ok(
      capturedPythonSource.includes("err_stream.write(formatted + '\\n')"),
    );
    assert.ok(capturedPythonSource.includes("err_stream.write(msg + '\\n')"));

    const lines = capturedPythonSource.split("\n");
    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
      const line = lines[lineIdx] ?? "";
      let quote: "'" | '"' | null = null;
      let escaped = false;

      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (quote !== null) {
          if (escaped) {
            escaped = false;
          } else if (ch === "\\") {
            escaped = true;
          } else if (ch === quote) {
            quote = null;
          }
        } else if (ch === "#") {
          break;
        } else if (ch === "'" || ch === '"') {
          quote = ch;
        }
      }

      assert.equal(
        quote,
        null,
        `Unterminated string literal on Python bootstrap line ${lineIdx + 1}: ${line}`,
      );
    }
  });

  it("rejects out-of-schema timeouts and clamps within-schema limits to pack ceilings", async () => {
    const registry = createLanguagePackRegistry();
    const rustPack = registry.getByLanguageId("rust");
    assert.ok(rustPack);

    // Out-of-schema payload is rejected cleanly with 400
    const rejected = await handleJsonStdioV1Execute(
      {
        protocol: REMOTE_PROTOCOL_VERSION,
        language_id: "rust",
        version: rustPack.version,
        lesson_id: "sec-test",
        code: 'fn main() { println!("hi"); }',
        stdin: "",
        limits: {
          ...rustPack.limits,
          timeout_ms: 999_999,
          compile_timeout_ms: 999_999,
        },
      },
      { registry },
    );
    assert.equal(rejected.httpStatus, 400);

    // Within-schema values above pack ceilings get clamped before forwarding
    let capturedTimeoutMs = -1;
    let capturedCompileTimeoutMs = -1;
    const handled = await handleJsonStdioV1Execute(
      {
        protocol: REMOTE_PROTOCOL_VERSION,
        language_id: "rust",
        version: rustPack.version,
        lesson_id: "sec-test",
        code: 'fn main() { println!("hi"); }',
        stdin: "",
        limits: {
          ...rustPack.limits,
          timeout_ms: 5_000,
          compile_timeout_ms: 10_000,
          memory_mb: rustPack.limits.memory_mb,
        },
      },
      {
        registry,
        transport: {
          async send(req) {
            capturedTimeoutMs = req.limits.timeout_ms;
            capturedCompileTimeoutMs = req.limits.compile_timeout_ms;
            return {
              protocol: REMOTE_PROTOCOL_VERSION,
              language_id: req.language_id,
              status: "ok",
              connected: true,
              stdout: "hi\n",
              stderr: "",
              exit_code: 0,
              duration_ms: 10,
              truncated: false,
              message: { es: "OK", en: "OK" },
              executed_at: new Date().toISOString(),
            };
          },
        },
      },
    );

    assert.equal(handled.httpStatus, 200);
    assert.equal(capturedTimeoutMs, rustPack.limits.timeout_ms);
    assert.equal(capturedCompileTimeoutMs, rustPack.limits.compile_timeout_ms);
  });

  it("locks down same-origin storage and worker APIs inside JS and Pyodide workers", () => {
    const jsSource = buildJavaScriptWorkerSource();
    const pySource = buildPyodideWorkerSource();
    for (const api of [
      '"indexedDB"',
      '"caches"',
      '"BroadcastChannel"',
      '"Worker"',
      '"SharedWorker"',
    ]) {
      assert.ok(jsSource.includes(api), `JS worker missing lockdown for ${api}`);
      assert.ok(
        pySource.includes(api),
        `Pyodide worker missing lockdown for ${api}`,
      );
    }
  });
});
