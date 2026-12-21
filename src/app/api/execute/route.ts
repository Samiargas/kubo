import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/auth/server";
import { isSupabaseConfigured } from "@/lib/auth/supabase-config";
import {
  handleJsonStdioV1Execute,
  REMOTE_PROTOCOL_VERSION,
} from "@/lib/execution/remote-sandbox";

export const dynamic = "force-dynamic";

const EXECUTE_RATE_LIMIT_PER_MIN = 20;
const ONE_MINUTE_MS = 60_000;
const MAX_RATE_KEYS = 2_000;
const executeRateBuckets = new Map<string, number[]>();

function resolveClientKey(request: Request): string {
  const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    const firstIp = vercelForwarded.split(",")[0]?.trim();
    if (firstIp) {
      return `ip:${firstIp}`;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return `ip:${realIp}`;
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) {
      return `ip:${firstIp}`;
    }
  }

  return "ip:local";
}

function consumeExecuteRateLimit(key: string): {
  allowed: boolean;
  retryAfterSec: number;
} {
  const nowMs = Date.now();
  const cutoff = nowMs - ONE_MINUTE_MS;
  if (executeRateBuckets.size >= MAX_RATE_KEYS && !executeRateBuckets.has(key)) {
    const oldestKey = executeRateBuckets.keys().next().value;
    if (oldestKey) executeRateBuckets.delete(oldestKey);
  }
  const existing = (executeRateBuckets.get(key) ?? []).filter(
    (ts) => ts > cutoff,
  );
  if (existing.length >= EXECUTE_RATE_LIMIT_PER_MIN) {
    const oldest = existing[0] ?? nowMs;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + ONE_MINUTE_MS - nowMs) / 1_000),
    );
    executeRateBuckets.set(key, existing);
    return { allowed: false, retryAfterSec };
  }
  existing.push(nowMs);
  executeRateBuckets.set(key, existing);
  return { allowed: true, retryAfterSec: 0 };
}

export async function POST(request: Request): Promise<NextResponse> {
  const remoteRunnerUrl = process.env.CODELEARN_REMOTE_SANDBOX_URL?.trim();
  let clientKey = resolveClientKey(request);

  if (remoteRunnerUrl && isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = (await supabase?.auth.getUser()) ?? { data: { user: null } };
      if (!user?.id) {
        return NextResponse.json(
          {
            protocol: REMOTE_PROTOCOL_VERSION,
            language_id: "unknown",
            status: "invalid_request",
            connected: false,
            stdout: "",
            stderr: "Authentication required for remote execution.",
            exit_code: null,
            duration_ms: 0,
            truncated: false,
            message: {
              es: "Inicia sesión para ejecutar código en el sandbox remoto.",
              en: "Sign in to run code in the remote sandbox.",
            },
            executed_at: new Date().toISOString(),
          },
          { status: 401, headers: { "Cache-Control": "no-store" } },
        );
      }
      clientKey = `user:${user.id}`;
    } catch {
      return NextResponse.json(
        {
          protocol: REMOTE_PROTOCOL_VERSION,
          language_id: "unknown",
          status: "runner_unavailable",
          connected: false,
          stdout: "",
          stderr: "Unable to verify session for remote execution.",
          exit_code: null,
          duration_ms: 0,
          truncated: false,
          message: {
            es: "No se pudo verificar tu sesión para ejecutar en remoto.",
            en: "Could not verify your session for remote execution.",
          },
          executed_at: new Date().toISOString(),
        },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }
  }

  const rate = consumeExecuteRateLimit(clientKey);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        protocol: REMOTE_PROTOCOL_VERSION,
        language_id: "unknown",
        status: "rate_limited",
        connected: false,
        stdout: "",
        stderr: `Rate limit exceeded (${EXECUTE_RATE_LIMIT_PER_MIN}/min). Retry in ${rate.retryAfterSec}s.`,
        exit_code: null,
        duration_ms: 0,
        truncated: false,
        message: {
          es: `Demasiadas ejecuciones seguidas. Espera ${rate.retryAfterSec} s e inténtalo de nuevo.`,
          en: `Too many requests in a row. Wait ${rate.retryAfterSec}s and try again.`,
        },
        executed_at: new Date().toISOString(),
      },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(rate.retryAfterSec),
        },
      },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    rawBody = null;
  }

  const handled = await handleJsonStdioV1Execute(rawBody, {
    remoteRunnerUrl: remoteRunnerUrl || undefined,
    remoteRunnerToken: process.env.CODELEARN_REMOTE_SANDBOX_TOKEN || undefined,
  });

  return NextResponse.json(handled.body, {
    status: handled.httpStatus,
    headers: { "Cache-Control": "no-store" },
  });
}
