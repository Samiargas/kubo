import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getUniversalLessonById } from "@/lib/content/universal-lessons";
import {
  type ExecutionResult,
  type TutorRequest,
  TutorRequestSchema,
} from "@/lib/contracts";
import {
  splitSpeechChunks,
  stripMarkdownForSpeech,
} from "../speech-utils";
import {
  buildLocalSocraticFallback,
  buildSocraticPrompt,
  buildSocraticSystemPrompt,
  checkTutorInputLimits,
  createBrowserTutorClient,
  DEFAULT_TUTOR_LIMITS,
  handleTutorRequest,
  resolveServerProviderConfig,
  TutorClientError,
  type TutorErrorBody,
  TutorRateLimiter,
  type TutorResponse,
  violatesSocraticNoSolutionGuard,
} from "../index";

function makeValidRequest(overrides: Partial<TutorRequest> = {}): TutorRequest {
  return {
    lessonId: "universal-01-text-encoding",
    packId: "pack-javascript",
    locale: "es",
    mode: "hint",
    userCode: 'const ch = ",";\nconsole.log(ch);',
    userMessage: "¿Cómo sé si un carácter es ASCII o no?",
    hintLevel: 1,
    conversationHistory: [],
    ...overrides,
  };
}

function makeFailedExecution(
  overrides: Partial<ExecutionResult> = {},
): ExecutionResult {
  return {
    status: "runtime_error",
    stdout: "",
    stderr: "ReferenceError: codePoint is not defined",
    exitCode: 1,
    durationMs: 12,
    truncated: false,
    testResults: [
      {
        testCaseId: "tc-comma-ascii",
        passed: false,
        actualOutput: "",
        expectedOutput: ", | ASCII | U+002C | 2C | 1B",
        error: "ReferenceError: codePoint is not defined",
        durationMs: 12,
      },
    ],
    passedTests: 0,
    totalTests: 3,
    executedAt: "2026-12-20T12:00:00.000Z",
    ...overrides,
  };
}

describe("TutorRequest Zod validation", () => {
  it("accepts a valid TutorRequest and applies defaults", () => {
    const parsed = TutorRequestSchema.parse({
      lessonId: "universal-01-text-encoding",
      packId: "pack-javascript",
      locale: "es",
      mode: "explain_error",
      userCode: "console.log(1);",
      userMessage: "¿Qué significa este error?",
    });

    assert.equal(parsed.hintLevel, 1);
    assert.deepEqual(parsed.conversationHistory, []);
    assert.equal(parsed.locale, "es");
  });

  it("rejects empty userMessage, invalid mode, invalid locale, and out-of-range hintLevel", () => {
    assert.equal(
      TutorRequestSchema.safeParse(makeValidRequest({ userMessage: "" }))
        .success,
      false,
    );
    assert.equal(
      TutorRequestSchema.safeParse({
        ...makeValidRequest(),
        mode: "give_full_solution",
      }).success,
      false,
    );
    assert.equal(
      TutorRequestSchema.safeParse({
        ...makeValidRequest(),
        locale: "fr",
      }).success,
      false,
    );
    assert.equal(
      TutorRequestSchema.safeParse(makeValidRequest({ hintLevel: 4 })).success,
      false,
    );
  });

  it("rejects payloads exceeding schema limits (userMessage > 2000, userCode > 50000, history > 20)", () => {
    assert.equal(
      TutorRequestSchema.safeParse(
        makeValidRequest({ userMessage: "a".repeat(2_001) }),
      ).success,
      false,
    );
    assert.equal(
      TutorRequestSchema.safeParse(
        makeValidRequest({ userCode: "x".repeat(50_001) }),
      ).success,
      false,
    );
    assert.equal(
      TutorRequestSchema.safeParse(
        makeValidRequest({
          conversationHistory: Array.from({ length: 21 }, (_, idx) => ({
            role: idx % 2 === 0 ? ("user" as const) : ("assistant" as const),
            content: "hola",
          })),
        }),
      ).success,
      false,
    );
  });
});

describe("Socratic prompt builder & guardrails", () => {
  it("builds strict Spanish and English system prompts that forbid giving the full solution", () => {
    const esPrompt = buildSocraticSystemPrompt({
      locale: "es",
      mode: "hint",
      hintLevel: 1,
    });
    assert.match(esPrompt, /NUNCA entregues la solución completa/i);
    assert.match(esPrompt, /UNA pregunta guía/i);

    const enPrompt = buildSocraticSystemPrompt({
      locale: "en",
      mode: "review_code",
      hintLevel: 2,
    });
    assert.match(enPrompt, /NEVER provide the complete solution/i);
    assert.match(enPrompt, /ONLY ONE brief question/i);
  });

  it("grounds prompt in code, error, and lesson concept without leaking referenceSolution", () => {
    const lesson = getUniversalLessonById("universal-01-text-encoding");
    assert.ok(lesson, "Expected lesson 01 to exist");

    const built = buildSocraticPrompt({
      request: makeValidRequest({
        mode: "explain_error",
        lastExecution: makeFailedExecution(),
      }),
      lesson,
    });

    assert.ok(built.userPrompt.includes("text_encoding"));
    assert.ok(built.userPrompt.includes("ReferenceError: codePoint is not defined"));
    assert.ok(built.userPrompt.includes("<student_code>"));
    assert.equal(
      built.userPrompt.includes(lesson.adapters.javascript.referenceSolution),
      false,
      "Prompt must never include referenceSolution",
    );
  });

  it("truncates long code and caps history turns to control token cost", () => {
    const lesson = getUniversalLessonById("universal-01-text-encoding");
    const longCode = `const a = "${"x".repeat(DEFAULT_TUTOR_LIMITS.maxPromptCodeChars + 800)}";`;
    const history = Array.from({ length: 12 }, (_, i) => ({
      role: i % 2 === 0 ? ("user" as const) : ("assistant" as const),
      content: `Mensaje ${i} ${"z".repeat(800)}`,
    }));

    const built = buildSocraticPrompt({
      request: makeValidRequest({
        userCode: longCode,
        conversationHistory: history,
      }),
      lesson,
    });

    assert.equal(built.truncatedCode, true);
    assert.equal(built.history.length, DEFAULT_TUTOR_LIMITS.maxPromptHistoryTurns);
    for (const turn of built.history) {
      assert.ok(turn.content.length <= DEFAULT_TUTOR_LIMITS.maxHistoryTurnChars);
    }
  });

  it("flags replies that leak multi-line solution code blocks", () => {
    assert.equal(
      violatesSocraticNoSolutionGuard(
        "Aquí tienes:\n```js\nconst a = 1;\nconst b = 2;\nconst c = 3;\nconsole.log(a + b + c);\n```",
      ),
      true,
    );
    assert.equal(
      violatesSocraticNoSolutionGuard(
        "Revisa qué devuelve `ch.codePointAt(0)` cuando le pasas un emoji. ¿Qué número obtienes?",
      ),
      false,
    );
  });
});

describe("Input cost limits and rate limiting", () => {
  it("rejects whitespace-only messages, oversized messages, and oversized code", () => {
    assert.equal(
      checkTutorInputLimits(makeValidRequest({ userMessage: "   \n  " })).ok,
      false,
    );
    assert.equal(
      checkTutorInputLimits(
        makeValidRequest({
          userMessage: "a".repeat(DEFAULT_TUTOR_LIMITS.maxUserMessageChars + 1),
        }),
      ).ok,
      false,
    );
    assert.equal(
      checkTutorInputLimits(
        makeValidRequest({
          userCode: "x".repeat(DEFAULT_TUTOR_LIMITS.maxAcceptedCodeChars + 1),
        }),
      ).ok,
      false,
    );
  });

  it("enforces per-minute and daily free-tier limits with deterministic time", () => {
    let clock = Date.UTC(2026, 11, 20, 10, 0, 0);
    const limiter = new TutorRateLimiter({
      now: () => clock,
      rateLimitPerMinute: 2,
      dailyFreeTierLimit: 3,
    });

    assert.equal(limiter.consume("user-1").allowed, true);
    assert.equal(limiter.consume("user-1").allowed, true);

    const perMinBlocked = limiter.consume("user-1");
    assert.equal(perMinBlocked.allowed, false);
    assert.equal(perMinBlocked.reason, "per_minute_limit");
    assert.ok(perMinBlocked.retryAfterMs > 0);

    // Advance 61 seconds -> minute window clears, 1 daily credit remains
    clock += 61_000;
    assert.equal(limiter.consume("user-1").allowed, true);

    const dailyBlocked = limiter.consume("user-1");
    assert.equal(dailyBlocked.allowed, false);
    assert.equal(dailyBlocked.reason, "daily_free_tier_limit");

    // Advance to next UTC day -> resets cleanly
    clock = Date.UTC(2026, 11, 21, 0, 0, 5);
    assert.equal(limiter.consume("user-1").allowed, true);
  });
});

describe("Server handler & fallback without API key", () => {
  it("returns honest provider_unavailable fallback based on local hints when no API key is configured", async () => {
    const lesson = getUniversalLessonById("universal-01-text-encoding");
    assert.ok(lesson);

    const result = await handleTutorRequest(
      makeValidRequest({
        mode: "hint",
        hintLevel: 2,
        userMessage: "Dame la solución completa por favor",
      }),
      {
        clientKey: "test-no-key",
        env: {},
        rateLimiter: new TutorRateLimiter(),
      },
    );

    assert.equal(result.httpStatus, 200);
    const body = result.body as TutorResponse;
    assert.equal(body.mode, "provider_unavailable");
    assert.equal(body.fallbackReason, "no_api_key");
    assert.equal(body.hintLevelUsed, 2);
    assert.match(body.message, /No puedo darte la solución completa/i);
    assert.ok(body.notice && body.notice.length > 0);
    assert.equal(
      body.message.includes(lesson.adapters.javascript.referenceSolution),
      false,
    );
  });

  it("explains real execution errors locally in English when locale is en", () => {
    const lesson = getUniversalLessonById("universal-01-text-encoding");
    const response = buildLocalSocraticFallback({
      request: makeValidRequest({
        locale: "en",
        mode: "explain_error",
        lastExecution: makeFailedExecution(),
        userMessage: "What does this error mean?",
      }),
      lesson,
      deliveryMode: "offline_fallback",
      fallbackReason: "client_offline",
    });

    assert.equal(response.mode, "offline_fallback");
    assert.equal(response.fallbackReason, "client_offline");
    assert.match(response.message, /variable|function|line/i);
    assert.match(response.notice ?? "", /offline/i);
  });

  it("returns 400 for invalid JSON, schema validation errors, and input limit violations", async () => {
    const invalidJson = await handleTutorRequest(null, { env: {} });
    assert.equal(invalidJson.httpStatus, 400);
    assert.equal((invalidJson.body as TutorErrorBody).code, "invalid_json");

    const schemaErr = await handleTutorRequest(
      { lessonId: "", mode: "bad" },
      { env: {} },
    );
    assert.equal(schemaErr.httpStatus, 400);
    assert.equal((schemaErr.body as TutorErrorBody).code, "validation_error");

    const limitErr = await handleTutorRequest(
      makeValidRequest({
        userMessage: "m".repeat(DEFAULT_TUTOR_LIMITS.maxUserMessageChars + 5),
      }),
      { env: {} },
    );
    assert.equal(limitErr.httpStatus, 400);
    assert.equal(
      (limitErr.body as TutorErrorBody).code,
      "input_limit_exceeded",
    );
  });

  it("returns 429 with Retry-After header when rate limited", async () => {
    const limiter = new TutorRateLimiter({
      rateLimitPerMinute: 1,
      dailyFreeTierLimit: 10,
    });

    const first = await handleTutorRequest(makeValidRequest(), {
      clientKey: "rl-client",
      env: {},
      rateLimiter: limiter,
    });
    assert.equal(first.httpStatus, 200);

    const second = await handleTutorRequest(makeValidRequest(), {
      clientKey: "rl-client",
      env: {},
      rateLimiter: limiter,
    });
    assert.equal(second.httpStatus, 429);
    assert.equal((second.body as TutorErrorBody).code, "rate_limited");
    assert.ok(second.headers?.["Retry-After"]);
  });

  it("falls back honestly on provider timeout and succeeds when mock provider returns a Socratic answer", async () => {
    const timeoutFetch: typeof fetch = (_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          const abortErr = new Error("Aborted");
          abortErr.name = "AbortError";
          reject(abortErr);
        });
      });

    const timedOut = await handleTutorRequest(makeValidRequest(), {
      clientKey: "timeout-client",
      env: { TUTOR_API_KEY: "test-server-only-key" },
      limits: { ...DEFAULT_TUTOR_LIMITS, providerTimeoutMs: 25 },
      rateLimiter: new TutorRateLimiter(),
      fetchImpl: timeoutFetch,
    });

    assert.equal(timedOut.httpStatus, 200);
    const timeoutBody = timedOut.body as TutorResponse;
    assert.equal(timeoutBody.mode, "provider_unavailable");
    assert.equal(timeoutBody.fallbackReason, "provider_timeout");

    const okFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  "Revisa el valor que devuelve `ch.codePointAt(0)`. ¿Qué comparación te diría si está dentro de los primeros 128 símbolos?",
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );

    const okResult = await handleTutorRequest(makeValidRequest(), {
      clientKey: "ok-client",
      env: { TUTOR_API_KEY: "test-server-only-key", TUTOR_MODEL: "gpt-4o-mini" },
      rateLimiter: new TutorRateLimiter(),
      fetchImpl: okFetch,
    });

    assert.equal(okResult.httpStatus, 200);
    const okBody = okResult.body as TutorResponse;
    assert.equal(okBody.mode, "ai_provider");
    assert.equal(okBody.provider, "openai-compatible:gpt-4o-mini");
    assert.match(okBody.message, /codePointAt/);
  });

  it("browser client responds with offline_fallback when offline without calling fetch", async () => {
    let fetchCalled = false;
    const client = createBrowserTutorClient({
      isOnline: () => false,
      fetchImpl: async () => {
        fetchCalled = true;
        throw new Error("Should not call fetch while offline");
      },
    });

    const lesson = getUniversalLessonById("universal-01-text-encoding");
    assert.ok(lesson);

    const reply = await client.ask(makeValidRequest(), lesson);
    assert.equal(fetchCalled, false);
    assert.equal(reply.mode, "offline_fallback");
    assert.equal(reply.fallbackReason, "client_offline");
  });

  it("browser client enforces local input limits before sending", async () => {
    const client = createBrowserTutorClient({ isOnline: () => true });
    await assert.rejects(
      () =>
        client.ask(
          makeValidRequest({
            userMessage: "x".repeat(
              DEFAULT_TUTOR_LIMITS.maxUserMessageChars + 10,
            ),
          }),
        ),
      (err: unknown) =>
        err instanceof TutorClientError && err.code === "input_limit_exceeded",
    );
  });

  it("skips external provider when allowExternalProvider is false", async () => {
    let fetchCalled = false;
    const result = await handleTutorRequest(makeValidRequest(), {
      clientKey: "guest-user",
      env: { TUTOR_API_KEY: "test-server-only-key" },
      allowExternalProvider: false,
      rateLimiter: new TutorRateLimiter(),
      fetchImpl: async () => {
        fetchCalled = true;
        throw new Error("Should not call external provider for unauthenticated guest");
      },
    });

    assert.equal(fetchCalled, false);
    assert.equal(result.httpStatus, 200);
    const body = result.body as TutorResponse;
    assert.equal(body.mode, "provider_unavailable");
    assert.equal(body.fallbackReason, "no_api_key");
  });

  it("enforces persistent externalDailyCount even with a fresh in-memory limiter", async () => {
    const result = await handleTutorRequest(makeValidRequest(), {
      clientKey: "persisted-user",
      env: { TUTOR_API_KEY: "test-server-only-key" },
      externalDailyCount: DEFAULT_TUTOR_LIMITS.dailyFreeTierLimit,
      rateLimiter: new TutorRateLimiter(),
    });

    assert.equal(result.httpStatus, 429);
    assert.equal((result.body as TutorErrorBody).code, "rate_limited");
    assert.ok(result.headers?.["Retry-After"]);
  });

  it("blocks request with 429 before calling provider when atomic persistent quota returns allowed=false", async () => {
    let fetchCalled = false;
    let rpcCalled = false;

    const result = await handleTutorRequest(makeValidRequest(), {
      clientKey: "rpc-blocked-user",
      env: { TUTOR_API_KEY: "test-server-only-key" },
      rateLimiter: new TutorRateLimiter(),
      consumePersistentDailyQuota: async () => {
        rpcCalled = true;
        return {
          allowed: false,
          requestsCount: DEFAULT_TUTOR_LIMITS.dailyFreeTierLimit,
          dailyLimit: DEFAULT_TUTOR_LIMITS.dailyFreeTierLimit,
          remainingDaily: 0,
        };
      },
      fetchImpl: async () => {
        fetchCalled = true;
        throw new Error("Provider must not be called when persistent quota is exhausted");
      },
    });

    assert.equal(rpcCalled, true);
    assert.equal(fetchCalled, false);
    assert.equal(result.httpStatus, 429);
    assert.equal((result.body as TutorErrorBody).code, "rate_limited");
    assert.ok(result.headers?.["Retry-After"]);
  });

  it("exposes remainingDaily from atomic persistent quota when allowed=true", async () => {
    const result = await handleTutorRequest(makeValidRequest(), {
      clientKey: "rpc-allowed-user",
      env: {},
      rateLimiter: new TutorRateLimiter(),
      consumePersistentDailyQuota: async () => ({
        allowed: true,
        requestsCount: 12,
        dailyLimit: 30,
        remainingDaily: 18,
      }),
    });

    assert.equal(result.httpStatus, 200);
    const body = result.body as TutorResponse;
    assert.equal(body.quota?.remainingDaily, 18);
    assert.equal(body.quota?.dailyLimit, 30);
  });

  it("skips consumePersistentDailyQuota when schema validation or per-minute limit fails", async () => {
    let rpcCalls = 0;
    const consumePersistentDailyQuota = async () => {
      rpcCalls += 1;
      return {
        allowed: true,
        requestsCount: 1,
        dailyLimit: 30,
        remainingDaily: 29,
      };
    };

    const invalidResult = await handleTutorRequest(
      { lessonId: "", mode: "bad" },
      {
        env: {},
        rateLimiter: new TutorRateLimiter(),
        consumePersistentDailyQuota,
      },
    );
    assert.equal(invalidResult.httpStatus, 400);
    assert.equal(rpcCalls, 0);

    const limiter = new TutorRateLimiter({
      rateLimitPerMinute: 1,
      dailyFreeTierLimit: 10,
    });
    const first = await handleTutorRequest(makeValidRequest(), {
      clientKey: "rpc-min-limit",
      env: {},
      rateLimiter: limiter,
      consumePersistentDailyQuota,
    });
    assert.equal(first.httpStatus, 200);
    assert.equal(rpcCalls, 1);

    const second = await handleTutorRequest(makeValidRequest(), {
      clientKey: "rpc-min-limit",
      env: {},
      rateLimiter: limiter,
      consumePersistentDailyQuota,
    });
    assert.equal(second.httpStatus, 429);
    assert.equal(rpcCalls, 1);
  });

  it("falls back cleanly to in-memory limiter when consumePersistentDailyQuota returns null", async () => {
    const result = await handleTutorRequest(makeValidRequest(), {
      clientKey: "rpc-fallback-user",
      env: {},
      rateLimiter: new TutorRateLimiter({
        rateLimitPerMinute: 5,
        dailyFreeTierLimit: 20,
      }),
      consumePersistentDailyQuota: async () => null,
    });

    assert.equal(result.httpStatus, 200);
    const body = result.body as TutorResponse;
    assert.equal(body.quota?.remainingDaily, 19);
    assert.equal(body.quota?.dailyLimit, 20);
  });
});

describe("Speech chunking for full-lesson TTS", () => {
  it("preserves full lessons longer than 3400 chars and keeps paragraph boundaries", () => {
    const longLesson = Array.from(
      { length: 35 },
      (_, idx) =>
        `## Sección ${idx + 1}\n\nEste es el párrafo número ${idx + 1} con explicación completa para aprender paso a paso sin cortes.\n\n\`\`\`js\nconsole.log(${idx});\n\`\`\``,
    ).join("\n\n");

    const cleaned = stripMarkdownForSpeech(longLesson, "es");
    assert.ok(cleaned.length > 4000);
    assert.ok(cleaned.includes("Bloque de código omitido."));
    assert.ok(cleaned.includes("párrafo número 35"));
    assert.ok(cleaned.includes("\n\n"));
  });

  it("splits long text into ordered chunks <= maxChunkChars without dropping sentences", () => {
    const text = Array.from(
      { length: 20 },
      (_, idx) =>
        `Oración número ${idx + 1} explicando un concepto clave de programación con claridad.`,
    ).join(" ");

    const chunks = splitSpeechChunks(text, 220);
    assert.ok(chunks.length >= 6);
    for (const chunk of chunks) {
      assert.ok(chunk.length > 0 && chunk.length <= 220);
    }
    const rejoined = chunks.join(" ");
    assert.ok(rejoined.includes("Oración número 1 "));
    assert.ok(rejoined.includes("Oración número 20 "));
  });
});

describe("Mi Agente provider integration", () => {
  it("selects mi_agente when AGENTE_URL is configured or explicitly preferred", () => {
    const autoCfg = resolveServerProviderConfig({
      AGENTE_URL: "https://mi-agente-rho.vercel.app/",
      AGENTE_KUBO_KEY: "secret-kubo-key",
    });
    assert.ok(autoCfg);
    assert.equal(autoCfg.kind, "mi_agente");
    assert.equal(autoCfg.baseUrl, "https://mi-agente-rho.vercel.app");

    const preferredCfg = resolveServerProviderConfig({
      TUTOR_PROVIDER: "mi_agente",
      AGENTE_URL: "https://mi-agente-rho.vercel.app",
      OPENAI_API_KEY: "sk-ignored",
    });
    assert.ok(preferredCfg);
    assert.equal(preferredCfg.kind, "mi_agente");
  });

  it("calls POST /api/chat with X-Kubo-Key, mode study, and client kubo", async () => {
    const captured: {
      url: string;
      headers: Record<string, string>;
      body: Record<string, unknown> | null;
    } = { url: "", headers: {}, body: null };

    const mockFetch: typeof fetch = async (input, init) => {
      captured.url = String(input);
      captured.headers = (init?.headers ?? {}) as Record<string, string>;
      captured.body = JSON.parse(String(init?.body ?? "{}")) as Record<
        string,
        unknown
      >;
      return new Response(
        JSON.stringify({
          ok: true,
          reply: "¿Qué valor crees que devuelve `codePointAt(0)` para una letra?",
          modelUsed: "gemini-2.5-flash",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const result = await handleTutorRequest(makeValidRequest(), {
      clientKey: "user:abc-123",
      env: {
        AGENTE_URL: "https://mi-agente-rho.vercel.app",
        AGENTE_KUBO_KEY: "test-kubo-bridge-key",
        KUBO_ORIGIN: "https://kubo-uajb.vercel.app",
      },
      rateLimiter: new TutorRateLimiter(),
      fetchImpl: mockFetch,
    });

    assert.equal(result.httpStatus, 200);
    const body = result.body as TutorResponse;
    assert.equal(body.mode, "ai_provider");
    assert.equal(body.provider, "mi-agente:gemini-2.5-flash");
    assert.equal(captured.url, "https://mi-agente-rho.vercel.app/api/chat");
    assert.equal(captured.headers["X-Kubo-Key"], "test-kubo-bridge-key");
    assert.equal(captured.headers.Origin, "https://kubo-uajb.vercel.app");
    assert.equal(captured.body?.mode, "study");
    assert.equal(
      (captured.body?.metadata as Record<string, unknown>)?.client,
      "kubo",
    );
  });

  it("includes topicContext and allows multi-line examples on pack-fundamentals", async () => {
    let sentMessage = "";
    const multiLineReply = [
      "Una variable es como una caja etiquetada:",
      "```js",
      "const nombre = 'Alex';",
      "const edad = 20;",
      "const activo = true;",
      "console.log(nombre, edad, activo);",
      "```",
      "¿Qué dato guardarías en una caja similar?",
    ].join("\n");

    const mockFetch: typeof fetch = async (_input, init) => {
      const parsed = JSON.parse(String(init?.body ?? "{}")) as {
        message?: string;
      };
      sentMessage = parsed.message ?? "";
      return new Response(
        JSON.stringify({
          ok: true,
          reply: multiLineReply,
          modelUsed: "gemini-2.5-flash",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const result = await handleTutorRequest(
      makeValidRequest({
        lessonId: "fund-01-variables",
        packId: "pack-fundamentals",
        mode: "concept_question",
        userCode: "",
        userMessage: "Explícamelo con una analogía cotidiana",
        topicContext: {
          title: "Variables y memoria",
          summary: "Cómo el programa recuerda datos usando nombres.",
          level: "principiante",
        },
      }),
      {
        clientKey: "user:fund-1",
        env: {
          AGENTE_URL: "https://mi-agente-rho.vercel.app",
          AGENTE_KUBO_KEY: "test-kubo-bridge-key",
        },
        rateLimiter: new TutorRateLimiter(),
        fetchImpl: mockFetch,
      },
    );

    assert.equal(result.httpStatus, 200);
    assert.ok(sentMessage.includes("topicTitle: Variables y memoria"));
    assert.ok(sentMessage.length <= 3_800);
    const body = result.body as TutorResponse;
    assert.equal(body.mode, "ai_provider");
    assert.equal(body.message, multiLineReply);
  });
});
