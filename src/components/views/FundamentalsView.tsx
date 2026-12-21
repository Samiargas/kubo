"use client";

import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Cloud,
  Columns2,
  Cpu,
  Info,
  Laptop,
  MousePointerClick,
  Play,
  ShieldCheck,
  Sparkles,
  SquareStack,
  Terminal,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AppShell, useAppPreferences } from "@/components/shell";
import type {
  FundamentalsAnatomyToken,
  FundamentalsLanguage,
  FundamentalsLevel,
  FundamentalsModule,
} from "@/content/fundamentals-guide";
import type { Locale } from "@/lib/contracts";
import {
  listCompletedFundamentalsIds,
  getProgressRepository,
  toggleFundamentalsModuleCompleted,
} from "@/lib/storage";

interface FundamentalsViewProps {
  modules: readonly FundamentalsModule[];
}

const COMPARE_LANGUAGES: readonly FundamentalsLanguage[] = [
  "python",
  "javascript",
  "rust",
];

function getLevelMeta(level: FundamentalsLevel, locale: Locale) {
  switch (level) {
    case "zero":
      return {
        label: locale === "es" ? "Desde cero" : "From zero",
        className: "bg-status-success/15 text-status-success-text",
      };
    case "core":
      return {
        label: locale === "es" ? "Base esencial" : "Core basics",
        className: "bg-accent/12 text-accent-text",
      };
    case "pro_foundations":
      return {
        label: locale === "es" ? "Nivel profesional" : "Pro foundations",
        className: "bg-status-warning/15 text-status-warning-text",
      };
  }
}

function getLanguageMeta(lang: FundamentalsLanguage, locale: Locale) {
  switch (lang) {
    case "python":
      return {
        name: "Python",
        statusCode: "local_on_demand",
        statusLabel:
          locale === "es" ? "Carga bajo demanda (~14 MB)" : "On-demand (~14 MB)",
        badgeClass: "bg-status-warning/15 text-status-warning-text",
        Icon: Cpu,
      };
    case "javascript":
      return {
        name: "JavaScript",
        statusCode: "local_instant",
        statusLabel:
          locale === "es" ? "Listo en navegador" : "Instant in browser",
        badgeClass: "bg-status-success/15 text-status-success-text",
        Icon: Laptop,
      };
    case "rust":
      return {
        name: "Rust",
        statusCode: "server_sandbox",
        statusLabel:
          locale === "es" ? "Sandbox remoto" : "Remote sandbox",
        badgeClass: "bg-accent/12 text-accent-text",
        Icon: Cloud,
      };
  }
}

export function FundamentalsView({ modules }: FundamentalsViewProps) {
  const { preferences } = useAppPreferences();
  const locale = preferences.locale;
  const searchParams = useSearchParams();
  const requestedModuleId = searchParams.get("module");

  const validModuleIds = useMemo(
    () => new Set(modules.map((m) => m.id)),
    [modules],
  );

  const initialModuleId = useMemo(() => {
    if (requestedModuleId && validModuleIds.has(requestedModuleId)) {
      return requestedModuleId;
    }
    return modules[0]?.id ?? "";
  }, [requestedModuleId, validModuleIds, modules]);

  // Derived selection state so URL query changes apply cleanly without sync setState in useEffect
  const [manualModule, setManualModule] = useState<{
    forQuery: string | null;
    moduleId: string;
  } | null>(null);

  const activeModuleId =
    manualModule &&
    manualModule.forQuery === requestedModuleId &&
    validModuleIds.has(manualModule.moduleId)
      ? manualModule.moduleId
      : initialModuleId;

  const activeIndex = useMemo(() => {
    const found = modules.findIndex((m) => m.id === activeModuleId);
    return found >= 0 ? found : 0;
  }, [modules, activeModuleId]);

  const activeModule = modules[activeIndex] ?? modules[0];
  const previousModule = activeIndex > 0 ? modules[activeIndex - 1] ?? null : null;
  const nextModule =
    activeIndex < modules.length - 1 ? modules[activeIndex + 1] ?? null : null;

  // Derived token selection per module
  const [manualToken, setManualToken] = useState<{
    forModuleId: string;
    tokenId: string;
  } | null>(null);

  const activeToken: FundamentalsAnatomyToken | undefined = useMemo(() => {
    if (!activeModule) return undefined;
    if (manualToken && manualToken.forModuleId === activeModule.id) {
      const matched = activeModule.anatomyTokens.find(
        (t) => t.id === manualToken.tokenId,
      );
      if (matched) return matched;
    }
    return activeModule.anatomyTokens[0];
  }, [activeModule, manualToken]);

  // Multi-language comparator UI state
  const [compareMode, setCompareMode] = useState<"tabs" | "side_by_side">(
    "tabs",
  );
  const [selectedCompareLang, setSelectedCompareLang] =
    useState<FundamentalsLanguage>("python");

  // Practical command/request comparator scenario state (derived per module)
  const [manualScenario, setManualScenario] = useState<{
    forModuleId: string;
    scenarioId: string;
  } | null>(null);

  // IndexedDB completion state
  const [completedIds, setCompletedIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [loaded, setLoaded] = useState<boolean>(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const repo = getProgressRepository();
        const ids = await listCompletedFundamentalsIds(repo, validModuleIds);
        if (!active) return;
        setCompletedIds(ids);
      } catch {
        // Non-blocking storage fallback
      } finally {
        if (active) {
          setLoaded(true);
        }
      }
    }

    void hydrate();

    return () => {
      active = false;
    };
  }, [validModuleIds]);

  const completedCount = completedIds.size;
  const completionPercent =
    modules.length > 0
      ? Math.round((completedCount / modules.length) * 100)
      : 0;

  const isActiveCompleted = activeModule
    ? completedIds.has(activeModule.id)
    : false;

  const handleSelectModule = (moduleId: string) => {
    setManualModule({ forQuery: requestedModuleId, moduleId });
  };

  const handleToggleCompleted = async (moduleId: string) => {
    if (savingId === moduleId) return;
    setSavingId(moduleId);
    try {
      const repo = getProgressRepository();
      const nextCompleted = await toggleFundamentalsModuleCompleted(
        repo,
        moduleId,
      );
      setCompletedIds((prev) => {
        const next = new Set(prev);
        if (nextCompleted) next.add(moduleId);
        else next.delete(moduleId);
        return next;
      });
    } catch {
      // Ignore transient storage errors gracefully
    } finally {
      setSavingId(null);
    }
  };

  if (!activeModule) {
    return null;
  }

  const levelMeta = getLevelMeta(activeModule.level, locale);
  const primarySandboxLang: "python" | "javascript" =
    selectedCompareLang === "javascript" ? "javascript" : "python";
  const secondarySandboxLang: "python" | "javascript" =
    primarySandboxLang === "python" ? "javascript" : "python";

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header & Progress */}
        <section
          aria-labelledby="fundamentals-heading"
          className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-xs sm:p-6"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 max-w-2xl space-y-2.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-accent/12 px-3 py-1 text-xs font-semibold text-accent-text">
                <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {locale === "es"
                    ? `Empieza aquí · ${modules.length} módulos paso a paso`
                    : `Start here · ${modules.length} step-by-step modules`}
                </span>
              </div>

              <h1
                id="fundamentals-heading"
                className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl"
              >
                {locale === "es"
                  ? "Fundamentos del lenguaje"
                  : "Language fundamentals"}
              </h1>

              <p className="text-sm leading-relaxed text-text-secondary sm:text-base">
                {locale === "es"
                  ? "Ruta guiada desde cero hasta bases profesionales: símbolos, lógica, errores, clases, terminal/Git y cómo se conectan Frontend, Backend, APIs y bases de datos."
                  : "A guided path from zero to professional foundations: symbols, logic, errors, classes, terminal/Git, and how Frontend, Backend, APIs, and databases connect."}
              </p>
            </div>

            <div className="w-full shrink-0 rounded-xl border border-border-subtle bg-bg-primary p-4 lg:w-72">
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-text-secondary">
                <span>
                  {locale === "es"
                    ? "Tu progreso local"
                    : "Your local progress"}
                </span>
                <span className="font-mono font-bold text-text-primary">
                  {loaded
                    ? `${completedCount}/${modules.length} (${completionPercent}%)`
                    : `—/${modules.length}`}
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={completionPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={
                  locale === "es"
                    ? "Porcentaje de módulos de fundamentos completados"
                    : "Percentage of fundamentals modules completed"
                }
                className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-bg-elevated"
              >
                <div
                  style={{ width: `${completionPercent}%` }}
                  className="h-full rounded-full bg-status-success transition-all duration-300"
                />
              </div>
              <p className="mt-2 text-[11px] text-text-secondary">
                {locale === "es"
                  ? "Guardado en IndexedDB e incluido en tus respaldos de Progreso."
                  : "Saved in IndexedDB and included in your Progress backups."}
              </p>
            </div>
          </div>
        </section>

        {/* Mobile module selector (compact, zero overflow at 360px) */}
        <section
          aria-label={
            locale === "es"
              ? "Selector de módulo"
              : "Module selector"
          }
          className="space-y-2 lg:hidden"
        >
          <label
            htmlFor="fundamentals-mobile-select"
            className="block text-xs font-semibold text-text-secondary"
          >
            {locale === "es"
              ? `Módulo ${activeModule.order} de ${modules.length}`
              : `Module ${activeModule.order} of ${modules.length}`}
          </label>
          <select
            id="fundamentals-mobile-select"
            value={activeModule.id}
            onChange={(e) => handleSelectModule(e.target.value)}
            className="h-11 w-full rounded-xl border border-border-subtle bg-bg-surface px-3 text-sm font-semibold text-text-primary"
          >
            {modules.map((mod) => {
              const done = completedIds.has(mod.id);
              return (
                <option key={mod.id} value={mod.id}>
                  {done ? "✓ " : ""}
                  {mod.order}. {mod.title[locale]}
                </option>
              );
            })}
          </select>

          <div
            role="tablist"
            aria-label={
              locale === "es"
                ? "Pasos rápidos de fundamentos"
                : "Quick fundamentals steps"
            }
            className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1"
          >
            {modules.map((mod) => {
              const isSelected = mod.id === activeModule.id;
              const isDone = completedIds.has(mod.id);
              return (
                <button
                  key={mod.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectModule(mod.id)}
                  className={`inline-flex h-9 min-w-9 shrink-0 items-center justify-center rounded-lg border px-2 font-mono text-xs font-bold transition-colors ${
                    isSelected
                      ? "border-accent bg-accent-solid text-accent-foreground"
                      : isDone
                        ? "border-status-success/40 bg-status-success/15 text-status-success-text"
                        : "border-border-subtle bg-bg-surface text-text-secondary"
                  }`}
                >
                  {isDone ? "✓" : mod.order}
                </button>
              );
            })}
          </div>
        </section>

        {/* Main layout: sidebar stepper on desktop + active module content */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Desktop 9-module stepper */}
          <aside className="hidden lg:col-span-4 lg:block">
            <nav
              aria-label={
                locale === "es"
                  ? "Módulos de fundamentos"
                  : "Fundamentals modules"
              }
              className="sticky top-20 rounded-2xl border border-border-subtle bg-bg-surface p-3"
            >
              <ol className="space-y-1">
                {modules.map((mod) => {
                  const isActive = mod.id === activeModule.id;
                  const isDone = completedIds.has(mod.id);
                  const modLevel = getLevelMeta(mod.level, locale);
                  return (
                    <li key={mod.id}>
                      <button
                        type="button"
                        aria-current={isActive ? "step" : undefined}
                        onClick={() => handleSelectModule(mod.id)}
                        className={`flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                          isActive
                            ? "border-accent/50 bg-accent/10 text-text-primary"
                            : "border-transparent text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            isDone
                              ? "bg-status-success/15 text-status-success-text"
                              : isActive
                                ? "bg-accent-solid text-accent-foreground"
                                : "bg-bg-elevated text-text-secondary"
                          }`}
                        >
                          {isDone ? (
                            <CheckCircle2
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                          ) : (
                            mod.order
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span
                            className={`block text-xs font-semibold leading-snug ${
                              isActive
                                ? "text-accent-text"
                                : "text-text-primary"
                            }`}
                          >
                            {mod.title[locale]}
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span
                              className={`rounded-full px-1.5 py-0.5 font-semibold ${modLevel.className}`}
                            >
                              {modLevel.label}
                            </span>
                            <span className="text-text-secondary">
                              {mod.estimatedMinutes} min
                            </span>
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>
          </aside>

          {/* Active module detail */}
          <article className="min-w-0 space-y-6 lg:col-span-8">
            {/* Module header & mark-complete CTA */}
            <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-bg-elevated px-2.5 py-0.5 font-mono text-[11px] font-bold text-text-primary">
                  {locale === "es"
                    ? `Módulo ${activeModule.order}/${modules.length}`
                    : `Module ${activeModule.order}/${modules.length}`}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${levelMeta.className}`}
                >
                  {levelMeta.label}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-text-secondary">
                  <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {activeModule.estimatedMinutes} min
                </span>
              </div>

              <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1.5">
                  <h2 className="text-xl font-bold tracking-tight text-text-primary sm:text-2xl">
                    {activeModule.order}. {activeModule.title[locale]}
                  </h2>
                  <p className="text-sm font-medium text-text-secondary">
                    {activeModule.subtitle[locale]}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={savingId === activeModule.id}
                  aria-pressed={isActiveCompleted}
                  onClick={() => void handleToggleCompleted(activeModule.id)}
                  className={`inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors sm:w-auto sm:text-sm ${
                    isActiveCompleted
                      ? "border-status-success/40 bg-status-success/15 text-status-success-text hover:bg-status-success/20"
                      : "border-accent bg-accent-solid text-accent-foreground hover:opacity-95"
                  }`}
                >
                  {isActiveCompleted ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isActiveCompleted
                      ? locale === "es"
                        ? "Completado"
                        : "Completed"
                      : locale === "es"
                        ? "Marcar como completado"
                        : "Mark as completed"}
                  </span>
                </button>
              </div>

              {/* Plain explanation */}
              <div className="mt-5 space-y-3 text-sm leading-relaxed text-text-primary sm:text-base">
                {activeModule.plainExplanation[locale].map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              {/* Key takeaways */}
              <div className="mt-5 rounded-xl border border-border-subtle bg-bg-primary p-4">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-accent-text">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {locale === "es" ? "Ideas clave" : "Key takeaways"}
                  </span>
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-text-primary sm:text-sm">
                  {activeModule.keyTakeaways[locale].map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Interactive Symbol / Anatomy Inspector */}
            <section
              aria-labelledby="inspector-heading"
              className="space-y-4 rounded-2xl border border-border-subtle bg-bg-surface p-5 sm:p-6"
            >
              <div className="space-y-1">
                <h3
                  id="inspector-heading"
                  className="inline-flex items-center gap-2 text-base font-bold text-text-primary sm:text-lg"
                >
                  <MousePointerClick
                    className="h-4 w-4 shrink-0 text-accent-text"
                    aria-hidden="true"
                  />
                  <span>
                    {locale === "es"
                      ? "Inspector interactivo de símbolos"
                      : "Interactive symbol inspector"}
                  </span>
                </h3>
                <p className="text-xs text-text-secondary sm:text-sm">
                  {activeModule.interactiveSnippet.caption[locale]}
                </p>
              </div>

              {/* Clickable annotated code block */}
              <div className="overflow-x-auto rounded-xl border border-border-subtle bg-bg-primary p-4">
                <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-medium text-text-secondary">
                  <span className="font-mono uppercase">
                    {activeModule.interactiveSnippet.language}
                  </span>
                  <span>
                    {locale === "es"
                      ? "Toca un símbolo resaltado"
                      : "Tap a highlighted symbol"}
                  </span>
                </div>
                <pre
                  style={{ fontSize: "var(--code-font-size)" }}
                  className="font-mono leading-7 text-text-primary"
                >
                  {activeModule.interactiveSnippet.lines.map((parts, lineIdx) => (
                    <div key={lineIdx} className="whitespace-pre">
                      {parts.map((part, partIdx) => {
                        if (!part.tokenId) {
                          return <span key={partIdx}>{part.text}</span>;
                        }
                        const isSelected = activeToken?.id === part.tokenId;
                        const labelText =
                          part.text.trim().length > 0
                            ? part.text
                            : locale === "es"
                              ? "sangría"
                              : "indent";
                        return (
                          <button
                            key={partIdx}
                            type="button"
                            aria-pressed={isSelected}
                            aria-label={`${locale === "es" ? "Inspeccionar" : "Inspect"} ${labelText}`}
                            onClick={() =>
                              setManualToken({
                                forModuleId: activeModule.id,
                                tokenId: part.tokenId ?? "",
                              })
                            }
                            className={`inline cursor-pointer rounded px-1 py-0.5 font-mono transition-colors ${
                              isSelected
                                ? "bg-accent-solid font-bold text-accent-foreground ring-2 ring-accent/40"
                                : "border border-accent/40 bg-accent/12 font-semibold text-accent-text hover:bg-accent/20"
                            }`}
                          >
                            {part.text}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </pre>
              </div>

              {/* Easy-to-tap chips strip for every token in the module */}
              <div
                role="group"
                aria-label={
                  locale === "es"
                    ? "Lista de símbolos del módulo"
                    : "Module symbol list"
                }
                className="flex flex-wrap gap-1.5"
              >
                {activeModule.anatomyTokens.map((token) => {
                  const isSelected = activeToken?.id === token.id;
                  return (
                    <button
                      key={token.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() =>
                        setManualToken({
                          forModuleId: activeModule.id,
                          tokenId: token.id,
                        })
                      }
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                        isSelected
                          ? "border-accent bg-accent-solid text-accent-foreground"
                          : "border-border-subtle bg-bg-primary text-text-primary hover:border-accent/60 hover:text-accent-text"
                      }`}
                    >
                      <span>{token.symbol}</span>
                    </button>
                  );
                })}
              </div>

              {/* Live inspector detail card */}
              {activeToken && (
                <div
                  aria-live="polite"
                  className="space-y-3 rounded-xl border border-accent/35 bg-accent/5 p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="rounded-lg bg-accent-solid px-2.5 py-1 font-mono text-xs font-bold text-accent-foreground">
                      {activeToken.symbol}
                    </code>
                    <h4 className="text-sm font-bold text-text-primary sm:text-base">
                      {activeToken.name[locale]}
                    </h4>
                  </div>

                  <p className="text-xs leading-relaxed text-text-primary sm:text-sm">
                    <span className="font-semibold">
                      {locale === "es" ? "Para qué sirve: " : "What it does: "}
                    </span>
                    {activeToken.purpose[locale]}
                  </p>

                  <div>
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
                      {locale === "es" ? "Ejemplo corto" : "Short example"}
                    </p>
                    <pre className="overflow-x-auto rounded-lg border border-border-subtle bg-bg-surface px-3 py-2 font-mono text-xs text-text-primary">
                      <code>{activeToken.shortExample}</code>
                    </pre>
                  </div>

                  <div className="flex items-start gap-2 rounded-lg border border-status-warning/35 bg-status-warning/10 p-3 text-xs text-text-primary">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-status-warning-text"
                      aria-hidden="true"
                    />
                    <p className="leading-relaxed">
                      <span className="font-semibold text-status-warning-text">
                        {locale === "es"
                          ? "Error más común: "
                          : "Common mistake: "}
                      </span>
                      {activeToken.commonMistake[locale]}
                    </p>
                  </div>
                </div>
              )}
            </section>

            {/* Comparator: Python/JS/Rust (modules 1-10) OR Command/Request vs Expected Response (modules 11-12) */}
            {activeModule.comparator.kind === "languages" ? (
              (() => {
                const langComparator = activeModule.comparator;
                return (
              <section
                aria-labelledby="comparator-heading"
                className="space-y-4 rounded-2xl border border-border-subtle bg-bg-surface p-5 sm:p-6"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3
                      id="comparator-heading"
                      className="text-base font-bold text-text-primary sm:text-lg"
                    >
                      {locale === "es"
                        ? "Comparador multi-lenguaje"
                        : "Multi-language comparator"}
                    </h3>
                    <p className="text-xs text-text-secondary">
                      {locale === "es"
                        ? "El mismo concepto escrito en Python, JavaScript y Rust."
                        : "The same concept written in Python, JavaScript, and Rust."}
                    </p>
                  </div>

                  {/* Tabs vs Side-by-side toggle */}
                  <div
                    role="group"
                    aria-label={
                      locale === "es"
                        ? "Modo de comparación"
                        : "Comparison layout"
                    }
                    className="inline-flex shrink-0 rounded-xl border border-border-subtle bg-bg-primary p-1"
                  >
                    <button
                      type="button"
                      aria-pressed={compareMode === "tabs"}
                      onClick={() => setCompareMode("tabs")}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        compareMode === "tabs"
                          ? "bg-accent-solid text-accent-foreground"
                          : "text-text-secondary hover:text-text-primary"
                      }`}
                    >
                      <SquareStack className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{locale === "es" ? "Pestañas" : "Tabs"}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={compareMode === "side_by_side"}
                      onClick={() => setCompareMode("side_by_side")}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        compareMode === "side_by_side"
                          ? "bg-accent-solid text-accent-foreground"
                          : "text-text-secondary hover:text-text-primary"
                      }`}
                    >
                      <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{locale === "es" ? "Paralelo" : "Side-by-side"}</span>
                    </button>
                  </div>
                </div>

                {compareMode === "tabs" ? (
                  <div className="space-y-3">
                    <div
                      role="tablist"
                      aria-label={
                        locale === "es"
                          ? "Lenguajes a comparar"
                          : "Languages to compare"
                      }
                      className="grid grid-cols-3 gap-2"
                    >
                      {COMPARE_LANGUAGES.map((lang) => {
                        const meta = getLanguageMeta(lang, locale);
                        const isSelected = selectedCompareLang === lang;
                        return (
                          <button
                            key={lang}
                            type="button"
                            role="tab"
                            aria-selected={isSelected}
                            onClick={() => setSelectedCompareLang(lang)}
                            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-semibold transition-colors sm:text-sm ${
                              isSelected
                                ? "border-accent bg-accent/12 text-accent-text"
                                : "border-border-subtle bg-bg-primary text-text-secondary hover:border-accent/50 hover:text-text-primary"
                            }`}
                          >
                            <meta.Icon
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{meta.name}</span>
                          </button>
                        );
                      })}
                    </div>

                    {(() => {
                      const meta = getLanguageMeta(selectedCompareLang, locale);
                      const example = langComparator[selectedCompareLang];
                      return (
                        <div className="space-y-3 rounded-xl border border-border-subtle bg-bg-primary p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-bold text-text-primary">
                              {meta.name}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                            >
                              <meta.Icon
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{meta.statusLabel}</span>
                            </span>
                          </div>
                          <pre
                            style={{ fontSize: "var(--code-font-size)" }}
                            className="overflow-x-auto rounded-lg border border-border-subtle bg-bg-surface p-3 font-mono leading-relaxed text-text-primary"
                          >
                            <code>{example.code}</code>
                          </pre>
                          <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">
                            {example.note[locale]}
                          </p>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="grid gap-3 md:grid-cols-3">
                    {COMPARE_LANGUAGES.map((lang) => {
                      const meta = getLanguageMeta(lang, locale);
                      const example = langComparator[lang];
                      return (
                        <div
                          key={lang}
                          className="flex min-w-0 flex-col rounded-xl border border-border-subtle bg-bg-primary p-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="text-sm font-bold text-text-primary">
                              {meta.name}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                            >
                              <meta.Icon
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{meta.statusCode}</span>
                            </span>
                          </div>
                          <pre className="mt-2.5 flex-1 overflow-x-auto rounded-lg border border-border-subtle bg-bg-surface p-2.5 font-mono text-[11px] leading-relaxed text-text-primary">
                            <code>{example.code}</code>
                          </pre>
                          <p className="mt-2.5 text-[11px] leading-relaxed text-text-secondary">
                            {example.note[locale]}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Direct Sandbox Connection (code modules with presets) */}
                {activeModule.sandboxPresets && (
                  <div className="space-y-3 rounded-xl border border-accent/30 bg-accent/5 p-4">
                    <div className="space-y-1">
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text">
                        <ShieldCheck
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          {locale === "es"
                            ? "Tus borradores del sandbox no se sobrescriben"
                            : "Your saved sandbox drafts stay untouched"}
                        </span>
                      </p>
                      {selectedCompareLang === "rust" &&
                        compareMode === "tabs" && (
                          <p className="text-xs text-text-secondary">
                            {locale === "es"
                              ? "Rust usa un sandbox remoto (server_sandbox). Puedes probar este mismo ejemplo ahora mismo en Python o JavaScript dentro de tu navegador."
                              : "Rust uses a remote sandbox (server_sandbox). You can run this same concept right now in Python or JavaScript inside your browser."}
                          </p>
                        )}
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                      <Link
                        href={`/practice?lang=${primarySandboxLang}&preset=${activeModule.id}`}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent-solid px-4 py-2.5 text-sm font-semibold text-accent-foreground shadow-xs transition-opacity hover:opacity-95 sm:w-auto"
                      >
                        <Play
                          className="h-4 w-4 shrink-0 fill-current"
                          aria-hidden="true"
                        />
                        <span>
                          {locale === "es"
                            ? `Probar este ejemplo (${primarySandboxLang === "python" ? "Python" : "JavaScript"})`
                            : `Try this example (${primarySandboxLang === "python" ? "Python" : "JavaScript"})`}
                        </span>
                      </Link>

                      <Link
                        href={`/practice?lang=${secondarySandboxLang}&preset=${activeModule.id}`}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-subtle bg-bg-surface px-4 py-2.5 text-sm font-semibold text-text-primary transition-colors hover:border-accent hover:text-accent-text sm:w-auto"
                      >
                        <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {locale === "es"
                            ? `Probar en ${secondarySandboxLang === "python" ? "Python" : "JavaScript"}`
                            : `Try in ${secondarySandboxLang === "python" ? "Python" : "JavaScript"}`}
                        </span>
                      </Link>
                    </div>
                  </div>
                )}
              </section>
                );
              })()
            ) : (
              (() => {
                const practical = activeModule.comparator;
                const activeScenario =
                  (manualScenario &&
                  manualScenario.forModuleId === activeModule.id
                    ? practical.items.find(
                        (item) => item.id === manualScenario.scenarioId,
                      )
                    : undefined) ?? practical.items[0];
                if (!activeScenario) return null;

                return (
                  <section
                    aria-labelledby="comparator-heading"
                    className="space-y-4 rounded-2xl border border-border-subtle bg-bg-surface p-5 sm:p-6"
                  >
                    <div className="space-y-1">
                      <h3
                        id="comparator-heading"
                        className="inline-flex items-center gap-2 text-base font-bold text-text-primary sm:text-lg"
                      >
                        <Terminal
                          className="h-4 w-4 shrink-0 text-accent-text"
                          aria-hidden="true"
                        />
                        <span>{practical.title[locale]}</span>
                      </h3>
                      <p className="text-xs text-text-secondary sm:text-sm">
                        {practical.subtitle[locale]}
                      </p>
                    </div>

                    {/* Scenario selector tabs */}
                    <div
                      role="tablist"
                      aria-label={
                        locale === "es"
                          ? "Escenarios prácticos"
                          : "Practical scenarios"
                      }
                      className="flex flex-wrap gap-1.5"
                    >
                      {practical.items.map((item) => {
                        const isSelected = item.id === activeScenario.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={isSelected}
                            onClick={() =>
                              setManualScenario({
                                forModuleId: activeModule.id,
                                scenarioId: item.id,
                              })
                            }
                            className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                              isSelected
                                ? "border-accent bg-accent-solid text-accent-foreground"
                                : "border-border-subtle bg-bg-primary text-text-secondary hover:border-accent/50 hover:text-text-primary"
                            }`}
                          >
                            <span>{item.label[locale]}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Side-by-side Command / Request vs Expected Output */}
                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="flex min-w-0 flex-col rounded-xl border border-border-subtle bg-bg-primary p-4">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wide text-text-secondary">
                            {activeScenario.inputTitle[locale]}
                          </span>
                          {activeScenario.statusBadge && (
                            <code className="rounded-full bg-accent/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-accent-text">
                              {activeScenario.statusBadge}
                            </code>
                          )}
                        </div>
                        <pre className="flex-1 overflow-x-auto rounded-lg border border-border-subtle bg-bg-surface p-3 font-mono text-xs leading-relaxed text-text-primary">
                          <code>{activeScenario.inputCode}</code>
                        </pre>
                      </div>

                      <div className="flex min-w-0 flex-col rounded-xl border border-status-success/30 bg-status-success/5 p-4">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wide text-status-success-text">
                            {activeScenario.outputTitle[locale]}
                          </span>
                        </div>
                        <pre className="flex-1 overflow-x-auto rounded-lg border border-border-subtle bg-bg-surface p-3 font-mono text-xs leading-relaxed text-text-primary">
                          <code>{activeScenario.outputCode}</code>
                        </pre>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">
                      {activeScenario.note[locale]}
                    </p>

                    <div className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-bg-primary p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                      <p className="flex items-start gap-2 text-text-secondary">
                        <Info
                          className="mt-0.5 h-4 w-4 shrink-0 text-accent-text"
                          aria-hidden="true"
                        />
                        <span className="leading-relaxed">
                          {locale === "es"
                            ? "Por seguridad, el sandbox del navegador bloquea la red y la terminal del sistema. Practica estos comandos en tu propia terminal o proyecto local."
                            : "For safety, the browser sandbox blocks network and shell access. Practice these commands in your own local terminal or project."}
                        </span>
                      </p>
                      <Link
                        href="/practice"
                        className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-bg-surface px-3 py-1.5 font-semibold text-text-primary transition-colors hover:border-accent hover:text-accent-text"
                      >
                        <span>
                          {locale === "es" ? "Ir a Práctica" : "Open Practice"}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </section>
                );
              })()
            )}

            {/* Footer Prev / Next Module Navigation */}
            <nav
              aria-label={
                locale === "es"
                  ? "Navegación entre módulos"
                  : "Module navigation"
              }
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              {previousModule ? (
                <button
                  type="button"
                  onClick={() => handleSelectModule(previousModule.id)}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border-subtle bg-bg-surface px-4 py-2.5 text-sm font-semibold text-text-primary transition-colors hover:border-accent hover:text-accent-text sm:justify-start"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {previousModule.order}. {previousModule.title[locale]}
                  </span>
                </button>
              ) : (
                <div className="hidden sm:block" />
              )}

              {nextModule ? (
                <button
                  type="button"
                  onClick={() => handleSelectModule(nextModule.id)}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent-solid px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-95 sm:justify-end"
                >
                  <span className="truncate">
                    {locale === "es" ? "Siguiente: " : "Next: "}
                    {nextModule.order}. {nextModule.title[locale]}
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              ) : (
                <Link
                  href="/learn/universal-01-text-encoding"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent-solid px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-95"
                >
                  <span>
                    {locale === "es"
                      ? "Ir a las 5 lecciones prácticas"
                      : "Continue to 5 hands-on lessons"}
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
              )}
            </nav>
          </article>
        </div>
      </div>
    </AppShell>
  );
}
