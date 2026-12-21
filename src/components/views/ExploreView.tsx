"use client";

import {
  ArrowRight,
  BookOpenCheck,
  Cloud,
  Cpu,
  Download,
  Laptop,
  Search,
  Shield,
  Wifi,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell, useAppPreferences } from "@/components/shell";
import type { UniversalLesson } from "@/lib/contracts";
import {
  AVAILABILITY_FILTER_LABELS,
  getLanguageCatalogEntry,
  getWidgetBadgeLabel,
} from "@/lib/content/language-catalog";
import type {
  LanguagePackManifest,
  LanguagePackStatus,
} from "@/lib/execution";

interface ExploreViewProps {
  packs: readonly LanguagePackManifest[];
  lessons: readonly UniversalLesson[];
}

type AvailabilityFilter = "all" | LanguagePackStatus;

const FILTER_OPTIONS: readonly AvailabilityFilter[] = [
  "all",
  "local_instant",
  "local_on_demand",
  "server_sandbox",
  "logic_only",
];

function getStatusClasses(status: LanguagePackStatus): string {
  switch (status) {
    case "local_instant":
      return "bg-status-success/15 text-status-success-text";
    case "local_on_demand":
      return "bg-status-warning/15 text-status-warning-text";
    case "server_sandbox":
      return "bg-accent/12 text-accent-text";
    case "logic_only":
      return "bg-bg-elevated text-text-secondary";
  }
}

function getStatusIcon(status: LanguagePackStatus) {
  switch (status) {
    case "local_instant":
      return Laptop;
    case "local_on_demand":
      return Cpu;
    case "server_sandbox":
      return Cloud;
    case "logic_only":
      return BookOpenCheck;
  }
}

export function ExploreView({ packs, lessons }: ExploreViewProps) {
  const { preferences } = useAppPreferences();
  const locale = preferences.locale;

  const [filter, setFilter] = useState<AvailabilityFilter>("all");
  const [query, setQuery] = useState<string>("");

  const countsByFilter = useMemo(() => {
    const counts: Record<AvailabilityFilter, number> = {
      all: packs.length,
      local_instant: 0,
      local_on_demand: 0,
      server_sandbox: 0,
      logic_only: 0,
    };
    for (const pack of packs) {
      counts[pack.status] += 1;
    }
    return counts;
  }, [packs]);

  const filteredPacks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return packs.filter((pack) => {
      if (filter !== "all" && pack.status !== filter) {
        return false;
      }
      if (!q) {
        return true;
      }
      const catalog = getLanguageCatalogEntry(pack.language_id);
      const haystack = [
        pack.name.es,
        pack.name.en,
        pack.language_id,
        pack.description.es,
        pack.description.en,
        catalog.whatItIsFor.es,
        catalog.whatItIsFor.en,
        ...catalog.idealFor.es,
        ...catalog.idealFor.en,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [packs, filter, query]);

  return (
    <AppShell>
      <div className="space-y-8">
        <header className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            {locale === "es"
              ? "Explorar lenguajes y conceptos"
              : "Explore languages & concepts"}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-text-secondary sm:text-base">
            {locale === "es"
              ? "Catálogo transparente generado desde content/packs/. Sin promesas infladas: te mostramos dónde corre cada lenguaje, para qué sirve en palabras sencillas y qué límites reales aplica."
              : "A transparent catalog sourced from content/packs/. No hype: we show where each language runs, what it is for in plain words, and what real limits apply."}
          </p>
        </header>

        {/* Filters + search */}
        <section
          aria-label={
            locale === "es"
              ? "Filtros del catálogo de lenguajes"
              : "Language catalog filters"
          }
          className="space-y-4 rounded-2xl border border-border-subtle bg-bg-surface p-4 sm:p-5"
        >
          <div className="relative">
            <label htmlFor="explore-search" className="sr-only">
              {locale === "es"
                ? "Buscar lenguaje o caso de uso"
                : "Search language or use case"}
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-secondary"
              aria-hidden="true"
            />
            <input
              id="explore-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                locale === "es"
                  ? "Buscar por lenguaje o uso (ej. web, datos, juegos, SQL)..."
                  : "Search by language or use case (e.g. web, data, games, SQL)..."
              }
              className="h-10 w-full rounded-xl border border-border-subtle bg-bg-primary pr-3 pl-9 text-sm text-text-primary placeholder:text-text-secondary/80"
            />
          </div>

          <div
            role="group"
            aria-label={
              locale === "es"
                ? "Filtrar por disponibilidad real"
                : "Filter by real availability"
            }
            className="flex flex-wrap gap-2"
          >
            {FILTER_OPTIONS.map((option) => {
              const active = filter === option;
              const label =
                option === "all"
                  ? locale === "es"
                    ? "Todos"
                    : "All"
                  : AVAILABILITY_FILTER_LABELS[option][locale];
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(option)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-accent bg-accent-solid text-accent-foreground"
                      : "border-border-subtle bg-bg-primary text-text-primary hover:border-accent"
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                      active
                        ? "bg-white/20 text-accent-foreground"
                        : "bg-bg-elevated text-text-secondary"
                    }`}
                  >
                    {countsByFilter[option]}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Honest language packs grid */}
        <section aria-labelledby="packs-grid-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="packs-grid-heading"
              className="text-lg font-bold tracking-tight text-text-primary"
            >
              {locale === "es"
                ? `Paquetes de lenguaje (${filteredPacks.length})`
                : `Language packs (${filteredPacks.length})`}
            </h2>
          </div>

          {filteredPacks.length === 0 ? (
            <div className="rounded-2xl border border-border-subtle bg-bg-surface p-8 text-center">
              <p className="text-sm font-medium text-text-primary">
                {locale === "es"
                  ? "No hay lenguajes que coincidan con tu búsqueda."
                  : "No languages match your current search."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter("all");
                  setQuery("");
                }}
                className="mt-3 rounded-lg border border-border-subtle bg-bg-elevated px-3 py-1.5 text-xs font-semibold text-text-primary hover:border-accent"
              >
                {locale === "es" ? "Limpiar filtros" : "Clear filters"}
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredPacks.map((pack) => {
                const catalog = getLanguageCatalogEntry(pack.language_id);
                const StatusIcon = getStatusIcon(pack.status);
                const isRemote = pack.status === "server_sandbox";

                return (
                  <article
                    key={pack.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-border-subtle bg-bg-surface p-4 sm:p-5"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-text-primary">
                            {pack.name[locale]}{" "}
                            <span className="font-mono text-xs font-medium text-text-secondary">
                              {pack.file_extension}
                            </span>
                          </h3>
                          <p className="mt-0.5 text-[11px] font-medium text-text-secondary">
                            {locale === "es"
                              ? `Oleada ${pack.honest_metadata.wave} · v${pack.version}`
                              : `Wave ${pack.honest_metadata.wave} · v${pack.version}`}
                          </p>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${getStatusClasses(pack.status)}`}
                        >
                          <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            {AVAILABILITY_FILTER_LABELS[pack.status][locale]}
                          </span>
                        </span>
                      </div>

                      {/* Connectivity & initial download badges */}
                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        <span className="inline-flex items-center gap-1 rounded-md bg-bg-elevated px-2 py-0.5 font-medium text-text-secondary">
                          {pack.honest_metadata.offline_capable ? (
                            <>
                              <WifiOff className="h-3 w-3 shrink-0" aria-hidden="true" />
                              <span>
                                {locale === "es"
                                  ? "Capaz sin conexión"
                                  : "Offline capable"}
                              </span>
                            </>
                          ) : (
                            <>
                              <Wifi className="h-3 w-3 shrink-0" aria-hidden="true" />
                              <span>
                                {locale === "es"
                                  ? "Requiere internet"
                                  : "Requires internet"}
                              </span>
                            </>
                          )}
                        </span>

                        {pack.honest_metadata.requires_initial_download &&
                          pack.honest_metadata.initial_download_mb !== null && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-status-warning/15 px-2 py-0.5 font-semibold text-status-warning-text">
                              <Download className="h-3 w-3 shrink-0" aria-hidden="true" />
                              <span>
                                {locale === "es"
                                  ? `Descarga inicial ~${pack.honest_metadata.initial_download_mb} MB`
                                  : `Initial download ~${pack.honest_metadata.initial_download_mb} MB`}
                              </span>
                            </span>
                          )}
                      </div>

                      {/* Plain-language explanation */}
                      <div className="space-y-1">
                        <h4 className="text-xs font-semibold text-text-primary">
                          {locale === "es"
                            ? "¿Para qué sirve?"
                            : "What is it for?"}
                        </h4>
                        <p className="text-xs leading-relaxed text-text-secondary">
                          {catalog.whatItIsFor[locale]}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {catalog.idealFor[locale].map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md border border-border-subtle bg-bg-primary px-2 py-0.5 text-[11px] font-medium text-text-primary"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      {/* Honest status notice */}
                      <p className="rounded-lg bg-bg-elevated/70 px-3 py-2 text-[11px] leading-relaxed text-text-primary">
                        {pack.honest_metadata.notice[locale]}
                      </p>

                      {/* Applied limits */}
                      <div className="rounded-xl border border-border-subtle bg-bg-primary p-3">
                        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-text-primary">
                          <Shield
                            className="h-3.5 w-3.5 shrink-0 text-accent-text"
                            aria-hidden="true"
                          />
                          <span>
                            {locale === "es"
                              ? "Límites aplicados"
                              : "Applied limits"}
                          </span>
                        </div>
                        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                          <div>
                            <dt className="text-text-secondary">
                              {locale === "es" ? "Tiempo máx." : "Max time"}
                            </dt>
                            <dd className="font-mono font-semibold text-text-primary">
                              {pack.limits.timeout_ms / 1000}s
                              {isRemote
                                ? ` (comp. ${pack.limits.compile_timeout_ms / 1000}s)`
                                : ""}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-text-secondary">
                              {locale === "es" ? "Memoria máx." : "Max memory"}
                            </dt>
                            <dd className="font-mono font-semibold text-text-primary">
                              {pack.limits.memory_mb} MB
                            </dd>
                          </div>
                          <div>
                            <dt className="text-text-secondary">
                              {locale === "es"
                                ? "Código / salida"
                                : "Source / output"}
                            </dt>
                            <dd className="font-mono font-semibold text-text-primary">
                              {pack.limits.source_max_kb} KB /{" "}
                              {pack.limits.stdout_max_kb} KB
                            </dd>
                          </div>
                          <div>
                            <dt className="text-text-secondary">
                              {locale === "es" ? "Cuota / red" : "Quota / net"}
                            </dt>
                            <dd className="font-mono font-semibold text-text-primary">
                              {pack.limits.rate_limit_per_min}/m ·{" "}
                              {pack.limits.daily_runs_free_tier}/d ·{" "}
                              {locale === "es" ? "sin red" : "offline net"}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </div>

                    <Link
                      href={`/practice?lang=${pack.language_id}`}
                      className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-bg-elevated px-4 py-2 text-xs font-semibold text-text-primary transition-colors hover:border-accent hover:text-accent-text"
                    >
                      <span>
                        {pack.honest_metadata.ready_for_execution
                          ? locale === "es"
                            ? "Abrir en sandbox libre"
                            : "Open in free sandbox"
                          : locale === "es"
                            ? "Ver plantilla en Práctica"
                            : "View template in Practice"}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Universal Concepts Catalog */}
        <section aria-labelledby="concepts-heading" className="space-y-4">
          <div>
            <h2
              id="concepts-heading"
              className="text-lg font-bold tracking-tight text-text-primary sm:text-xl"
            >
              {locale === "es"
                ? "Conceptos universales transferibles"
                : "Transferable universal concepts"}
            </h2>
            <p className="mt-1 text-xs text-text-secondary sm:text-sm">
              {locale === "es"
                ? "Los mismos fundamentos se aplican en casi todos los lenguajes del catálogo superior."
                : "The exact same fundamentals carry over to nearly every language listed above."}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {lessons.map((lesson) => (
              <article
                key={lesson.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-bg-surface p-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] font-semibold text-accent-text">
                      #{lesson.order}
                    </span>
                    <span className="rounded-full bg-accent/12 px-2 py-0.5 text-[11px] font-semibold text-accent-text">
                      {getWidgetBadgeLabel(lesson.interactiveWidget, locale)}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-text-primary">
                    {lesson.title[locale]}
                  </h3>
                  <p className="text-xs leading-relaxed text-text-secondary">
                    {lesson.summary[locale]}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {lesson.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-text-secondary"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <Link
                  href={`/learn/${lesson.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text hover:underline"
                >
                  <span>
                    {locale === "es" ? "Abrir lección" : "Open lesson"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
