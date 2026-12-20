import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";
import { Worker as NodeWorker } from "node:worker_threads";

import {
  assertSafeSandboxAttribute,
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
