"use client";

import type { User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/auth";
import {
  createSupabaseCloudSyncAdapter,
  getProgressRepository,
  hasCompletedGuestMigration,
  markGuestMigrationCompleted,
  migrateGuestDataToAccount,
  subscribeLocalStorageMutations,
  syncRepositoryWithCloud,
  type CloudSyncStatus,
  type SyncUserMeta,
} from "@/lib/storage";
import { useAppPreferences } from "./AppPreferencesProvider";

export interface AuthUserSummary {
  id: string;
  email: string | null;
  displayName: string | null;
}

export interface AuthActionResult {
  ok: boolean;
  message?: string;
  needsEmailConfirmation?: boolean;
}

export interface AuthSyncContextValue {
  configured: boolean;
  loading: boolean;
  user: AuthUserSummary | null;
  syncStatus: CloudSyncStatus;
  pendingCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
  syncVersion: number;
  passwordRecoveryPending: boolean;
  signInWithPassword: (
    email: string,
    password: string,
  ) => Promise<AuthActionResult>;
  signUpWithPassword: (
    email: string,
    password: string,
  ) => Promise<AuthActionResult>;
  signInWithMagicLink: (email: string) => Promise<AuthActionResult>;
  signInWithOAuth: (
    provider: "google" | "github",
  ) => Promise<AuthActionResult>;
  requestPasswordReset: (email: string) => Promise<AuthActionResult>;
  updatePassword: (newPassword: string) => Promise<AuthActionResult>;
  clearPasswordRecovery: () => void;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
}

const AuthSyncContext = createContext<AuthSyncContextValue | null>(null);

function extractUserSummary(user: User | null): AuthUserSummary | null {
  if (!user) return null;
  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const rawName =
    (typeof meta?.full_name === "string" && meta.full_name.trim()) ||
    (typeof meta?.name === "string" && meta.name.trim()) ||
    null;
  return {
    id: user.id,
    email: user.email ?? null,
    displayName: rawName,
  };
}

function toSyncUserMeta(user: AuthUserSummary): SyncUserMeta {
  return {
    email: user.email,
    displayName: user.displayName,
  };
}

function buildAuthCallbackUrl(nextPath = "/progress"): string {
  const encodedNext = encodeURIComponent(nextPath);
  if (typeof window === "undefined") {
    return `/auth/callback?next=${encodedNext}`;
  }
  return `${window.location.origin}/auth/callback?next=${encodedNext}`;
}

export function AuthSyncProvider({ children }: { children: ReactNode }) {
  const configured = isSupabaseConfigured();
  const { isOnline, refreshPreferences, preferences } = useAppPreferences();
  const locale = preferences.locale;

  const [loading, setLoading] = useState<boolean>(configured);
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>(
    configured ? "local_mode" : "local_mode",
  );
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [syncVersion, setSyncVersion] = useState<number>(0);
  const [passwordRecoveryPending, setPasswordRecoveryPending] =
    useState<boolean>(false);

  const userRef = useRef<AuthUserSummary | null>(null);
  const isOnlineRef = useRef<boolean>(isOnline);
  const syncInFlightRef = useRef<boolean>(false);
  const syncAgainRef = useRef<boolean>(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wasOnlineRef = useRef<boolean>(isOnline);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    isOnlineRef.current = isOnline;
  }, [isOnline]);

  const refreshPendingCount = useCallback(async () => {
    try {
      const repo = getProgressRepository();
      const queue = await repo.listSyncQueue();
      setPendingCount(queue.length);
      return queue.length;
    } catch {
      return 0;
    }
  }, []);

  const runSyncForUser = useCallback(
    async (
      targetUser: AuthUserSummary,
      options: { preferGuestMigration?: boolean } = {},
    ) => {
      if (!configured) return;
      const client = getSupabaseBrowserClient();
      if (!client) return;

      if (!isOnlineRef.current) {
        const count = await refreshPendingCount();
        setSyncStatus("pending_connection");
        setPendingCount(count);
        setLastError(null);
        return;
      }

      if (syncInFlightRef.current) {
        syncAgainRef.current = true;
        return;
      }

      syncInFlightRef.current = true;
      setSyncStatus("syncing");
      setLastError(null);

      let currentTarget: AuthUserSummary | null = targetUser;
      let preferMigration = Boolean(options.preferGuestMigration);

      try {
        while (currentTarget && isOnlineRef.current) {
          syncAgainRef.current = false;
          const repo = getProgressRepository();
          const remote = createSupabaseCloudSyncAdapter(client);
          const shouldMigrate =
            preferMigration || !hasCompletedGuestMigration(currentTarget.id);
          preferMigration = false;

          const result = shouldMigrate
            ? await migrateGuestDataToAccount({
                repo,
                remote,
                userId: currentTarget.id,
                isOnline: isOnlineRef.current,
                userMeta: toSyncUserMeta(currentTarget),
              })
            : await syncRepositoryWithCloud({
                repo,
                remote,
                userId: currentTarget.id,
                isOnline: isOnlineRef.current,
                userMeta: toSyncUserMeta(currentTarget),
              });

          if (shouldMigrate && result.status === "synced") {
            markGuestMigrationCompleted(currentTarget.id);
          }

          // Only update state if the same user is still signed in
          if (userRef.current?.id !== currentTarget.id) {
            break;
          }

          setPendingCount(result.pendingCount);
          setSyncStatus(result.status);
          setLastError(result.errorMessage);
          if (result.syncedAt) {
            setLastSyncedAt(result.syncedAt);
          }
          if (result.preferencesChanged) {
            await refreshPreferences();
          }
          if (result.appliedLocalCount > 0 || result.status === "synced") {
            setSyncVersion((prev) => prev + 1);
          }

          if (syncAgainRef.current && userRef.current && isOnlineRef.current) {
            currentTarget = userRef.current;
          } else {
            currentTarget = null;
          }
        }
      } catch (error) {
        if (currentTarget && userRef.current?.id === currentTarget.id) {
          const message =
            error instanceof Error
              ? error.message
              : "Unexpected sync error.";
          setSyncStatus(
            isOnlineRef.current ? "error" : "pending_connection",
          );
          setLastError(message);
        }
      } finally {
        syncInFlightRef.current = false;
        syncAgainRef.current = false;
      }
    },
    [configured, refreshPendingCount, refreshPreferences],
  );

  const syncNow = useCallback(async () => {
    const currentUser = userRef.current;
    if (!configured || !currentUser) return;
    await runSyncForUser(currentUser);
  }, [configured, runSyncForUser]);

  // Initial session hydration & auth state subscription (no-op when unconfigured)
  useEffect(() => {
    if (!configured) {
      return;
    }

    const client = getSupabaseBrowserClient();
    if (!client) {
      return;
    }

    let active = true;

    async function hydrateSession() {
      try {
        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          if (params.get("auth") === "recovery" || params.get("reset") === "1") {
            setPasswordRecoveryPending(true);
          }
        }
        const {
          data: { session },
        } = await client!.auth.getSession();
        if (!active) return;

        const summary = extractUserSummary(session?.user ?? null);
        userRef.current = summary;
        setUser(summary);

        if (summary) {
          await runSyncForUser(summary, {
            preferGuestMigration: !hasCompletedGuestMigration(summary.id),
          });
        } else {
          await refreshPendingCount();
          setSyncStatus("local_mode");
        }
      } catch {
        if (active) {
          setSyncStatus(isOnlineRef.current ? "local_mode" : "pending_connection");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void hydrateSession();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY") {
        setPasswordRecoveryPending(true);
      }
      const summary = extractUserSummary(session?.user ?? null);
      const previousId = userRef.current?.id ?? null;
      userRef.current = summary;
      setUser(summary);

      if (!summary) {
        setPasswordRecoveryPending(false);
        setSyncStatus("local_mode");
        setLastError(null);
        void refreshPendingCount();
        return;
      }

      if (previousId !== summary.id) {
        void runSyncForUser(summary, {
          preferGuestMigration: !hasCompletedGuestMigration(summary.id),
        });
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [configured, refreshPendingCount, runSyncForUser]);

  // Background sync triggered by local IndexedDB writes
  useEffect(() => {
    if (!configured) return;

    const unsubscribe = subscribeLocalStorageMutations(() => {
      const currentUser = userRef.current;
      void refreshPendingCount();

      if (!currentUser) return;

      if (!isOnlineRef.current) {
        setSyncStatus("pending_connection");
        return;
      }

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        if (userRef.current && isOnlineRef.current) {
          void runSyncForUser(userRef.current);
        }
      }, 1_200);
    });

    return () => {
      unsubscribe();
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [configured, refreshPendingCount, runSyncForUser]);

  // Automatically retry queued sync when regaining connectivity (`online` event)
  useEffect(() => {
    if (!configured) return;

    const wasOnline = wasOnlineRef.current;
    wasOnlineRef.current = isOnline;

    if (!user || !isOnline || wasOnline) return;

    void runSyncForUser(user);
  }, [configured, isOnline, runSyncForUser, user]);

  // Auth actions
  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      const client = getSupabaseBrowserClient();
      if (!client) {
        return {
          ok: false,
          message:
            locale === "es"
              ? "Supabase no está configurado. La app sigue en modo local."
              : "Supabase is not configured. The app stays in local mode.",
        };
      }

      const { error } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        return { ok: false, message: error.message };
      }

      return { ok: true };
    },
    [locale],
  );

  const signUpWithPassword = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      const client = getSupabaseBrowserClient();
      if (!client) {
        return {
          ok: false,
          message:
            locale === "es"
              ? "Supabase no está configurado. La app sigue en modo local."
              : "Supabase is not configured. The app stays in local mode.",
        };
      }

      const { data, error } = await client.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: buildAuthCallbackUrl(),
        },
      });

      if (error) {
        return { ok: false, message: error.message };
      }

      if (!data.session) {
        return {
          ok: true,
          needsEmailConfirmation: true,
          message:
            locale === "es"
              ? "Revisa tu correo para confirmar tu cuenta. Al confirmar, tu progreso local se sincronizará."
              : "Check your email to confirm your account. Once confirmed, your local progress will sync.",
        };
      }

      return { ok: true };
    },
    [locale],
  );

  const signInWithMagicLink = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      const client = getSupabaseBrowserClient();
      if (!client) {
        return {
          ok: false,
          message:
            locale === "es"
              ? "Supabase no está configurado. La app sigue en modo local."
              : "Supabase is not configured. The app stays in local mode.",
        };
      }

      const { error } = await client.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: buildAuthCallbackUrl(),
        },
      });

      if (error) {
        return { ok: false, message: error.message };
      }

      return {
        ok: true,
        needsEmailConfirmation: true,
        message:
          locale === "es"
            ? "Te enviamos un enlace mágico a tu correo para iniciar sesión."
            : "We sent a magic link to your email to sign in.",
      };
    },
    [locale],
  );

  const signInWithOAuth = useCallback(
    async (provider: "google" | "github"): Promise<AuthActionResult> => {
      const client = getSupabaseBrowserClient();
      if (!client) {
        return {
          ok: false,
          message:
            locale === "es"
              ? "Supabase no está configurado. La app sigue en modo local."
              : "Supabase is not configured. The app stays in local mode.",
        };
      }

      const { error } = await client.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: buildAuthCallbackUrl(),
        },
      });

      if (error) {
        return { ok: false, message: error.message };
      }

      return { ok: true };
    },
    [locale],
  );

  const clearPasswordRecovery = useCallback(() => {
    setPasswordRecoveryPending(false);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      let changed = false;
      if (url.searchParams.get("auth") === "recovery") {
        url.searchParams.delete("auth");
        changed = true;
      }
      if (url.searchParams.get("reset") === "1") {
        url.searchParams.delete("reset");
        changed = true;
      }
      if (changed) {
        const nextUrl = `${url.pathname}${url.search}${url.hash}`;
        window.history.replaceState({}, "", nextUrl);
      }
    }
  }, []);

  const requestPasswordReset = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      const client = getSupabaseBrowserClient();
      if (!client) {
        return {
          ok: false,
          message:
            locale === "es"
              ? "Supabase no está configurado. La app sigue en modo local."
              : "Supabase is not configured. The app stays in local mode.",
        };
      }

      const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: buildAuthCallbackUrl("/progress?reset=1"),
      });

      if (error) {
        return { ok: false, message: error.message };
      }

      return {
        ok: true,
        needsEmailConfirmation: true,
        message:
          locale === "es"
            ? "Te enviamos un enlace de recuperación a tu correo. Ábrelo para crear una nueva contraseña (revisa también spam)."
            : "We sent a recovery link to your email. Open it to set a new password (check spam too).",
      };
    },
    [locale],
  );

  const updatePassword = useCallback(
    async (newPassword: string): Promise<AuthActionResult> => {
      const client = getSupabaseBrowserClient();
      if (!client) {
        return {
          ok: false,
          message:
            locale === "es"
              ? "Supabase no está configurado. La app sigue en modo local."
              : "Supabase is not configured. The app stays in local mode.",
        };
      }

      if (newPassword.length < 6) {
        return {
          ok: false,
          message:
            locale === "es"
              ? "La nueva contraseña debe tener al menos 6 caracteres."
              : "The new password must be at least 6 characters long.",
        };
      }

      const { error } = await client.auth.updateUser({ password: newPassword });

      if (error) {
        return { ok: false, message: error.message };
      }

      clearPasswordRecovery();
      return {
        ok: true,
        message:
          locale === "es"
            ? "Contraseña actualizada correctamente."
            : "Password updated successfully.",
      };
    },
    [clearPasswordRecovery, locale],
  );

  const signOut = useCallback(async () => {
    const client = getSupabaseBrowserClient();
    if (client) {
      await client.auth.signOut();
    }
    userRef.current = null;
    setUser(null);
    setPasswordRecoveryPending(false);
    setSyncStatus("local_mode");
    setLastError(null);
    setLastSyncedAt(null);
  }, []);

  const effectiveSyncStatus: CloudSyncStatus =
    configured && user && !isOnline && syncStatus !== "syncing"
      ? "pending_connection"
      : syncStatus;

  const value = useMemo<AuthSyncContextValue>(
    () => ({
      configured,
      loading,
      user,
      syncStatus: effectiveSyncStatus,
      pendingCount,
      lastSyncedAt,
      lastError,
      syncVersion,
      passwordRecoveryPending,
      signInWithPassword,
      signUpWithPassword,
      signInWithMagicLink,
      signInWithOAuth,
      requestPasswordReset,
      updatePassword,
      clearPasswordRecovery,
      signOut,
      syncNow,
    }),
    [
      configured,
      loading,
      user,
      effectiveSyncStatus,
      pendingCount,
      lastSyncedAt,
      lastError,
      syncVersion,
      passwordRecoveryPending,
      signInWithPassword,
      signUpWithPassword,
      signInWithMagicLink,
      signInWithOAuth,
      requestPasswordReset,
      updatePassword,
      clearPasswordRecovery,
      signOut,
      syncNow,
    ],
  );

  return (
    <AuthSyncContext.Provider value={value}>
      {children}
    </AuthSyncContext.Provider>
  );
}

export function useAuthSync(): AuthSyncContextValue {
  const ctx = useContext(AuthSyncContext);
  if (!ctx) {
    throw new Error("useAuthSync must be used within an AuthSyncProvider.");
  }
  return ctx;
}
