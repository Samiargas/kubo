export interface SupabasePublicConfig {
  url: string;
  anonKey: string;
}

export interface SupabaseConfigStatus {
  configured: boolean;
  config: SupabasePublicConfig | null;
  reason: "ok" | "missing_env" | "invalid_url";
}

type SupabaseEnvInput = {
  NEXT_PUBLIC_SUPABASE_URL?: string | undefined;
  NEXT_PUBLIC_SUPABASE_ANON_KEY?: string | undefined;
};

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Safely resolves the optional public Supabase configuration.
 *
 * IMPORTANT: When `env` is omitted, `process.env.NEXT_PUBLIC_*` variables are
 * accessed statically so Next.js / Webpack can inline them in client bundles.
 * Never throws or logs when credentials are absent so local-first mode works
 * cleanly with zero errors.
 */
export function getSupabaseConfigStatus(
  env?: SupabaseEnvInput,
): SupabaseConfigStatus {
  const rawUrl = (
    env ? env.NEXT_PUBLIC_SUPABASE_URL : process.env.NEXT_PUBLIC_SUPABASE_URL
  )?.trim();
  const rawAnonKey = (
    env
      ? env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )?.trim();

  if (!rawUrl || !rawAnonKey) {
    return {
      configured: false,
      config: null,
      reason: "missing_env",
    };
  }

  const normalizedUrl = rawUrl.replace(/\/+$/, "");
  if (!isValidHttpUrl(normalizedUrl)) {
    return {
      configured: false,
      config: null,
      reason: "invalid_url",
    };
  }

  return {
    configured: true,
    config: {
      url: normalizedUrl,
      anonKey: rawAnonKey,
    },
    reason: "ok",
  };
}

export function getSupabasePublicConfig(
  env?: SupabaseEnvInput,
): SupabasePublicConfig | null {
  return getSupabaseConfigStatus(env).config;
}

export function isSupabaseConfigured(env?: SupabaseEnvInput): boolean {
  return getSupabaseConfigStatus(env).configured;
}
