import { z } from "zod";
import {
  ExecutionResultSchema,
  type LocalizedText,
  LocalizedTextSchema,
} from "@/lib/contracts";
import {
  evaluateTestCases,
  truncateOutputByBytes,
  validateSourceSize,
} from "./guards";
import { PackResourceLimitsSchema } from "./pack-schema";
import {
  getDefaultLanguagePackRegistry,
  type LanguagePackRegistry,
} from "./registry";
import type {
  LanguageRunner,
  RunnerExecutionContext,
  RunnerExecutionOutput,
} from "./types";

export const REMOTE_PROTOCOL_VERSION = "json_stdio_v1" as const;

export const REMOTE_SANDBOX_LANGUAGES = [
  "rust",
  "go",
  "c",
  "cpp",
  "java",
  "csharp",
  "kotlin",
  "swift",
  "php",
  "ruby",
] as const;

export type RemoteSandboxLanguageId = (typeof REMOTE_SANDBOX_LANGUAGES)[number];

export const RemoteSandboxLanguageIdSchema = z.enum(REMOTE_SANDBOX_LANGUAGES);

export const JsonStdioV1StatusSchema = z.enum([
  "ok",
  "compile_error",
  "runtime_error",
  "timeout",
  "memory_limit",
  "output_limit",
  "runner_unavailable",
  "rate_limited",
  "invalid_request",
]);
export type JsonStdioV1Status = z.infer<typeof JsonStdioV1StatusSchema>;

export const JsonStdioV1RequestSchema = z.object({
  protocol: z.literal(REMOTE_PROTOCOL_VERSION),
  language_id: RemoteSandboxLanguageIdSchema,
  version: z
    .string()
    .regex(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/, "Must follow SemVer"),
  lesson_id: z.string().min(1).default("scratchpad"),
  code: z.string(),
  stdin: z.string().default(""),
  limits: PackResourceLimitsSchema.pick({
    compile_timeout_ms: true,
    timeout_ms: true,
    memory_mb: true,
    cpu_quota: true,
    pids_limit: true,
    disk_tmp_mb: true,
    source_max_kb: true,
    stdout_max_kb: true,
    stderr_max_kb: true,
    network: true,
  }),
});
export type JsonStdioV1Request = z.infer<typeof JsonStdioV1RequestSchema>;
export type JsonStdioV1RequestInput = z.input<typeof JsonStdioV1RequestSchema>;

export const JsonStdioV1ResponseSchema = z.object({
  protocol: z.literal(REMOTE_PROTOCOL_VERSION),
  language_id: z.string().min(1),
  status: JsonStdioV1StatusSchema,
  connected: z.boolean(),
  stdout: z.string(),
  stderr: z.string(),
  exit_code: z.number().int().nullable(),
  duration_ms: z.number().nonnegative(),
  truncated: z.boolean().default(false),
  message: LocalizedTextSchema,
  executed_at: z.iso.datetime(),
});
export type JsonStdioV1Response = z.infer<typeof JsonStdioV1ResponseSchema>;

export interface RemoteSandboxTransport {
  send(request: JsonStdioV1Request): Promise<JsonStdioV1Response>;
}

export interface HandleRemoteExecuteOptions {
  registry?: LanguagePackRegistry;
  remoteRunnerUrl?: string;
  remoteRunnerToken?: string;
  transport?: RemoteSandboxTransport;
  now?: () => number;
}

export interface HandleRemoteExecuteResult {
  httpStatus: number;
  body: JsonStdioV1Response;
}

export function isRemoteSandboxLanguage(
  languageId: string,
): languageId is RemoteSandboxLanguageId {
  return (REMOTE_SANDBOX_LANGUAGES as readonly string[]).includes(languageId);
}

/**
 * Pure `/api/execute` handler implementing the `json_stdio_v1` contract.
 *
 * Security guardrail: NEVER executes user code directly on the application
 * server. If no isolated remote sandbox transport is configured, it responds
 * deterministically with HTTP 503 and `status: "runner_unavailable"`.
 */
export async function handleJsonStdioV1Execute(
  rawBody: unknown,
  options: HandleRemoteExecuteOptions = {},
): Promise<HandleRemoteExecuteResult> {
  const now = options.now ?? (() => Date.now());
  const nowIso = new Date(now()).toISOString();

  const parsed = JsonStdioV1RequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    const rawLang =
      typeof rawBody === "object" &&
      rawBody !== null &&
      "language_id" in rawBody &&
      typeof (rawBody as { language_id?: unknown }).language_id === "string"
        ? (rawBody as { language_id: string }).language_id
        : "unknown";

    const issueSummary = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "body"}: ${issue.message}`)
      .join("; ");

    return {
      httpStatus: 400,
      body: JsonStdioV1ResponseSchema.parse({
        protocol: REMOTE_PROTOCOL_VERSION,
        language_id: rawLang,
        status: "invalid_request",
        connected: false,
        stdout: "",
        stderr: `Solicitud json_stdio_v1 inválida: ${issueSummary}`,
        exit_code: null,
        duration_ms: 0,
        truncated: false,
        message: {
          es: "La solicitud no cumple con el contrato json_stdio_v1.",
          en: "Request does not conform to the json_stdio_v1 contract.",
        },
        executed_at: nowIso,
      }),
    };
  }

  const req = parsed.data;
  const registry = options.registry ?? getDefaultLanguagePackRegistry();
  const pack = registry.getByLanguageId(req.language_id);

  if (!pack || pack.status !== "server_sandbox") {
    return {
      httpStatus: 400,
      body: JsonStdioV1ResponseSchema.parse({
        protocol: REMOTE_PROTOCOL_VERSION,
        language_id: req.language_id,
        status: "invalid_request",
        connected: false,
        stdout: "",
        stderr: `El lenguaje "${req.language_id}" no corresponde a un pack server_sandbox registrado.`,
        exit_code: null,
        duration_ms: 0,
        truncated: false,
        message: {
          es: `El lenguaje "${req.language_id}" no está habilitado para /api/execute.`,
          en: `Language "${req.language_id}" is not enabled for /api/execute.`,
        },
        executed_at: nowIso,
      }),
    };
  }

  // Enforce pack ceiling on source_max_kb
  const effectiveSourceMaxKb = Math.min(
    req.limits.source_max_kb,
    pack.limits.source_max_kb,
  );
  const sizeCheck = validateSourceSize(req.code, effectiveSourceMaxKb);
  if (!sizeCheck.valid) {
    return {
      httpStatus: 413,
      body: JsonStdioV1ResponseSchema.parse({
        protocol: REMOTE_PROTOCOL_VERSION,
        language_id: req.language_id,
        status: "invalid_request",
        connected: false,
        stdout: "",
        stderr: sizeCheck.message ?? "Source code exceeds pack limit.",
        exit_code: 1,
        duration_ms: 0,
        truncated: false,
        message: {
          es: `El código supera el tamaño máximo de ${effectiveSourceMaxKb} KB para ${pack.name.es}.`,
          en: `Code exceeds the ${effectiveSourceMaxKb} KB maximum size for ${pack.name.en}.`,
        },
        executed_at: nowIso,
      }),
    };
  }

  // Enforce pack ceiling on memory_mb
  if (req.limits.memory_mb > pack.limits.memory_mb) {
    return {
      httpStatus: 400,
      body: JsonStdioV1ResponseSchema.parse({
        protocol: REMOTE_PROTOCOL_VERSION,
        language_id: req.language_id,
        status: "invalid_request",
        connected: false,
        stdout: "",
        stderr: `memory_mb (${req.limits.memory_mb}) exceeds pack limit (${pack.limits.memory_mb} MB).`,
        exit_code: null,
        duration_ms: 0,
        truncated: false,
        message: {
          es: `El límite de memoria solicitado supera el máximo permitido (${pack.limits.memory_mb} MB).`,
          en: `Requested memory limit exceeds pack maximum (${pack.limits.memory_mb} MB).`,
        },
        executed_at: nowIso,
      }),
    };
  }

  // No remote sandbox runner connected -> clear, honest 503 response
  if (!options.transport && !options.remoteRunnerUrl) {
    const message: LocalizedText = {
      es: `No hay ningún runner remoto conectado para ${pack.name.es} (${req.language_id}). El endpoint /api/execute (contrato json_stdio_v1) requiere conectar un sandbox aislado en servidor.`,
      en: `No remote runner is connected for ${pack.name.en} (${req.language_id}). The /api/execute endpoint (json_stdio_v1 contract) requires a connected isolated server sandbox.`,
    };

    return {
      httpStatus: 503,
      body: JsonStdioV1ResponseSchema.parse({
        protocol: REMOTE_PROTOCOL_VERSION,
        language_id: req.language_id,
        status: "runner_unavailable",
        connected: false,
        stdout: "",
        stderr: `${message.es} / ${message.en}`,
        exit_code: null,
        duration_ms: 0,
        truncated: false,
        message,
        executed_at: nowIso,
      }),
    };
  }

  // Clamp all forwarded execution limits strictly to pack ceilings
  const sanitizedReq: JsonStdioV1Request = {
    ...req,
    limits: {
      compile_timeout_ms: Math.min(
        req.limits.compile_timeout_ms,
        pack.limits.compile_timeout_ms,
      ),
      timeout_ms: Math.min(req.limits.timeout_ms, pack.limits.timeout_ms),
      memory_mb: Math.min(req.limits.memory_mb, pack.limits.memory_mb),
      cpu_quota: Math.min(req.limits.cpu_quota, pack.limits.cpu_quota),
      pids_limit: Math.min(req.limits.pids_limit, pack.limits.pids_limit),
      disk_tmp_mb: Math.min(req.limits.disk_tmp_mb, pack.limits.disk_tmp_mb),
      source_max_kb: effectiveSourceMaxKb,
      stdout_max_kb: Math.min(
        req.limits.stdout_max_kb,
        pack.limits.stdout_max_kb,
      ),
      stderr_max_kb: Math.min(
        req.limits.stderr_max_kb,
        pack.limits.stderr_max_kb,
      ),
      network: "disabled",
    },
  };

  if (options.transport) {
    const remoteRes = await options.transport.send(sanitizedReq);
    const validated = JsonStdioV1ResponseSchema.parse(remoteRes);
    const httpStatus = validated.status === "runner_unavailable" ? 503 : 200;
    return { httpStatus, body: validated };
  }

  // Remote runner URL configured, forward over HTTP using json_stdio_v1 with timeout
  const controller = new AbortController();
  const upstreamTimeoutMs = Math.min(
    30_000,
    sanitizedReq.limits.compile_timeout_ms +
      sanitizedReq.limits.timeout_ms +
      5_000,
  );
  const timeoutHandle = setTimeout(() => {
    controller.abort();
  }, upstreamTimeoutMs);

  try {
    const headers: Record<string, string> = {
      "content-type": "application/json",
    };
    const token = options.remoteRunnerToken?.trim();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const upstream = await fetch(options.remoteRunnerUrl!, {
      method: "POST",
      headers,
      body: JSON.stringify(sanitizedReq),
      signal: controller.signal,
    });
    const upstreamJson: unknown = await upstream.json();
    const validated = JsonStdioV1ResponseSchema.parse(upstreamJson);
    return {
      httpStatus: upstream.ok ? 200 : upstream.status,
      body: validated,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      httpStatus: 503,
      body: JsonStdioV1ResponseSchema.parse({
        protocol: REMOTE_PROTOCOL_VERSION,
        language_id: sanitizedReq.language_id,
        status: "runner_unavailable",
        connected: false,
        stdout: "",
        stderr: `Error al contactar runner remoto: ${detail}`,
        exit_code: null,
        duration_ms: 0,
        truncated: false,
        message: {
          es: `No fue posible comunicarse con el runner remoto para ${pack.name.es}.`,
          en: `Unable to reach the remote sandbox runner for ${pack.name.en}.`,
        },
        executed_at: nowIso,
      }),
    };
  } finally {
    clearTimeout(timeoutHandle);
  }
}

export interface RemoteSandboxRunnerOptions {
  endpoint?: string;
  fetcher?: typeof fetch;
  /**
   * Optional direct local handler invocation (useful in SSR/tests without
   * making network calls). Defaults to calling `handleJsonStdioV1Execute` when
   * no browser/remote fetcher is configured or when offline.
   */
  localHandler?: (
    request: JsonStdioV1Request,
  ) => Promise<HandleRemoteExecuteResult>;
  now?: () => number;
}

export class RemoteSandboxRunner implements LanguageRunner {
  readonly runnerKind = "remote_json_stdio_v1" as const;

  private readonly endpoint: string;
  private readonly fetcher?: typeof fetch;
  private readonly localHandler?: (
    request: JsonStdioV1Request,
  ) => Promise<HandleRemoteExecuteResult>;
  private readonly now: () => number;

  constructor(options: RemoteSandboxRunnerOptions = {}) {
    this.endpoint = options.endpoint ?? "/api/execute";
    this.fetcher = options.fetcher;
    this.localHandler = options.localHandler;
    this.now = options.now ?? (() => Date.now());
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

    if (!isRemoteSandboxLanguage(context.pack.language_id)) {
      const notice: LocalizedText = {
        es: `El lenguaje "${context.pack.language_id}" no está registrado en /api/execute (json_stdio_v1).`,
        en: `Language "${context.pack.language_id}" is not registered for /api/execute (json_stdio_v1).`,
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

    const requestPayload = JsonStdioV1RequestSchema.parse({
      protocol: REMOTE_PROTOCOL_VERSION,
      language_id: context.pack.language_id,
      version: context.pack.version,
      lesson_id: context.lessonId,
      code: context.code,
      stdin: context.stdin,
      limits: {
        compile_timeout_ms: context.limits.compile_timeout_ms,
        timeout_ms: context.limits.timeout_ms,
        memory_mb: context.limits.memory_mb,
        cpu_quota: context.limits.cpu_quota,
        pids_limit: context.limits.pids_limit,
        disk_tmp_mb: context.limits.disk_tmp_mb,
        source_max_kb: context.limits.source_max_kb,
        stdout_max_kb: context.limits.stdout_max_kb,
        stderr_max_kb: context.limits.stderr_max_kb,
        network: "disabled",
      },
    });

    let remoteResponse: JsonStdioV1Response;

    if (this.localHandler) {
      const handled = await this.localHandler(requestPayload);
      remoteResponse = handled.body;
    } else if (this.fetcher || typeof window !== "undefined") {
      const fetchFn = this.fetcher ?? globalThis.fetch;
      try {
        const res = await fetchFn(this.endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(requestPayload),
        });
        const json: unknown = await res.json();
        remoteResponse = JsonStdioV1ResponseSchema.parse(json);
      } catch {
        const fallback = await handleJsonStdioV1Execute(requestPayload, {
          now: this.now,
        });
        remoteResponse = fallback.body;
      }
    } else {
      const handled = await handleJsonStdioV1Execute(requestPayload, {
        now: this.now,
      });
      remoteResponse = handled.body;
    }

    const stdoutTrunc = truncateOutputByBytes(
      remoteResponse.stdout,
      context.overrideStdoutMaxBytes ?? context.limits.stdout_max_kb * 1024,
      "stdout",
      `${context.limits.stdout_max_kb} KB`,
    );
    const stderrTrunc = truncateOutputByBytes(
      remoteResponse.stderr,
      context.overrideStderrMaxBytes ?? context.limits.stderr_max_kb * 1024,
      "stderr",
      `${context.limits.stderr_max_kb} KB`,
    );
    const truncated =
      remoteResponse.truncated || stdoutTrunc.truncated || stderrTrunc.truncated;

    const evalSummary = evaluateTestCases(
      stdoutTrunc.output,
      context.testCases,
      remoteResponse.duration_ms,
    );

    const isUnavailableOrTransient =
      remoteResponse.status === "runner_unavailable" ||
      remoteResponse.status === "rate_limited";

    let status: "passed" | "failed" | "compile_error" | "runtime_error" | "timeout" | "memory_limit" | "output_limit";
    switch (remoteResponse.status) {
      case "compile_error":
        status = "compile_error";
        break;
      case "timeout":
        status = "timeout";
        break;
      case "memory_limit":
        status = "memory_limit";
        break;
      case "output_limit":
        status = "output_limit";
        break;
      case "runtime_error":
      case "runner_unavailable":
      case "rate_limited":
      case "invalid_request":
        status = "runtime_error";
        break;
      case "ok":
        status =
          truncated && context.testCases.length === 0
            ? "output_limit"
            : context.testCases.length > 0 &&
                evalSummary.passedTests < evalSummary.totalTests
              ? "failed"
              : "passed";
        break;
    }

    return {
      result: ExecutionResultSchema.parse({
        status,
        stdout: stdoutTrunc.output,
        stderr: stderrTrunc.output,
        exitCode: remoteResponse.exit_code,
        durationMs: remoteResponse.duration_ms,
        truncated,
        testResults: evalSummary.testResults,
        passedTests: evalSummary.passedTests,
        totalTests: evalSummary.totalTests,
        executedAt: remoteResponse.executed_at,
      }),
      cacheable: !isUnavailableOrTransient,
      honestNotice: remoteResponse.message,
    };
  }
}
