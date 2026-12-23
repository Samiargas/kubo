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
  Link2,
  Loader2,
  MousePointerClick,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  SquareStack,
  Terminal,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  AppShell,
  useAppPreferences,
  useAuthSync,
} from "@/components/shell";
import {
  FUNDAMENTALS_BLOCKS,
  type FundamentalsAnatomyToken,
  type FundamentalsBlockId,
  type FundamentalsLanguage,
  type FundamentalsLevel,
  type FundamentalsModule,
  SURVIVAL_TECH_GLOSSARY,
} from "@/content/fundamentals-guide";
import type { Locale } from "@/lib/contracts";
import { stopAllSpeech, useSpeechSynthesis } from "@/lib/ai/use-speech";
import {
  getProgressRepository,
  listCompletedFundamentalsIds,
  setFundamentalsModuleCompleted,
  toggleFundamentalsModuleCompleted,
} from "@/lib/storage";
import { FundamentalsInteractiveLab } from "./FundamentalsInteractiveLab";
import { FundamentalsTutorDrawer } from "./FundamentalsTutorDrawer";

interface FundamentalsViewProps {
  modules: readonly FundamentalsModule[];
}

const COMPARE_LANGUAGES: readonly FundamentalsLanguage[] = [
  "python",
  "javascript",
  "rust",
];

function buildFundamentalsSpeechText(
  mod: FundamentalsModule,
  locale: Locale,
): string {
  const sections: string[] = [
    `${mod.title[locale]}. ${mod.subtitle[locale]}`,
    ...mod.plainExplanation[locale],
    `${locale === "es" ? "Ideas clave." : "Key takeaways."} ${mod.keyTakeaways[locale].join(" ")}`,
  ];

  if (mod.anatomyTokens.length > 0) {
    const tokenLines = mod.anatomyTokens.map((token) =>
      locale === "es"
        ? `${token.name.es}: ${token.purpose.es} Error común: ${token.commonMistake.es}`
        : `${token.name.en}: ${token.purpose.en} Common mistake: ${token.commonMistake.en}`,
    );
    sections.push(
      `${locale === "es" ? "Piezas clave." : "Key pieces."} ${tokenLines.join(" ")}`,
    );
  }

  if (mod.quickCheck) {
    sections.push(
      `${locale === "es" ? "Comprobación rápida." : "Quick check."} ${mod.quickCheck.question[locale]}`,
    );
  }

  return sections.join("\n\n");
}

function getLevelMeta(level: FundamentalsLevel, locale: Locale) {
  switch (level) {
    case "basic":
      return {
        label: locale === "es" ? "Básico" : "Basic",
        className:
          "border border-badge-success-border bg-badge-success-bg text-badge-success-text",
      };
    case "zero":
      return {
        label: locale === "es" ? "Desde cero" : "From zero",
        className:
          "border border-badge-success-border bg-badge-success-bg text-badge-success-text",
      };
    case "core":
      return {
        label: locale === "es" ? "Base esencial" : "Core basics",
        className:
          "border border-badge-accent-border bg-badge-accent-bg text-badge-accent-text",
      };
    case "pro_foundations":
      return {
        label: locale === "es" ? "Nivel profesional" : "Pro foundations",
        className:
          "border border-badge-warning-border bg-badge-warning-bg text-badge-warning-text",
      };
    case "practical":
      return {
        label: locale === "es" ? "Práctico" : "Practical",
        className:
          "border border-badge-accent-border bg-badge-accent-bg text-badge-accent-text",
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
        badgeClass:
          "border border-badge-warning-border bg-badge-warning-bg text-badge-warning-text",
        Icon: Cpu,
      };
    case "javascript":
      return {
        name: "JavaScript",
        statusCode: "local_instant",
        statusLabel:
          locale === "es" ? "Listo en navegador" : "Instant in browser",
        badgeClass:
          "border border-badge-success-border bg-badge-success-bg text-badge-success-text",
        Icon: Laptop,
      };
    case "rust":
      return {
        name: "Rust",
        statusCode: "server_sandbox",
        statusLabel:
          locale === "es" ? "Sandbox remoto" : "Remote sandbox",
        badgeClass:
          "border border-badge-accent-border bg-badge-accent-bg text-badge-accent-text",
        Icon: Cloud,
      };
  }
}

function matchesSearchQuery(
  mod: FundamentalsModule,
  normalizedQuery: string,
): boolean {
  if (!normalizedQuery) return true;
  const blockMeta = FUNDAMENTALS_BLOCKS.find((b) => b.id === mod.block);
  const parts: string[] = [
    mod.title.es,
    mod.title.en,
    mod.subtitle.es,
    mod.subtitle.en,
    mod.summary.es,
    mod.summary.en,
    ...mod.keyTakeaways.es,
    ...mod.keyTakeaways.en,
    ...mod.anatomyTokens.flatMap((t) => [t.symbol, t.name.es, t.name.en]),
    blockMeta ? `${blockMeta.shortLabel.es} ${blockMeta.title.es} ${blockMeta.title.en}` : "",
  ];

  if (mod.interactiveLab === "tech_english_glossary") {
    for (const term of SURVIVAL_TECH_GLOSSARY) {
      parts.push(term.term, term.meaning.es, term.meaning.en);
    }
  }

  return parts.join(" ").toLowerCase().includes(normalizedQuery);
}

export function FundamentalsView({ modules }: FundamentalsViewProps) {
  const { preferences } = useAppPreferences();
  const { syncVersion } = useAuthSync();
  const locale = preferences.locale;
  const tts = useSpeechSynthesis({ locale });
  const searchParams = useSearchParams();
  const requestedModuleId = searchParams.get("module");

  const validModuleIds = useMemo(
    () => new Set(modules.map((m) => m.id)),
    [modules],
  );
  const modulesById = useMemo(
    () => new Map(modules.map((m) => [m.id, m])),
    [modules],
  );

  // Filters: 3D Block filter + Topic Search
  const [selectedBlock, setSelectedBlock] = useState<
    "all" | FundamentalsBlockId
  >("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return modules.filter((mod) => {
      if (selectedBlock !== "all" && mod.block !== selectedBlock) return false;
      return matchesSearchQuery(mod, q);
    });
  }, [modules, selectedBlock, searchQuery]);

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

  const requestedOrManualId =
    manualModule &&
    manualModule.forQuery === requestedModuleId &&
    validModuleIds.has(manualModule.moduleId)
      ? manualModule.moduleId
      : initialModuleId;

  const activeModuleId = useMemo(() => {
    if (filteredModules.some((m) => m.id === requestedOrManualId)) {
      return requestedOrManualId;
    }
    return filteredModules[0]?.id ?? requestedOrManualId;
  }, [filteredModules, requestedOrManualId]);

  const activeIndexInAll = useMemo(() => {
    const found = modules.findIndex((m) => m.id === activeModuleId);
    return found >= 0 ? found : 0;
  }, [modules, activeModuleId]);

  const activeModule = modules[activeIndexInAll] ?? modules[0];
  const previousModule =
    activeIndexInAll > 0 ? modules[activeIndexInAll - 1] ?? null : null;
  const nextModule =
    activeIndexInAll < modules.length - 1
      ? modules[activeIndexInAll + 1] ?? null
      : null;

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

  // Quick check selection state keyed by moduleId
  const [quickCheckChoice, setQuickCheckChoice] = useState<{
    forModuleId: string;
    optionIndex: number;
  } | null>(null);

  // IndexedDB completion state (re-hydrates on Supabase cloud sync)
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
  }, [validModuleIds, syncVersion]);

  useEffect(() => {
    return () => {
      stopAllSpeech();
    };
  }, [activeModuleId]);

  const blockProgressStats = useMemo(() => {
    return FUNDAMENTALS_BLOCKS.map((block) => {
      const blockModules = modules.filter((m) => m.block === block.id);
      const done = blockModules.filter((m) => completedIds.has(m.id)).length;
      const total = blockModules.length;
      const percent = total > 0 ? Math.round((done / total) * 100) : 0;
      return { block, total, done, percent };
    }).filter((entry) => entry.total > 0);
  }, [modules, completedIds]);

  const completedCount = completedIds.size;
  const completionPercent =
    modules.length > 0
      ? Math.round((completedCount / modules.length) * 100)
      : 0;

  const isActiveCompleted = activeModule
    ? completedIds.has(activeModule.id)
    : false;

  const handleSelectModule = (moduleId: string, clearFilters = false) => {
    tts.stopSpeaking();
    if (clearFilters) {
      setSelectedBlock("all");
      setSearchQuery("");
    }
    setManualModule({ forQuery: requestedModuleId, moduleId });
  };

  const handleSelectBlockFilter = (blockId: "all" | FundamentalsBlockId) => {
    setSelectedBlock(blockId);
    if (blockId !== "all") {
      const firstInBlock = modules.find((m) => m.block === blockId);
      if (firstInBlock) {
        setManualModule({
          forQuery: requestedModuleId,
          moduleId: firstInBlock.id,
        });
      }
    }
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

  const handleMarkCompletedExplicit = async (moduleId: string) => {
    if (savingId === moduleId) return;
    setSavingId(moduleId);
    try {
      const repo = getProgressRepository();
      await setFundamentalsModuleCompleted(repo, moduleId, true);
      setCompletedIds((prev) => {
        const next = new Set(prev);
        next.add(moduleId);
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

  const activeBlockMeta = FUNDAMENTALS_BLOCKS.find(
    (b) => b.id === activeModule.block,
  );
  const levelMeta = getLevelMeta(activeModule.level, locale);
  const primarySandboxLang: "python" | "javascript" =
    selectedCompareLang === "javascript" ? "javascript" : "python";
  const secondarySandboxLang: "python" | "javascript" =
    primarySandboxLang === "python" ? "javascript" : "python";

  const activeQuickCheckIndex =
    quickCheckChoice && quickCheckChoice.forModuleId === activeModule.id
      ? quickCheckChoice.optionIndex
      : null;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header & Overall Dynamic Progress */}
        <section
          aria-labelledby="fundamentals-heading"
          className="studio-card-3d rounded-2xl p-5 sm:p-6"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 max-w-2xl space-y-2.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-badge-accent-border bg-badge-accent-bg px-3 py-1 text-xs font-semibold text-badge-accent-text">
                <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {locale === "es"
                    ? `Bloque 0 al Bloque ${blockProgressStats[blockProgressStats.length - 1]?.block.id ?? 0} · ${modules.length} módulos`
                    : `Block 0 to Block ${blockProgressStats[blockProgressStats.length - 1]?.block.id ?? 0} · ${modules.length} modules`}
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
                  ? "Estudio guiado desde cero hasta publicar tu app: rutas, Internet, lógica, JSON, try/catch, async/await, paquetes npm, Git, SQL, RLS, Vercel y DevTools."
                  : "Guided path from zero to shipping: paths, Internet, logic, JSON, try/catch, async/await, npm packages, Git, SQL, RLS, Vercel, and DevTools."}
              </p>
            </div>

            <div className="w-full shrink-0 rounded-xl border border-border-subtle bg-bg-primary p-4 lg:w-72">
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-text-secondary">
                <span>
                  {locale === "es" ? "Tu progreso total" : "Your total progress"}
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
                  ? "Guardado en IndexedDB y sincronizado con Supabase al iniciar sesión."
                  : "Saved in IndexedDB and synced with Supabase when signed in."}
              </p>
            </div>
          </div>
        </section>

        {/* Search + 3D Block Filter Pills + Independent Block Progress Bars */}
        <section
          aria-label={
            locale === "es"
              ? "Filtros por bloque y buscador de temas"
              : "Block filters and topic search"
          }
          className="studio-card-3d space-y-4 rounded-2xl p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <label htmlFor="fundamentals-search" className="sr-only">
                {locale === "es"
                  ? "Buscar tema en Fundamentos"
                  : "Search Fundamentals topics"}
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-secondary"
                aria-hidden="true"
              />
              <input
                id="fundamentals-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  locale === "es"
                    ? "Buscar tema (ej. JSON, async/await, SQL, RLS, Vercel, DevTools, glosario)..."
                    : "Search topic (e.g. JSON, async/await, SQL, RLS, Vercel, DevTools, glossary)..."
                }
                className="h-11 w-full rounded-xl border border-border-subtle bg-bg-primary pr-10 pl-9 text-sm text-text-primary placeholder:text-text-secondary/80"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label={locale === "es" ? "Limpiar búsqueda" : "Clear search"}
                  onClick={() => setSearchQuery("")}
                  className="absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <span className="shrink-0 text-xs font-semibold text-text-secondary">
              {locale === "es"
                ? `${filteredModules.length} de ${modules.length} módulos`
                : `${filteredModules.length} of ${modules.length} modules`}
            </span>
          </div>

          {/* 3D Tactile Block Filter Pills */}
          <div
            role="group"
            aria-label={
              locale === "es" ? "Filtrar por bloque" : "Filter by block"
            }
            className="no-scrollbar flex gap-2 overflow-x-auto pb-1"
          >
            <button
              type="button"
              aria-pressed={selectedBlock === "all"}
              onClick={() => handleSelectBlockFilter("all")}
              className="studio-pill-3d inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold"
            >
              <span>{locale === "es" ? "Todos" : "All"}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                  selectedBlock === "all"
                    ? "bg-accent-badge-bg text-accent-foreground"
                    : "bg-bg-elevated text-text-secondary"
                }`}
              >
                {completedCount}/{modules.length}
              </span>
            </button>

            {blockProgressStats.map(({ block, done, total }) => {
              const isSelected = selectedBlock === block.id;
              return (
                <button
                  key={block.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectBlockFilter(block.id)}
                  className="studio-pill-3d inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold"
                >
                  <span>{block.shortLabel[locale]}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                      isSelected
                        ? "bg-accent-badge-bg text-accent-foreground"
                        : done === total && total > 0
                          ? "bg-badge-success-bg text-badge-success-text"
                          : "bg-bg-elevated text-text-secondary"
                    }`}
                  >
                    {done}/{total}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Independent progress bars per block */}
          <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
            {blockProgressStats.map(({ block, done, total, percent }) => {
              const isSelected = selectedBlock === block.id;
              return (
                <button
                  key={block.id}
                  type="button"
                  onClick={() => handleSelectBlockFilter(block.id)}
                  className={`rounded-xl border p-2.5 text-left transition-colors ${
                    isSelected
                      ? "border-accent bg-surface-accent-tint"
                      : "border-border-subtle bg-bg-primary hover:border-accent/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                    <span className="truncate text-accent-text">
                      {block.shortLabel[locale]}
                    </span>
                    <span className="font-mono text-text-primary">
                      {loaded ? `${done}/${total}` : `—/${total}`}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] font-semibold text-text-primary">
                    {block.title[locale]}
                  </p>
                  <div
                    role="progressbar"
                    aria-valuenow={percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${block.shortLabel[locale]}: ${percent}%`}
                    className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-bg-elevated"
                  >
                    <div
                      style={{ width: `${percent}%` }}
                      className="h-full rounded-full bg-status-success transition-all duration-300"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Empty search state */}
        {filteredModules.length === 0 ? (
          <div className="studio-card-3d rounded-2xl p-8 text-center">
            <p className="text-sm font-bold text-text-primary">
              {locale === "es"
                ? "No encontramos módulos que coincidan con tu búsqueda."
                : "No modules match your search filter."}
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              {locale === "es"
                ? "Prueba con otra palabra clave o limpia los filtros de bloque."
                : "Try another keyword or clear your block filters."}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedBlock("all");
                setSearchQuery("");
              }}
              className="studio-btn-3d mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
            >
              {locale === "es" ? "Ver todos los módulos" : "Show all modules"}
            </button>
          </div>
        ) : (
          <>
            {/* Mobile module selector (compact, zero overflow at 360px) */}
            <section
              aria-label={
                locale === "es" ? "Selector de módulo" : "Module selector"
              }
              className="space-y-2 lg:hidden"
            >
              <label
                htmlFor="fundamentals-mobile-select"
                className="block text-xs font-semibold text-text-secondary"
              >
                {locale === "es"
                  ? `Módulo ${activeModule.order} de ${modules.length} · Bloque ${activeModule.block}`
                  : `Module ${activeModule.order} of ${modules.length} · Block ${activeModule.block}`}
              </label>
              <select
                id="fundamentals-mobile-select"
                value={activeModule.id}
                onChange={(e) => handleSelectModule(e.target.value)}
                className="h-11 w-full rounded-xl border border-border-subtle bg-bg-surface px-3 text-sm font-semibold text-text-primary"
              >
                {filteredModules.map((mod) => {
                  const done = completedIds.has(mod.id);
                  return (
                    <option key={mod.id} value={mod.id}>
                      {done ? "✓ " : ""}
                      [B{mod.block}] {mod.order}. {mod.title[locale]}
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
                {filteredModules.map((mod) => {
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
                            ? "border-badge-success-border bg-badge-success-bg text-badge-success-text"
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
              <aside className="hidden lg:col-span-4 lg:block">
                <nav
                  aria-label={
                    locale === "es"
                      ? "Módulos de fundamentos"
                      : "Fundamentals modules"
                  }
                  className="studio-card-3d sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-2xl p-3"
                >
                  <ol className="space-y-1">
                    {filteredModules.map((mod, idx) => {
                      const prevMod = idx > 0 ? filteredModules[idx - 1] : null;
                      const showBlockDivider =
                        !prevMod || prevMod.block !== mod.block;
                      const bMeta = FUNDAMENTALS_BLOCKS.find(
                        (b) => b.id === mod.block,
                      );
                      const isActive = mod.id === activeModule.id;
                      const isDone = completedIds.has(mod.id);
                      const modLevel = getLevelMeta(mod.level, locale);

                      return (
                        <li key={mod.id}>
                          {showBlockDivider && bMeta && (
                            <p className="mt-2 mb-1 px-2 text-[10px] font-bold uppercase tracking-wider text-accent-text first:mt-0">
                              {bMeta.shortLabel[locale]} · {bMeta.title[locale]}
                            </p>
                          )}
                          <button
                            type="button"
                            aria-current={isActive ? "step" : undefined}
                            onClick={() => handleSelectModule(mod.id)}
                            className={`flex w-full items-start gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors ${
                              isActive
                                ? "border-accent/50 bg-surface-accent-tint text-text-primary"
                                : "border-transparent text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
                            }`}
                          >
                            <span
                              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                isDone
                                  ? "border border-badge-success-border bg-badge-success-bg text-badge-success-text"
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
                <section className="studio-card-3d rounded-2xl p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    {activeBlockMeta && (
                      <span className="rounded-full border border-badge-accent-border bg-badge-accent-bg px-2.5 py-0.5 text-[11px] font-bold text-badge-accent-text">
                        {activeBlockMeta.shortLabel[locale]}
                      </span>
                    )}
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

                    <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                      {tts.supported && (
                        <button
                          type="button"
                          onClick={() => {
                            const speechText = buildFundamentalsSpeechText(
                              activeModule,
                              locale,
                            );
                            tts.toggleSpeak(activeModule.id, speechText);
                          }}
                          aria-pressed={
                            tts.speakingId === activeModule.id ||
                            tts.loadingId === activeModule.id
                          }
                          className={`inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors sm:w-auto sm:text-sm ${
                            tts.speakingId === activeModule.id ||
                            tts.loadingId === activeModule.id
                              ? "border-accent bg-surface-accent-tint text-accent-text"
                              : "border-border-subtle bg-bg-elevated text-text-primary hover:border-accent"
                          }`}
                        >
                          {tts.loadingId === activeModule.id ? (
                            <>
                              <Loader2
                                className="h-4 w-4 shrink-0 animate-spin"
                                aria-hidden="true"
                              />
                              <span>
                                {locale === "es"
                                  ? "Cargando voz..."
                                  : "Loading voice..."}
                              </span>
                            </>
                          ) : tts.speakingId === activeModule.id ? (
                            <>
                              <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>{locale === "es" ? "Detener" : "Stop"}</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>
                                {locale === "es" ? "Escuchar módulo" : "Listen module"}
                              </span>
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={savingId === activeModule.id}
                        aria-pressed={isActiveCompleted}
                        onClick={() => void handleToggleCompleted(activeModule.id)}
                        className={`inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold sm:w-auto sm:text-sm ${
                          isActiveCompleted
                            ? "border border-badge-success-border bg-badge-success-bg text-badge-success-text hover:brightness-95"
                          : "studio-btn-3d"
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
                  </div>

                  {/* Plain explanation */}
                  <div className="mt-5 space-y-3 text-sm leading-relaxed text-text-primary sm:text-base">
                    {activeModule.plainExplanation[locale].map(
                      (paragraph, idx) => (
                        <p key={idx}>{paragraph}</p>
                      ),
                    )}
                  </div>

                  {/* Key takeaways */}
                  <div className="mt-5 rounded-xl border border-border-subtle bg-bg-primary p-4">
                    <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-accent-text">
                      <Sparkles
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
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

                  {/* Related module cross-links (avoid duplication & guide progression) */}
                  {activeModule.relatedModules &&
                    activeModule.relatedModules.length > 0 && (
                      <div className="mt-4 space-y-2 rounded-xl border border-accent/30 bg-surface-accent-tint p-3.5">
                        <p className="inline-flex items-center gap-1.5 text-xs font-bold text-accent-text">
                          <Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            {locale === "es"
                              ? "Módulos conectados"
                              : "Connected modules"}
                          </span>
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {activeModule.relatedModules.map((rel) => {
                            const target = modulesById.get(rel.moduleId);
                            if (!target) return null;
                            return (
                              <button
                                key={rel.moduleId}
                                type="button"
                                onClick={() => handleSelectModule(target.id, true)}
                                className="studio-pill-3d flex max-w-full flex-col items-start rounded-xl px-3 py-2 text-left"
                              >
                                <span className="text-xs font-bold text-accent-text">
                                  Bloque {target.block} · {target.order}.{" "}
                                  {target.title[locale]}
                                </span>
                                <span className="mt-0.5 text-[11px] font-normal text-text-secondary">
                                  {rel.reason[locale]}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                </section>

                {/* Dedicated Interactive Lab (Bloques 0, 7, 8 y 9) */}
                {activeModule.interactiveLab && (
                  <FundamentalsInteractiveLab
                    kind={activeModule.interactiveLab}
                    locale={locale}
                  />
                )}

                {/* Interactive Symbol / Anatomy Inspector */}
                <section
                  aria-labelledby="inspector-heading"
                  className="studio-card-3d space-y-4 rounded-2xl p-5 sm:p-6"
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
                          ? "Inspector interactivo de piezas clave"
                          : "Interactive anatomy inspector"}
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
                          ? "Toca una pieza resaltada"
                          : "Tap a highlighted token"}
                      </span>
                    </div>
                    <pre
                      style={{ fontSize: "var(--code-font-size)" }}
                      className="font-mono leading-7 text-text-primary"
                    >
                      {activeModule.interactiveSnippet.lines.map(
                        (parts, lineIdx) => (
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
                                      : "border border-badge-accent-border bg-surface-accent-tint font-semibold text-accent-text hover:bg-badge-accent-bg hover:text-badge-accent-text"
                                  }`}
                                >
                                  {part.text}
                                </button>
                              );
                            })}
                          </div>
                        ),
                      )}
                    </pre>
                  </div>

                  {/* Easy-to-tap chips strip for every token in the module */}
                  <div
                    role="group"
                    aria-label={
                      locale === "es"
                        ? "Lista de piezas del módulo"
                        : "Module token list"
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
                          className="studio-pill-3d inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-xs font-semibold"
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
                      className="space-y-3 rounded-xl border border-accent/35 bg-surface-accent-tint p-4"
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
                          {locale === "es"
                            ? "Para qué sirve: "
                            : "What it does: "}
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

                {/* Comparator: Python/JS/Rust OR Command/Request vs Expected Response */}
                {activeModule.comparator.kind === "languages" ? (
                  (() => {
                    const langComparator = activeModule.comparator;
                    return (
                      <section
                        aria-labelledby="comparator-heading"
                        className="studio-card-3d space-y-4 rounded-2xl p-5 sm:p-6"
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
                              <SquareStack
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>
                                {locale === "es" ? "Pestañas" : "Tabs"}
                              </span>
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
                              <Columns2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>
                                {locale === "es" ? "Paralelo" : "Side-by-side"}
                              </span>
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
                                    className="studio-pill-3d inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold sm:text-sm"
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
                              const meta = getLanguageMeta(
                                selectedCompareLang,
                                locale,
                              );
                              const example =
                                langComparator[selectedCompareLang];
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
                                    style={{
                                      fontSize: "var(--code-font-size)",
                                    }}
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

                        {activeModule.sandboxPresets && (
                          <div className="space-y-3 rounded-xl border border-accent/30 bg-surface-accent-tint p-4">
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
                                className="studio-btn-3d inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold sm:w-auto"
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
                                className="studio-pill-3d inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold sm:w-auto"
                              >
                                <Play
                                  className="h-3.5 w-3.5 shrink-0"
                                  aria-hidden="true"
                                />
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
                        className="studio-card-3d space-y-4 rounded-2xl p-5 sm:p-6"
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
                                className="studio-pill-3d inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                              >
                                <span>{item.label[locale]}</span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="grid gap-3 md:grid-cols-2">
                          <div className="flex min-w-0 flex-col rounded-xl border border-border-subtle bg-bg-primary p-4">
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold uppercase tracking-wide text-text-secondary">
                                {activeScenario.inputTitle[locale]}
                              </span>
                              {activeScenario.statusBadge && (
                                <code className="rounded-full border border-badge-accent-border bg-badge-accent-bg px-2.5 py-0.5 font-mono text-[11px] font-semibold text-badge-accent-text">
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
                            className="studio-pill-3d inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold"
                          >
                            <span>
                              {locale === "es" ? "Ir a Práctica" : "Open Practice"}
                            </span>
                            <ArrowRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                      </section>
                    );
                  })()
                )}

                {/* Quick Check (Comprobación rápida) to mark module completed */}
                {activeModule.quickCheck && (
                  <section
                    aria-labelledby="quick-check-heading"
                    className="studio-card-3d space-y-4 rounded-2xl p-5 sm:p-6"
                  >
                    <div className="space-y-1">
                      <h3
                        id="quick-check-heading"
                        className="inline-flex items-center gap-2 text-base font-bold text-text-primary sm:text-lg"
                      >
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-accent-text"
                          aria-hidden="true"
                        />
                        <span>
                          {locale === "es"
                            ? "Comprobación rápida"
                            : "Quick check"}
                        </span>
                      </h3>
                      <p className="text-sm font-medium text-text-primary">
                        {activeModule.quickCheck.question[locale]}
                      </p>
                    </div>

                    <div className="space-y-2">
                      {activeModule.quickCheck.options.map((opt, idx) => {
                        const isPicked = activeQuickCheckIndex === idx;
                        const isCorrect =
                          idx === activeModule.quickCheck?.correctIndex;
                        return (
                          <button
                            key={idx}
                            type="button"
                            aria-pressed={isPicked}
                            onClick={() =>
                              setQuickCheckChoice({
                                forModuleId: activeModule.id,
                                optionIndex: idx,
                              })
                            }
                            className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors sm:text-sm ${
                              isPicked && isCorrect
                                ? "border-status-success bg-status-success/15 text-status-success-text"
                                : isPicked && !isCorrect
                                  ? "border-status-error bg-status-error/10 text-status-error-text"
                                  : "border-border-subtle bg-bg-primary text-text-primary hover:border-accent"
                            }`}
                          >
                            <span>{opt[locale]}</span>
                            {isPicked && (
                              <span className="shrink-0 font-mono text-xs">
                                {isCorrect ? "✅" : "↺"}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {activeQuickCheckIndex !== null && (
                      <div
                        aria-live="polite"
                        className={`space-y-3 rounded-xl border p-4 text-xs sm:text-sm ${
                          activeQuickCheckIndex ===
                          activeModule.quickCheck.correctIndex
                            ? "border-status-success/40 bg-status-success/10 text-text-primary"
                            : "border-status-warning/40 bg-status-warning/10 text-text-primary"
                        }`}
                      >
                        <p className="leading-relaxed">
                          {activeQuickCheckIndex ===
                          activeModule.quickCheck.correctIndex
                            ? activeModule.quickCheck.explanation[locale]
                            : locale === "es"
                              ? "Casi: vuelve a leer la idea clave y prueba otra opción."
                              : "Close: revisit the key takeaway and try another option."}
                        </p>

                        {activeQuickCheckIndex ===
                          activeModule.quickCheck.correctIndex &&
                          !isActiveCompleted && (
                            <button
                              type="button"
                              disabled={savingId === activeModule.id}
                              onClick={() =>
                                void handleMarkCompletedExplicit(activeModule.id)
                              }
                              className="studio-btn-3d inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold sm:text-sm"
                            >
                              <CheckCircle2
                                className="h-4 w-4 shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                {locale === "es"
                                  ? "¡Correcto! Marcar módulo como completado"
                                  : "Correct! Mark module as completed"}
                              </span>
                            </button>
                          )}
                      </div>
                    )}
                  </section>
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
                      onClick={() => handleSelectModule(previousModule.id, true)}
                      className="studio-pill-3d inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold sm:justify-start"
                    >
                      <ArrowLeft
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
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
                      onClick={() => handleSelectModule(nextModule.id, true)}
                      className="studio-btn-3d inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold sm:justify-end"
                    >
                      <span className="truncate">
                        {locale === "es" ? "Siguiente: " : "Next: "}
                        {nextModule.order}. {nextModule.title[locale]}
                      </span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  ) : (
                    <Link
                      href="/learn/universal-01-text-encoding"
                      className="studio-btn-3d inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
                    >
                      <span>
                        {locale === "es"
                          ? "Ir a las lecciones prácticas"
                          : "Continue to hands-on lessons"}
                      </span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    </Link>
                  )}
                </nav>
              </article>
            </div>
          </>
        )}
      </div>
      {activeModule && (
        <FundamentalsTutorDrawer module={activeModule} locale={locale} />
      )}
    </AppShell>
  );
}
