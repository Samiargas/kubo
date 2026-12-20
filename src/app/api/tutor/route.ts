import { NextResponse } from "next/server";
import { handleTutorRequest } from "@/lib/ai/service";

export const dynamic = "force-dynamic";

function resolveClientKey(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) {
      return `ip:${firstIp}`;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return `ip:${realIp}`;
  }

  return "ip:local";
}

export async function POST(request: Request): Promise<NextResponse> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    rawBody = null;
  }

  const handled = await handleTutorRequest(rawBody, {
    clientKey: resolveClientKey(request),
  });

  const headers: Record<string, string> = {
    "Cache-Control": "no-store",
    ...(handled.headers ?? {}),
  };

  return NextResponse.json(handled.body, {
    status: handled.httpStatus,
    headers,
  });
}
