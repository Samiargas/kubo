import { NextResponse } from "next/server";
import { EdgeTTS } from "node-edge-tts";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/auth/server";
import { isSupabaseConfigured } from "@/lib/auth/supabase-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };
const MAX_TTS_CHARS = 2400;

const VOICE_MAP = {
  "es-CO": {
    female: "es-CO-SalomeNeural",
    male: "es-CO-GonzaloNeural",
  },
  "es-MX": {
    female: "es-MX-DaliaNeural",
    male: "es-MX-JorgeNeural",
  },
  "es-ES": {
    female: "es-ES-ElviraNeural",
    male: "es-ES-AlvaroNeural",
  },
  "en-US": {
    female: "en-US-JennyNeural",
    male: "en-US-GuyNeural",
  },
} as const;

const ttsRequestSchema = z.object({
  text: z.string().trim().min(1, "El texto no puede estar vacío.").max(MAX_TTS_CHARS),
  gender: z.enum(["female", "male"]).default("female"),
  accent: z.enum(["es-CO", "es-MX", "es-ES", "en-US"]).default("es-CO"),
  rate: z.number().min(0.75).max(1.5).default(1),
});

const RATE_WINDOW_MS = 60_000;
const AUTH_RATE_MAX_REQUESTS = 30;
const GUEST_RATE_MAX_REQUESTS = 12;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkTtsRateLimit(
  key: string,
  maxRequests: number,
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (bucket.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  bucket.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function getClientIp(request: Request): string {
  const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    const first = vercelForwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "local";
}

function isSameOriginRequest(request: Request): boolean {
  const secFetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return false;
  }

  const rawHost =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const expectedHost = rawHost?.split(",")[0]?.trim().toLowerCase() ?? "";

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      return Boolean(expectedHost && originHost === expectedHost);
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const refererHost = new URL(referer).host.toLowerCase();
      return Boolean(expectedHost && refererHost === expectedHost);
    } catch {
      return false;
    }
  }

  // In production, block raw cross-site / script POSTs lacking Origin & Referer.
  return process.env.NODE_ENV !== "production";
}

function toEdgeRate(rate: number): string {
  const pct = Math.round((rate - 1) * 100);
  return pct >= 0 ? `+${pct}%` : `${pct}%`;
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Origen no permitido para el servicio de voz." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json(
      { ok: false, error: "Content-Type debe ser application/json." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  let rateKey = `ip:${getClientIp(request)}`;
  let maxRequests = GUEST_RATE_MAX_REQUESTS;
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user?.id) {
          rateKey = `user:${user.id}`;
          maxRequests = AUTH_RATE_MAX_REQUESTS;
        }
      }
    } catch {
      // Keep guest IP limit when session lookup fails
    }
  }

  const rateLimit = checkTtsRateLimit(rateKey, maxRequests);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Demasiadas solicitudes de voz. Intenta en unos segundos." },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(rateLimit.retryAfterSec),
        },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "JSON inválido." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = ttsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || "Parámetros inválidos." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const { text, gender, accent, rate } = parsed.data;
  const voice = VOICE_MAP[accent][gender];

  try {
    const tts = new EdgeTTS({
      voice,
      lang: accent,
      outputFormat: "audio-24khz-48kbitrate-mono-mp3",
      rate: toEdgeRate(rate),
      timeout: 15000,
    });

    const chunks: Buffer[] = [];
    for await (const chunk of tts.streamAudio(text)) {
      if (Buffer.isBuffer(chunk)) {
        chunks.push(chunk);
      }
    }

    if (chunks.length === 0) {
      return NextResponse.json(
        { ok: false, error: "No se generó audio." },
        { status: 502, headers: NO_STORE_HEADERS },
      );
    }

    const audioBuffer = Buffer.concat(chunks);
    return new Response(new Uint8Array(audioBuffer), {
      status: 200,
      headers: {
        ...NO_STORE_HEADERS,
        "Content-Type": "audio/mpeg",
        "Content-Length": String(audioBuffer.byteLength),
        "X-TTS-Voice": voice,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al sintetizar voz.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }
}
