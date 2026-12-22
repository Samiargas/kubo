import type { BuiltSocraticPrompt } from "./prompt-builder";
import type { TutorFallbackReason } from "./types";

export type ConfiguredProviderKind =
  | "openai_compatible"
  | "gemini"
  | "mi_agente";

export interface ResolvedProviderConfig {
  kind: ConfiguredProviderKind;
  apiKey: string;
  baseUrl: string;
  model: string;
  label: string;
}

export type ProviderCallOutcome =
  | {
      ok: true;
      text: string;
      provider: string;
    }
  | {
      ok: false;
      reason: Extract<
        TutorFallbackReason,
        "no_api_key" | "provider_error" | "provider_timeout"
      >;
      detail?: string;
    };

/**
 * Reads server-only environment variables to determine whether an AI provider is
 * configured. Never reads `NEXT_PUBLIC_*` keys so secrets never reach the browser.
 */
export function resolveServerProviderConfig(
  env: Record<string, string | undefined> = process.env,
): ResolvedProviderConfig | null {
  const preferred = env.TUTOR_PROVIDER?.trim().toLowerCase();

  const openAiKey = env.TUTOR_API_KEY?.trim() || env.OPENAI_API_KEY?.trim();
  const geminiKey =
    env.GEMINI_API_KEY?.trim() || env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
  const agenteUrl = env.AGENTE_URL?.trim();
  const agenteKey = env.AGENTE_KUBO_KEY?.trim() ?? "";

  if (preferred === "mi_agente" && agenteUrl) {
    return {
      kind: "mi_agente",
      apiKey: agenteKey,
      baseUrl: agenteUrl.replace(/\/+$/, ""),
      model: "mi-agente",
      label: "mi-agente",
    };
  }

  if (preferred === "gemini" && geminiKey) {
    const model = env.TUTOR_MODEL?.trim() || "gemini-2.5-flash";
    const baseUrl = (
      env.TUTOR_API_BASE_URL?.trim() ||
      "https://generativelanguage.googleapis.com/v1beta"
    ).replace(/\/+$/, "");
    return {
      kind: "gemini",
      apiKey: geminiKey,
      baseUrl,
      model,
      label: `gemini:${model}`,
    };
  }

  if (openAiKey && preferred !== "gemini") {
    const model = env.TUTOR_MODEL?.trim() || "gpt-4o-mini";
    const baseUrl = (
      env.TUTOR_API_BASE_URL?.trim() ||
      env.OPENAI_BASE_URL?.trim() ||
      "https://api.openai.com/v1"
    ).replace(/\/+$/, "");
    return {
      kind: "openai_compatible",
      apiKey: openAiKey,
      baseUrl,
      model,
      label: `openai-compatible:${model}`,
    };
  }

  if (geminiKey) {
    const model = env.TUTOR_MODEL?.trim() || "gemini-2.5-flash";
    const baseUrl = (
      env.TUTOR_API_BASE_URL?.trim() ||
      "https://generativelanguage.googleapis.com/v1beta"
    ).replace(/\/+$/, "");
    return {
      kind: "gemini",
      apiKey: geminiKey,
      baseUrl,
      model,
      label: `gemini:${model}`,
    };
  }

  if (!preferred && agenteUrl) {
    return {
      kind: "mi_agente",
      apiKey: agenteKey,
      baseUrl: agenteUrl.replace(/\/+$/, ""),
      model: "mi-agente",
      label: "mi-agente",
    };
  }

  return null;
}

interface OpenAiChatResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
}

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

interface MiAgenteChatResponse {
  ok?: boolean;
  reply?: string;
  modelUsed?: string;
  error?: {
    code?: string;
    message?: string;
  } | null;
}

export interface MiAgenteProviderContext {
  sessionId: string;
  topic: string;
  level: "principiante" | "intermedio" | "avanzado";
  locale: "es" | "en";
  isFundamentals?: boolean;
}

export interface CallTutorProviderOptions {
  prompt: BuiltSocraticPrompt;
  maxOutputTokens: number;
  timeoutMs: number;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  miAgenteContext?: MiAgenteProviderContext;
}

/**
 * Invokes the configured server-side AI provider with strict timeout and token caps.
 * Never throws on provider failure or timeout; returns a structured outcome so the
 * service can fall back honestly to local Socratic guidance.
 */
export async function callTutorProvider(
  options: CallTutorProviderOptions,
): Promise<ProviderCallOutcome> {
  const config = resolveServerProviderConfig(options.env);
  if (!config) {
    return { ok: false, reason: "no_api_key" };
  }

  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchFn !== "function") {
    return {
      ok: false,
      reason: "provider_error",
      detail: "fetch is not available in this runtime",
    };
  }

  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => {
    controller.abort();
  }, options.timeoutMs);

  try {
    if (config.kind === "mi_agente") {
      const ctx: MiAgenteProviderContext = options.miAgenteContext ?? {
        sessionId: "kubo-study",
        topic: "Programación en Kubo",
        level: "principiante",
        locale: "es",
        isFundamentals: false,
      };
      const MAX_AGENTE_MESSAGE_CHARS = 3_800;
      const prefix = ctx.isFundamentals
        ? ctx.locale === "en"
          ? "Act as Kubo's Study Mode tutor for this conceptual module: explain clearly with an analogy or short example if helpful, and close with 1 brief check question.\n\n"
          : "Actúa como tutor de Kubo en Modo Estudio para este módulo conceptual: explica con claridad, una analogía o ejemplo corto si ayuda, y cierra con 1 pregunta corta de comprobación.\n\n"
        : ctx.locale === "en"
          ? "Act as Kubo's Socratic tutor: do not give the full solution or code blocks longer than 3 lines; give 1 brief hint or guiding question.\n\n"
          : "Actúa como tutor socrático de Kubo: no des la solución completa ni bloques de más de 3 líneas de código; da 1 pista o pregunta guía breve.\n\n";
      const remaining = Math.max(0, MAX_AGENTE_MESSAGE_CHARS - prefix.length);
      const compactMessage = `${prefix}${options.prompt.userPrompt.slice(0, remaining)}`;

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Origin:
          options.env?.KUBO_ORIGIN?.trim() || "https://kubo-uajb.vercel.app",
      };
      if (config.apiKey) {
        headers["X-Kubo-Key"] = config.apiKey;
      }

      const response = await fetchFn(`${config.baseUrl}/api/chat`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          contractVersion: "1.0",
          sessionId: ctx.sessionId || "kubo-study",
          message: compactMessage,
          mode: "study",
          studyContext: {
            topic: ctx.topic || "Programación en Kubo",
            level: ctx.level || "principiante",
          },
          metadata: {
            language: ctx.locale || "es",
            timezone: "America/Bogota",
            client: "kubo",
          },
        }),
        signal: controller.signal,
      });

      let data: MiAgenteChatResponse | null = null;
      try {
        data = (await response.json()) as MiAgenteChatResponse;
      } catch {
        data = null;
      }

      if (
        response.ok &&
        data?.ok &&
        typeof data.reply === "string" &&
        data.reply.trim()
      ) {
        const provider = data.modelUsed
          ? `mi-agente:${data.modelUsed}`
          : "mi-agente";
        return { ok: true, text: data.reply.trim(), provider };
      }

      return {
        ok: false,
        reason: "provider_error",
        detail: data?.error?.message || `HTTP ${response.status}`,
      };
    }

    if (config.kind === "openai_compatible") {
      const messages = [
        { role: "system", content: options.prompt.systemPrompt },
        ...options.prompt.history.map((turn) => ({
          role: turn.role,
          content: turn.content,
        })),
        { role: "user", content: options.prompt.userPrompt },
      ];

      const response = await fetchFn(`${config.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: config.model,
          messages,
          max_tokens: options.maxOutputTokens,
          temperature: 0.4,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        return {
          ok: false,
          reason: "provider_error",
          detail: `HTTP ${response.status}`,
        };
      }

      const data = (await response.json()) as OpenAiChatResponse;
      const text = data.choices?.[0]?.message?.content?.trim();
      if (!text) {
        return {
          ok: false,
          reason: "provider_error",
          detail: "Empty completion content",
        };
      }

      return { ok: true, text, provider: config.label };
    }

    // Gemini generateContent API
    const contents = [
      ...options.prompt.history.map((turn) => ({
        role: turn.role === "assistant" ? "model" : "user",
        parts: [{ text: turn.content }],
      })),
      {
        role: "user",
        parts: [{ text: options.prompt.userPrompt }],
      },
    ];

    const url = `${config.baseUrl}/models/${encodeURIComponent(config.model)}:generateContent`;
    const response = await fetchFn(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": config.apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: options.prompt.systemPrompt }],
        },
        contents,
        generationConfig: {
          maxOutputTokens: options.maxOutputTokens,
          temperature: 0.4,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        ok: false,
        reason: "provider_error",
        detail: `HTTP ${response.status}`,
      };
    }

    const data = (await response.json()) as GeminiGenerateResponse;
    const text = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim();

    if (!text) {
      return {
        ok: false,
        reason: "provider_error",
        detail: "Empty Gemini candidate text",
      };
    }

    return { ok: true, text, provider: config.label };
  } catch (err) {
    if (
      err instanceof Error &&
      (err.name === "AbortError" || controller.signal.aborted)
    ) {
      return { ok: false, reason: "provider_timeout" };
    }
    return {
      ok: false,
      reason: "provider_error",
      detail: err instanceof Error ? err.message : "Unknown provider error",
    };
  } finally {
    clearTimeout(timeoutHandle);
  }
}
