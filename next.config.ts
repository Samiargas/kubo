import crypto from "node:crypto";
import withSerwistInit from "@serwist/next";
import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const revision = crypto.randomUUID();

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  cacheOnNavigation: true,
  reloadOnOnline: true,
  disable: isDev,
  additionalPrecacheEntries: [{ url: "/offline", revision }],
});

function resolveExtraSupabaseOrigins(): string[] {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) return [];
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return [];
    }
    const wsProtocol = parsed.protocol === "https:" ? "wss:" : "ws:";
    return [parsed.origin, `${wsProtocol}//${parsed.host}`];
  } catch {
    return [];
  }
}

const connectSrcOrigins = Array.from(
  new Set([
    "'self'",
    "https://*.supabase.co",
    "wss://*.supabase.co",
    "https://cdn.jsdelivr.net",
    ...resolveExtraSupabaseOrigins(),
    ...(isDev ? ["ws://localhost:*", "ws://127.0.0.1:*"] : []),
  ]),
).join(" ");

const scriptSrc = [
  "'self'",
  "'unsafe-inline'",
  ...(isDev ? ["'unsafe-eval'"] : []),
  "'wasm-unsafe-eval'",
  "blob:",
  "https://cdn.jsdelivr.net",
].join(" ");

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src ${scriptSrc}`,
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  `connect-src ${connectSrcOrigins}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(self), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["node-edge-tts", "ws"],
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default withSerwist(nextConfig);
