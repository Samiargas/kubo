"use client";

import { Cloud, Cpu, Download, Eye, Laptop, Loader2, Lock, WifiOff } from "lucide-react";
import type { Locale, UniversalAdapterLanguage } from "@/lib/contracts";
import type { LanguagePackManifest, PyodideLoadProgress } from "@/lib/execution";

interface LanguageSelectorProps {
  selectedLanguage: UniversalAdapterLanguage;
  packs: Record<UniversalAdapterLanguage, LanguagePackManifest | undefined>;
  locale: Locale;
  comparingReference: boolean;
  onSelectLanguage: (lang: UniversalAdapterLanguage) => void;
  onToggleReference: () => void;
  pyodideProgress?: Readonly<PyodideLoadProgress>;
  isOnline?: boolean;
}

const LANGUAGES: readonly UniversalAdapterLanguage[] = [
  "javascript",
  "python",
  "rust",
];

const SHORT_NAMES: Record<UniversalAdapterLanguage, string> = {
  javascript: "JavaScript",
  python: "Python",
  rust: "Rust",
};

function getRuntimeBadge(
  pack: LanguagePackManifest | undefined,
  locale: Locale,
  pyodideProgress?: Readonly<PyodideLoadProgress>,
  isOnline = true,
): {
  label: string;
  compactLabel: string;
  tone: "local" | "lazy" | "server";
  runnableNow: boolean;
} {
  if (!pack || pack.status === "local_instant") {
    return {
      label: "Local",
      compactLabel: "Local",
      tone: "local",
      runnableNow: true,
    };
  }
  if (pack.status === "local_on_demand") {
    const ready = pack.honest_metadata.ready_for_execution;
    const downloadMb = pack.honest_metadata.initial_download_mb ?? 14;
    if (ready) {
      if (pyodideProgress?.stage === "ready") {
        return {
          label: locale === "es" ? "Local · Listo" : "Local · Ready",
          compactLabel: locale === "es" ? "Listo" : "Ready",
          tone: "local",
          runnableNow: true,
        };
      }
      if (pyodideProgress?.stage === "downloading") {
        return {
          label:
            locale === "es"
              ? `Descargando ${pyodideProgress.percent}%`
              : `Downloading ${pyodideProgress.percent}%`,
          compactLabel: `${pyodideProgress.percent}%`,
          tone: "lazy",
          runnableNow: true,
        };
      }
      if (pyodideProgress?.stage === "initializing") {
        return {
          label: locale === "es" ? "Inicializando..." : "Initializing...",
          compactLabel: locale === "es" ? "Cargando" : "Loading",
          tone: "lazy",
          runnableNow: true,
        };
      }
      if (pyodideProgress?.stage === "offline" || !isOnline) {
        return {
          label:
            locale === "es"
              ? `Sin conexión · ~${downloadMb} MB`
              : `Offline · ~${downloadMb} MB`,
          compactLabel: locale === "es" ? "Offline" : "Offline",
          tone: "lazy",
          runnableNow: true,
        };
      }
      return {
        label:
          locale === "es"
            ? `Bajo demanda · ~${downloadMb} MB`
            : `On demand · ~${downloadMb} MB`,
        compactLabel: `~${downloadMb} MB`,
        tone: "lazy",
        runnableNow: true,
      };
    }

    return {
      label:
        locale === "es"
          ? `Lectura · ~${downloadMb} MB`
          : `Read · ~${downloadMb} MB`,
      compactLabel: locale === "es" ? "Lectura" : "Read",
      tone: "lazy",
      runnableNow: false,
    };
  }
  return {
    label: locale === "es" ? "Servidor · Lectura" : "Server · Read",
    compactLabel: locale === "es" ? "Servidor" : "Server",
    tone: "server",
    runnableNow: pack.honest_metadata.ready_for_execution,
  };
}

export function LanguageSelector({
  selectedLanguage,
  packs,
  locale,
  comparingReference,
  onSelectLanguage,
  onToggleReference,
  pyodideProgress,
  isOnline = true,
}: LanguageSelectorProps) {
  const activePack = packs[selectedLanguage];
  const activeBadge = getRuntimeBadge(
    activePack,
    locale,
    selectedLanguage === "python" ? pyodideProgress : undefined,
    isOnline,
  );
  const isPythonLazy =
    selectedLanguage === "python" &&
    activePack?.status === "local_on_demand" &&
    Boolean(activePack.honest_metadata.ready_for_execution);
  const isPyodideBusy =
    isPythonLazy &&
    (pyodideProgress?.stage === "downloading" ||
      pyodideProgress?.stage === "initializing");
  const isPyodideOfflinePending =
    isPythonLazy &&
    (pyodideProgress?.stage === "offline" ||
      (!isOnline && pyodideProgress?.stage !== "ready"));
  const isPyodideReady = isPythonLazy && pyodideProgress?.stage === "ready";
  const downloadMb = activePack?.honest_metadata.initial_download_mb ?? 14;

  const statusToneClass = isPyodideReady
    ? "bg-status-success/10 text-text-primary"
    : isPyodideOfflinePending
      ? "bg-status-warning/15 text-text-primary"
      : isPythonLazy
        ? "bg-accent/10 text-text-primary"
        : activeBadge.runnableNow
          ? "bg-status-success/10 text-text-primary"
          : "bg-status-warning/10 text-text-primary";

  return (
    <div className="border-b border-border-subtle bg-bg-surface px-2.5 py-2 sm:px-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Language comparison tabs */}
        <div
          role="tablist"
          aria-label={
            locale === "es"
              ? "Comparar lenguaje de programación"
              : "Compare programming language"
          }
          className="flex flex-wrap items-center gap-1"
        >
          {LANGUAGES.map((lang) => {
            const pack = packs[lang];
            const badge = getRuntimeBadge(
              pack,
              locale,
              lang === "python" ? pyodideProgress : undefined,
              isOnline,
            );
            const isSelected = selectedLanguage === lang;

            return (
              <button
                key={lang}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectLanguage(lang)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-border-subtle bg-bg-primary text-text-secondary hover:border-accent/50 hover:text-text-primary"
                }`}
              >
                {badge.tone === "local" ? (
                  <Laptop className="h-3.5 w-3.5 shrink-0 text-status-success" aria-hidden="true" />
                ) : badge.tone === "lazy" ? (
                  <Cpu className="h-3.5 w-3.5 shrink-0 text-status-warning" aria-hidden="true" />
                ) : (
                  <Cloud className="h-3.5 w-3.5 shrink-0 text-text-secondary" aria-hidden="true" />
                )}
                <span>{SHORT_NAMES[lang]}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                    badge.tone === "local"
                      ? "bg-status-success/15 text-status-success"
                      : badge.tone === "lazy"
                        ? "bg-status-warning/15 text-status-warning"
                        : "bg-bg-elevated text-text-secondary"
                  }`}
                >
                  <span className="sm:hidden">{badge.compactLabel}</span>
                  <span className="hidden sm:inline">{badge.label}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Compare reference toggle */}
        <button
          type="button"
          onClick={onToggleReference}
          aria-pressed={comparingReference}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            comparingReference
              ? "border-accent bg-accent text-accent-foreground"
              : "border-border-subtle bg-bg-elevated text-text-primary hover:border-accent"
          }`}
        >
          <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {comparingReference
              ? locale === "es"
                ? "Volver a mi código"
                : "Back to my code"
              : locale === "es"
                ? "Referencia"
                : "Reference"}
          </span>
        </button>
      </div>

      {/* Honest runtime mode notice */}
      <div
        role="status"
        aria-live="polite"
        className={`mt-2 flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-[11px] leading-snug ${statusToneClass}`}
      >
        {isPyodideBusy ? (
          <Loader2
            className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin text-accent"
            aria-hidden="true"
          />
        ) : isPyodideOfflinePending ? (
          <WifiOff
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-warning"
            aria-hidden="true"
          />
        ) : isPythonLazy && !isPyodideReady ? (
          <Download
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent"
            aria-hidden="true"
          />
        ) : activeBadge.runnableNow ? (
          <Laptop
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-success"
            aria-hidden="true"
          />
        ) : (
          <Lock
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-warning"
            aria-hidden="true"
          />
        )}

        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="min-w-0">
            <span className="font-semibold">
              {isPyodideReady
                ? locale === "es"
                  ? "Python listo en local:"
                  : "Python ready locally:"
                : isPyodideOfflinePending
                  ? locale === "es"
                    ? "Sin conexión para primera descarga:"
                    : "Offline for first download:"
                  : `${
                      activePack?.honest_metadata.status_label[locale] ??
                      activeBadge.label
                    }:`}
            </span>{" "}
            {isPyodideBusy && pyodideProgress
              ? pyodideProgress.message[locale]
              : isPyodideReady && pyodideProgress
                ? pyodideProgress.message[locale]
                : isPyodideOfflinePending
                  ? locale === "es"
                    ? `Pyodide (~${downloadMb} MB) requiere internet la primera vez para descargarse; después funcionará sin conexión.`
                    : `Pyodide (~${downloadMb} MB) needs internet on first use to download; afterwards it works offline.`
                  : activeBadge.runnableNow
                    ? activePack?.honest_metadata.notice[locale]
                    : locale === "es"
                      ? `${activePack?.honest_metadata.notice.es ?? ""} Modo lectura/comparación activo: puedes editar, guardar tu borrador y comparar sintaxis; ejecuta en JavaScript o Python para validar las pruebas en local.`
                      : `${activePack?.honest_metadata.notice.en ?? ""} Read/compare mode active: you can edit, auto-save drafts, and compare syntax; switch to JavaScript or Python to run tests locally.`}
          </p>

          {isPyodideBusy && pyodideProgress && (
            <div
              role="progressbar"
              aria-label={
                locale === "es"
                  ? "Progreso de carga de Pyodide"
                  : "Pyodide loading progress"
              }
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pyodideProgress.percent}
              className="h-1.5 w-full overflow-hidden rounded-full bg-bg-surface"
            >
              <div
                className="h-full rounded-full bg-accent transition-all duration-150"
                style={{ width: `${Math.max(4, pyodideProgress.percent)}%` }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
