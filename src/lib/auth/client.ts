import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "./supabase-config";

let browserClient: SupabaseClient | null = null;
let browserClientKey: string | null = null;

/**
 * Returns a singleton Supabase browser client when public credentials are
 * configured, or `null` silently in SSR / local-first mode without credentials.
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (typeof window === "undefined") {
    return null;
  }

  const config = getSupabasePublicConfig();
  if (!config) {
    return null;
  }

  const cacheKey = `${config.url}::${config.anonKey}`;
  if (browserClient && browserClientKey === cacheKey) {
    return browserClient;
  }

  browserClient = createBrowserClient(config.url, config.anonKey);
  browserClientKey = cacheKey;
  return browserClient;
}

export function resetSupabaseBrowserClientForTests(): void {
  browserClient = null;
  browserClientKey = null;
}
