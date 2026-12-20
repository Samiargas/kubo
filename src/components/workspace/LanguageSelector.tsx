"use client";

import { Cloud, Cpu, Eye, Laptop, Lock } from "lucide-react";
import type { Locale, UniversalAdapterLanguage } from "@/lib/contracts";
import type { LanguagePackManifest } from "@/lib/execution";

interface LanguageSelectorProps {
  selectedLanguage: UniversalAdapterLanguage;
  packs: Record<UniversalAdapterLanguage, LanguagePackManifest | undefined>;
  locale: Locale;
  comparingReference: boolean;
  onSelectLanguage: (lang: UniversalAdapterLanguage) => void;
  onToggleReference: () => void;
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
): {
  label: string;
  compactLabel: string;
  tone: "local" | "lazy" | "server";
  runnableNow: boolean;
} {
  if (!pack || pack.status === "local_instant") {
    return {
      label: locale === "es" ? "Local" : "Local",
      compactLabel: locale === "es" ? "Local" : "Local",
      tone: "local",
      runnableNow: true,
    };
  }
  if (pack.status === "local_on_demand") {
    return {
      label: locale === "es" ? "Lectura · ~14 MB" : "Read · ~14 MB",
      compactLabel: locale === "es" ? "Lectura" : "Read",
      tone: "lazy",
      runnableNow: pack.honest_metadata.ready_for_execution,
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
}: LanguageSelectorProps) {
  const activePack = packs[selectedLanguage];
  const activeBadge = getRuntimeBadge(activePack, locale);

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
            const badge = getRuntimeBadge(pack, locale);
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
        className={`mt-2 flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-[11px] leading-snug ${
          activeBadge.runnableNow
            ? "bg-status-success/10 text-text-primary"
            : "bg-status-warning/10 text-text-primary"
        }`}
      >
        {activeBadge.runnableNow ? (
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
        <p className="min-w-0">
          <span className="font-semibold">
            {activePack?.honest_metadata.status_label[locale] ??
              activeBadge.label}
            :
          </span>{" "}
          {activeBadge.runnableNow
            ? activePack?.honest_metadata.notice[locale]
            : locale === "es"
              ? `${activePack?.honest_metadata.notice.es ?? ""} Modo lectura/comparación activo: puedes editar, guardar tu borrador y comparar sintaxis; ejecuta en JavaScript para validar las pruebas en local.`
              : `${activePack?.honest_metadata.notice.en ?? ""} Read/compare mode active: you can edit, auto-save drafts, and compare syntax; switch to JavaScript to run tests locally.`}
        </p>
      </div>
    </div>
  );
}
