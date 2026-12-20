"use client";

import { WifiOff } from "lucide-react";
import { useAppPreferences } from "./AppPreferencesProvider";

export function OfflineBanner() {
  const { isOnline, preferences } = useAppPreferences();
  const locale = preferences.locale;

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="shrink-0 border-b border-status-warning/35 bg-status-warning/10 px-3 py-2 text-xs text-text-primary sm:px-4"
    >
      <div className="mx-auto flex max-w-6xl items-start gap-2 sm:items-center">
        <WifiOff
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-warning-text sm:mt-0"
          aria-hidden="true"
        />
        <p className="min-w-0 leading-snug">
          {locale === "es" ? (
            <>
              <span className="font-semibold text-status-warning-text">
                Sin conexión:
              </span>{" "}
              tu progreso y borradores se siguen guardando en este dispositivo.
              JavaScript y HTML/CSS continúan funcionando en local.
            </>
          ) : (
            <>
              <span className="font-semibold text-status-warning-text">
                Offline mode:
              </span>{" "}
              your progress and drafts keep saving on this device. JavaScript
              and HTML/CSS continue running locally.
            </>
          )}
        </p>
      </div>
    </div>
  );
}
