"use client";

import {
  ArrowRight,
  Binary,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Layers,
  ListOrdered,
  Play,
  Sparkles,
  SquarePen,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppShell, KuboLogoFull, useAppPreferences } from "@/components/shell";
import { getAllFundamentalsModules } from "@/content/fundamentals-guide";
import type {
  InteractiveWidget,
  LessonDraft,
  LessonProgress,
  Locale,
  UniversalLesson,
} from "@/lib/contracts";
import { getWidgetBadgeLabel } from "@/lib/content/language-catalog";
import {
  calculateFundamentalsStats,
  getLessonDisplayStatus,
  getProgressRepository,
  resolveContinueLesson,
} from "@/lib/storage";

interface LearningPathViewProps {
  lessons: readonly UniversalLesson[];
}

function getWidgetIcon(widget: InteractiveWidget) {
  switch (widget) {
    case "utf8_inspector":
      return Binary;
    case "stepper_visualizer":
      return Layers;
    case "fill_the_blank":
      return SquarePen;
    case "code_ordering":
      return ListOrdered;
  }
}

function getDifficultyLabel(
  difficulty: UniversalLesson["difficulty"],
  locale: Locale,
): string {
  if (difficulty === "beginner") return locale === "es" ? "Inicial" : "Beginner";
  if (difficulty === "intermediate") {
    return locale === "es" ? "Intermedio" : "Intermediate";
  }
  return locale === "es" ? "Avanzado" : "Advanced";
}

function getContinueReasonCopy(
  reason:
    | "resume_in_progress"
    | "resume_draft"
    | "next_lesson"
    | "start_first"
    | "review_completed",
  locale: Locale,
): string {
  switch (reason) {
    case "resume_in_progress":
      return locale === "es"
        ? "Tu último intento quedó en progreso en este dispositivo."
        : "Your latest attempt is in progress on this device.";
    case "resume_draft":
      return locale === "es"
        ? "Tienes un borrador local guardado en esta lección."
        : "You have a local draft saved for this lesson.";
    case "next_lesson":
      return locale === "es"
        ? "Siguiente paso recomendado tras completar tu última lección."
        : "Recommended next step after completing your last lesson.";
    case "review_completed":
      return locale === "es"
        ? "Completaste las 5 lecciones semilla. Puedes repasar o experimentar en Práctica."
        : "You completed all 5 seed lessons. Review anytime or experiment in Practice.";
    case "start_first":
      return locale === "es"
        ? "Empieza desde cero: comprende cómo las computadoras guardan y manipulan información."
        : "Start from scratch: learn how computers store and manipulate information.";
  }
}

export function LearningPathView({ lessons }: LearningPathViewProps) {
  const { preferences } = useAppPreferences();
  const locale = preferences.locale;

  const [progressList, setProgressList] = useState<LessonProgress[]>([]);
  const [drafts, setDrafts] = useState<LessonDraft[]>([]);
  const [loaded, setLoaded] = useState<boolean>(false);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const repo = getProgressRepository();
        const [storedProgress, storedDrafts] = await Promise.all([
          repo.listProgress(),
          repo.listDrafts(),
        ]);
        if (!active) return;
        setProgressList(storedProgress);
        setDrafts(storedDrafts);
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
  }, []);

  const progressByLesson = useMemo(
    () => new Map(progressList.map((item) => [item.lessonId, item])),
    [progressList],
  );

  const continueTarget = useMemo(
    () => resolveContinueLesson(lessons, progressList, drafts),
    [lessons, progressList, drafts],
  );

  const completedCount = useMemo(
    () =>
      lessons.filter(
        (lesson) =>
          getLessonDisplayStatus(lesson.id, progressList, drafts) ===
          "completed",
      ).length,
    [lessons, progressList, drafts],
  );

  const completionPercent =
    lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;

  const fundamentalsModules = useMemo(() => getAllFundamentalsModules(), []);
  const fundamentalsStats = useMemo(
    () =>
      calculateFundamentalsStats(
        fundamentalsModules.map((mod) => mod.id),
        progressList,
      ),
    [fundamentalsModules, progressList],
  );

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Hero Header + Continue where you left off */}
        <section
          aria-labelledby="path-heading"
          className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-xs sm:p-7"
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 max-w-2xl space-y-3">
              <div className="flex items-center gap-3.5 sm:gap-4">
                <KuboLogoFull
                  alt={
                    locale === "es"
                      ? "Kubo — Código que encaja."
                      : "Kubo — Code that fits together."
                  }
                  className="h-20 w-20 sm:h-24 sm:w-24"
                />
                <div className="min-w-0 space-y-1">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-accent/12 px-3 py-1 text-xs font-semibold text-accent-text">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {locale === "es"
                        ? "Código que encaja. · Offline-first"
                        : "Code that fits together. · Offline-first"}
                    </span>
                  </div>
                  <p className="text-lg font-extrabold tracking-tight text-text-primary sm:text-xl">
                    Kubo
                  </p>
                </div>
              </div>

              <h1
                id="path-heading"
                className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl"
              >
                {locale === "es"
                  ? "Aprende fundamentos de programación paso a paso"
                  : "Learn programming fundamentals step by step"}
              </h1>

              <p className="text-sm leading-relaxed text-text-secondary sm:text-base">
                {locale === "es"
                  ? "Cinco lecciones prácticas y agnósticas al lenguaje con laboratorios interactivos, pruebas locales en JavaScript y comparación con Python y Rust."
                  : "Five hands-on, language-agnostic lessons featuring interactive labs, local JavaScript tests, and side-by-side Python and Rust comparison."}
              </p>

              {/* Progress bar */}
              <div className="pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-text-secondary">
                  <span>
                    {locale === "es"
                      ? "Progreso en este dispositivo"
                      : "Progress on this device"}
                  </span>
                  <span className="font-mono font-semibold text-text-primary">
                    {loaded
                      ? locale === "es"
                        ? `${completedCount}/${lessons.length} completadas (${completionPercent}%)`
                        : `${completedCount}/${lessons.length} completed (${completionPercent}%)`
                      : `—/${lessons.length}`}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={completionPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={
                    locale === "es"
                      ? "Porcentaje de lecciones completadas"
                      : "Percentage of lessons completed"
                  }
                  className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-bg-elevated"
                >
                  <div
                    style={{ width: `${completionPercent}%` }}
                    className="h-full rounded-full bg-status-success transition-all duration-300"
                  />
                </div>
              </div>
            </div>

            {/* Continue CTA Card */}
            {continueTarget && (
              <div className="w-full shrink-0 rounded-xl border border-accent/30 bg-accent/5 p-4 lg:w-80">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-accent-text">
                  {continueTarget.hasPriorActivity
                    ? locale === "es"
                      ? "Último avance detectado"
                      : "Latest progress found"
                    : locale === "es"
                      ? "Tu punto de partida"
                      : "Your starting point"}
                </p>
                <h2 className="mt-1 text-base font-bold text-text-primary">
                  {continueTarget.lesson.order}.{" "}
                  {continueTarget.lesson.title[locale]}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                  {loaded
                    ? getContinueReasonCopy(continueTarget.reason, locale)
                    : locale === "es"
                      ? "Consultando tu avance local en IndexedDB..."
                      : "Reading your local progress from IndexedDB..."}
                </p>

                <Link
                  href={`/learn/${continueTarget.lesson.id}`}
                  className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent-solid px-4 py-2.5 text-sm font-semibold text-accent-foreground shadow-xs transition-opacity hover:opacity-95"
                >
                  <Play className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
                  <span className="truncate">
                    {locale === "es"
                      ? "Continuar donde lo dejaste"
                      : "Continue where you left off"}
                  </span>
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Featured card: Start here — Language fundamentals */}
        <section
          aria-labelledby="fundamentals-cta-heading"
          className="rounded-2xl border border-accent/35 bg-accent/5 p-5 shadow-xs sm:p-6"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0 max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-accent/12 px-2.5 py-0.5 text-[11px] font-semibold text-accent-text">
                <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {locale === "es"
                    ? `Empieza aquí · ${fundamentalsModules.length} módulos guiados`
                    : `Start here · ${fundamentalsModules.length} guided modules`}
                </span>
              </div>

              <h2
                id="fundamentals-cta-heading"
                className="text-lg font-bold tracking-tight text-text-primary sm:text-xl"
              >
                {locale === "es"
                  ? "Empieza aquí: Fundamentos del lenguaje"
                  : "Start here: Language fundamentals"}
              </h2>

              <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">
                {locale === "es"
                  ? "Desde símbolos (), [], {} hasta clases, terminal/Git y Frontend, Backend, APIs y bases de datos. Incluye inspector clicable y comparador práctico."
                  : "From (), [], {} symbols through classes, terminal/Git, and Frontend, Backend, APIs, and databases. Includes a clickable inspector and practical comparator."}
              </p>

              <div className="max-w-sm pt-1">
                <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-text-secondary">
                  <span>
                    {locale === "es"
                      ? "Avance en Fundamentos"
                      : "Fundamentals progress"}
                  </span>
                  <span className="font-mono font-semibold text-text-primary">
                    {loaded
                      ? locale === "es"
                        ? `${fundamentalsStats.completedCount}/${fundamentalsStats.totalModules} módulos`
                        : `${fundamentalsStats.completedCount}/${fundamentalsStats.totalModules} modules`
                      : `—/${fundamentalsStats.totalModules}`}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={fundamentalsStats.completionPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={
                    locale === "es"
                      ? "Porcentaje de módulos de fundamentos completados"
                      : "Percentage of fundamentals modules completed"
                  }
                  className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-bg-surface"
                >
                  <div
                    style={{ width: `${fundamentalsStats.completionPercent}%` }}
                    className="h-full rounded-full bg-status-success transition-all duration-300"
                  />
                </div>
              </div>
            </div>

            <Link
              href="/fundamentals"
              className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-accent-solid px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-xs transition-opacity hover:opacity-95 md:w-auto"
            >
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {fundamentalsStats.completedCount > 0
                  ? locale === "es"
                    ? "Continuar Fundamentos"
                    : "Continue Fundamentals"
                  : locale === "es"
                    ? "Abrir Fundamentos"
                    : "Open Fundamentals"}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Visual ordered map of the 5 seed lessons */}
        <section aria-labelledby="map-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2
                id="map-heading"
                className="text-lg font-bold tracking-tight text-text-primary sm:text-xl"
              >
                {locale === "es"
                  ? "Mapa de la ruta (5 lecciones semilla)"
                  : "Learning path map (5 seed lessons)"}
              </h2>
              <p className="mt-0.5 text-xs text-text-secondary sm:text-sm">
                {locale === "es"
                  ? "Cada tarjeta muestra tu estado real guardado en IndexedDB y el widget interactivo que incluye."
                  : "Each card reflects your real status stored in IndexedDB and its included interactive widget."}
              </p>
            </div>
            <Link
              href="/practice"
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text hover:underline"
            >
              <span>
                {locale === "es" ? "Ir al sandbox libre" : "Open free sandbox"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <ol className="relative space-y-4">
            {lessons.map((lesson, index) => {
              const status = getLessonDisplayStatus(
                lesson.id,
                progressList,
                drafts,
              );
              const prog = progressByLesson.get(lesson.id);
              const WidgetIcon = getWidgetIcon(lesson.interactiveWidget);
              const isLast = index === lessons.length - 1;
              const isContinueTarget = continueTarget?.lesson.id === lesson.id;

              const statusMeta =
                status === "completed"
                  ? {
                      label: locale === "es" ? "Completada" : "Completed",
                      className:
                        "bg-status-success/15 text-status-success-text",
                      cta: locale === "es" ? "Repasar" : "Review",
                    }
                  : status === "in_progress"
                    ? {
                        label: locale === "es" ? "En progreso" : "In progress",
                        className:
                          "bg-status-warning/15 text-status-warning-text",
                        cta: locale === "es" ? "Continuar" : "Continue",
                      }
                    : {
                        label: locale === "es" ? "Sin empezar" : "Not started",
                        className: "bg-bg-elevated text-text-secondary",
                        cta: locale === "es" ? "Empezar" : "Start",
                      };

              return (
                <li key={lesson.id} className="relative flex gap-3 sm:gap-4">
                  {/* Vertical connecting line & step node */}
                  <div
                    className="flex shrink-0 flex-col items-center"
                    aria-hidden="true"
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold sm:h-10 sm:w-10 sm:text-sm ${
                        status === "completed"
                          ? "border-status-success bg-status-success/15 text-status-success-text"
                          : status === "in_progress"
                            ? "border-status-warning bg-status-warning/15 text-status-warning-text"
                            : isContinueTarget
                              ? "border-accent bg-accent/15 text-accent-text"
                              : "border-border-subtle bg-bg-surface text-text-secondary"
                      }`}
                    >
                      {status === "completed" ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : status === "in_progress" ? (
                        <Circle className="h-4 w-4 fill-current" />
                      ) : (
                        lesson.order
                      )}
                    </span>
                    {!isLast && (
                      <span
                        className={`mt-1.5 w-0.5 flex-1 rounded-full ${
                          status === "completed"
                            ? "bg-status-success/50"
                            : "bg-border-subtle"
                        }`}
                      />
                    )}
                  </div>

                  {/* Lesson card */}
                  <article
                    className={`min-w-0 flex-1 rounded-2xl border bg-bg-surface p-4 transition-colors sm:p-5 ${
                      isContinueTarget
                        ? "border-accent/50 shadow-xs"
                        : "border-border-subtle hover:border-accent/40"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>

                      <span className="inline-flex items-center gap-1 rounded-full bg-accent/12 px-2.5 py-0.5 text-[11px] font-semibold text-accent-text">
                        <WidgetIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>
                          {getWidgetBadgeLabel(lesson.interactiveWidget, locale)}
                        </span>
                      </span>

                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-text-secondary">
                        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {lesson.estimatedMinutes} min
                      </span>

                      <span className="text-[11px] font-medium text-text-secondary">
                        {getDifficultyLabel(lesson.difficulty, locale)}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base font-bold text-text-primary sm:text-lg">
                          <Link
                            href={`/learn/${lesson.id}`}
                            className="hover:text-accent-text hover:underline"
                          >
                            {locale === "es"
                              ? `Lección ${lesson.order}: ${lesson.title.es}`
                              : `Lesson ${lesson.order}: ${lesson.title.en}`}
                          </Link>
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-text-secondary sm:text-sm">
                          {lesson.summary[locale]}
                        </p>
                        {prog && (
                          <p className="mt-2 font-mono text-[11px] text-text-secondary">
                            {locale === "es"
                              ? `Pruebas aprobadas: ${prog.passedTests}/${prog.totalTests} · Intentos: ${prog.attempts}`
                              : `Tests passed: ${prog.passedTests}/${prog.totalTests} · Attempts: ${prog.attempts}`}
                          </p>
                        )}
                      </div>

                      <Link
                        href={`/learn/${lesson.id}`}
                        className={`inline-flex min-h-10 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:w-auto sm:text-sm ${
                          isContinueTarget && status !== "completed"
                            ? "bg-accent-solid text-accent-foreground hover:opacity-95"
                            : "border border-border-subtle bg-bg-elevated text-text-primary hover:border-accent hover:text-accent-text"
                        }`}
                      >
                        <span>{statusMeta.cta}</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </AppShell>
  );
}
