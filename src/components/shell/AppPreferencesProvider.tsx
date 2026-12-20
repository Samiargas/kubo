"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { UserPreferences } from "@/lib/contracts";
import {
  getProgressRepository,
  type UserPreferencesPatch,
} from "@/lib/storage";
import {
  applyThemeToDocument,
  type ResolvedTheme,
  resolveTheme,
} from "@/lib/theme";

const SSR_DEFAULT_PREFERENCES: UserPreferences = {
  locale: "es",
  theme: "system",
  fontSize: "md",
  updatedAt: "",
};

function subscribeOnlineStatus(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot(): boolean {
  if (typeof navigator === "undefined") {
    return true;
  }
  return navigator.onLine;
}

function getOnlineServerSnapshot(): boolean {
  return true;
}

function subscribePrefersDark(callback: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) {
    return () => {};
  }
  const mql = window.matchMedia("(prefers-color-scheme: dark)");
  mql.addEventListener("change", callback);
  return () => {
    mql.removeEventListener("change", callback);
  };
}

function getPrefersDarkSnapshot(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) {
    return false;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function getPrefersDarkServerSnapshot(): boolean {
  return false;
}

export interface AppPreferencesContextValue {
  preferences: UserPreferences;
  hydrated: boolean;
  resolvedTheme: ResolvedTheme;
  isOnline: boolean;
  updatePreferences: (patch: UserPreferencesPatch) => Promise<UserPreferences>;
  refreshPreferences: () => Promise<void>;
}

const AppPreferencesContext = createContext<AppPreferencesContextValue | null>(
  null,
);

export function AppPreferencesProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [preferences, setPreferences] = useState<UserPreferences>(
    SSR_DEFAULT_PREFERENCES,
  );
  const [hydrated, setHydrated] = useState<boolean>(false);

  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getOnlineServerSnapshot,
  );

  const prefersDark = useSyncExternalStore(
    subscribePrefersDark,
    getPrefersDarkSnapshot,
    getPrefersDarkServerSnapshot,
  );

  const resolvedTheme = resolveTheme(preferences.theme, prefersDark);

  const refreshPreferences = useCallback(async () => {
    try {
      const repo = getProgressRepository();
      const loaded = await repo.getPreferences();
      setPreferences(loaded);
      applyThemeToDocument(loaded.theme, loaded.fontSize);
      if (typeof document !== "undefined") {
        document.documentElement.lang = loaded.locale;
      }
    } catch {
      // Non-blocking fallback when storage is unavailable
    } finally {
      setHydrated(true);
    }
  }, []);

  // Load persisted preferences from IndexedDB once on client mount
  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const repo = getProgressRepository();
        const loaded = await repo.getPreferences();
        if (!active) return;
        setPreferences(loaded);
        applyThemeToDocument(loaded.theme, loaded.fontSize);
        if (typeof document !== "undefined") {
          document.documentElement.lang = loaded.locale;
        }
      } catch {
        // Non-blocking fallback when storage is unavailable
      } finally {
        if (active) {
          setHydrated(true);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  // Keep DOM attributes, font size, lang, and <meta name="theme-color"> synced
  useEffect(() => {
    if (!hydrated) return;
    applyThemeToDocument(preferences.theme, preferences.fontSize);
    if (typeof document !== "undefined") {
      document.documentElement.lang = preferences.locale;
    }
  }, [hydrated, preferences.theme, preferences.fontSize, preferences.locale, prefersDark]);

  const updatePreferences = useCallback(
    async (patch: UserPreferencesPatch): Promise<UserPreferences> => {
      const optimistic: UserPreferences = {
        ...preferences,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      setPreferences(optimistic);
      applyThemeToDocument(optimistic.theme, optimistic.fontSize);
      if (typeof document !== "undefined") {
        document.documentElement.lang = optimistic.locale;
      }

      try {
        const repo = getProgressRepository();
        const saved = await repo.savePreferences(patch);
        setPreferences(saved);
        return saved;
      } catch {
        return optimistic;
      }
    },
    [preferences],
  );

  const value = useMemo<AppPreferencesContextValue>(
    () => ({
      preferences,
      hydrated,
      resolvedTheme,
      isOnline,
      updatePreferences,
      refreshPreferences,
    }),
    [
      preferences,
      hydrated,
      resolvedTheme,
      isOnline,
      updatePreferences,
      refreshPreferences,
    ],
  );

  return (
    <AppPreferencesContext.Provider value={value}>
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences(): AppPreferencesContextValue {
  const ctx = useContext(AppPreferencesContext);
  if (!ctx) {
    throw new Error(
      "useAppPreferences must be used within an AppPreferencesProvider.",
    );
  }
  return ctx;
}
