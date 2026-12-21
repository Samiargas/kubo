"use client";

import {
  ArrowRight,
  Binary,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Code2,
  Compass,
  Layers,
  ListOrdered,
  Play,
  ShieldCheck,
  Sparkles,
  SquarePen,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AppShell,
  KuboLogoFull,
  useAppPreferences,
  useAuthSync,
} from "@/components/shell";
import {
  FUNDAMENTALS_BLOCKS,
  getAllFundamentalsModules,
} from "@/content/fundamentals-guide";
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
  lessonCount: number,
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
        ? `Completaste las ${lessonCount} lecciones prácticas. Puedes repasar o experimentar en Práctica.`
        : `You completed all ${lessonCount} seed lessons. Review anytime or experiment in Practice.`;
    case "start_first":
      return locale === "es"
        ? "Empieza desde cero: comprende cómo las computadoras guardan y manipulan información."
        : "Start from scratch: learn how computers store and manipulate information.";
  }
}

export function LearningPathView({ lessons }: LearningPathViewProps) {
  const { preferences } = useAppPreferences();
  const { syncVersion } = useAuthSync();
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
  }, [syncVersion]);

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

  const block0Count = useMemo(
    () => fundamentalsModules.filter((m) => m.block === 0).length,
    [fundamentalsModules],
  );
  const block7Count = useMemo(
    () => fundamentalsModules.filter((m) => m.block === 7).length,
    [fundamentalsModules],
  );
  const block8Count = useMemo(
    () => fundamentalsModules.filter((m) => m.block === 8).length,
    [fundamentalsModules],
  );
  const block9Count = useMemo(
    () => fundamentalsModules.filter((m) => m.block === 9).length,
    [fundamentalsModules],
  );

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Estudio Fresco Bento Grid with Kubo 3D Brand */}
        <section
          aria-labelledby="path-heading"
          className="grid grid-cols-1 gap-4 md:grid-cols-12"
        >
          {/* Tile 1: Kubo Brand Hero & Overall Universal Progress */}
          <div className="studio-bento-tile flex flex-col justify-between gap-5 rounded-2xl p-5 sm:p-6 md:col-span-7">
            <div className="space-y-3">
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
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-badge-accent-border bg-badge-accent-bg px-3 py-1 text-xs font-semibold text-badge-accent-text">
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
                  <p className="text-[11px] font-medium text-text-secondary">
                    {locale === "es"
                      ? `${fundamentalsModules.length} módulos en ${FUNDAMENTALS_BLOCKS.length} bloques + ${lessons.length} lecciones`
                      : `${fundamentalsModules.length} modules in ${FUNDAMENTALS_BLOCKS.length} blocks + ${lessons.length} lessons`}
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
                  ? `${lessons.length} lecciones prácticas agnósticas al lenguaje con laboratorios interactivos, y ${fundamentalsModules.length} módulos de Fundamentos organizados en ${FUNDAMENTALS_BLOCKS.length} bloques.`
                  : `${lessons.length} hands-on, language-agnostic lessons with interactive labs, plus ${fundamentalsModules.length} Fundamentals modules across ${FUNDAMENTALS_BLOCKS.length} blocks.`}
              </p>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-text-secondary">
                <span>
                  {locale === "es"
                    ? "Progreso en lecciones prácticas"
                    : "Hands-on lessons progress"}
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

          {/* Tile 2: Continue where you left off */}
          {continueTarget && (
            <div className="studio-bento-tile flex flex-col justify-between gap-4 rounded-2xl border-accent/40 bg-surface-accent-tint p-5 sm:p-6 md:col-span-5">
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-accent-text">
                  {continueTarget.hasPriorActivity
                    ? locale === "es"
                      ? "Último avance detectado"
                      : "Latest progress found"
                    : locale === "es"
                      ? "Tu punto de partida"
                      : "Your starting point"}
                </p>
                <h2 className="text-lg font-bold text-text-primary">
                  {continueTarget.lesson.order}.{" "}
                  {continueTarget.lesson.title[locale]}
                </h2>
                <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">
                  {loaded
                    ? getContinueReasonCopy(
                        continueTarget.reason,
                        locale,
                        lessons.length,
                      )
                    : locale === "es"
                      ? "Consultando tu avance local en IndexedDB..."
                      : "Reading your local progress from IndexedDB..."}
                </p>
              </div>

              <Link
                href={`/learn/${continueTarget.lesson.id}`}
                className="studio-btn-3d inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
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

          {/* Tile 3: Fundamentals (Bloque 0 .. Bloque 9) */}
          <div className="studio-bento-tile flex flex-col justify-between gap-4 rounded-2xl p-5 sm:p-6 md:col-span-8">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-badge-accent-border bg-badge-accent-bg px-2.5 py-0.5 text-[11px] font-bold text-badge-accent-text">
                  <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {locale === "es"
                      ? `Empieza aquí · ${fundamentalsModules.length} módulos en ${FUNDAMENTALS_BLOCKS.length} bloques`
                      : `Start here · ${fundamentalsModules.length} modules in ${FUNDAMENTALS_BLOCKS.length} blocks`}
                  </span>
                </span>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <h2
                    id="fundamentals-cta-heading"
                    className="text-lg font-bold tracking-tight text-text-primary sm:text-xl"
                  >
                    {locale === "es"
                      ? "Fundamentos desde principiante total"
                      : "Fundamentals from total beginner"}
                  </h2>
                  <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">
                    {locale === "es"
                      ? "Incluye Bloque 0 (primeros pasos), base de código, Bloque 7 (seguridad y PWA), Bloque 8 (JSON, eventos y async/await) y Bloque 9 (npm, Git, SQL, RLS, Vercel y MVP)."
                      : "Includes Block 0 (first steps), coding core, Block 7 (security & PWA), Block 8 (JSON, events, async/await), and Block 9 (npm, Git, SQL, RLS, Vercel, and MVP)."}
                  </p>
                </div>

                <Link
                  href="/fundamentals"
                  className="studio-btn-3d inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold sm:w-auto"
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

              <div className="flex flex-wrap gap-2">
                <Link
                  href="/fundamentals?module=computer-inside-files-paths"
                  className="studio-pill-3d inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <span>
                    {locale === "es"
                      ? `Bloque 0 · Principiante (${block0Count})`
                      : `Block 0 · Beginner (${block0Count})`}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/fundamentals?module=data-traps-before-coding"
                  className="studio-pill-3d inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                  <span>
                    {locale === "es"
                      ? `Bloque 7 · Criterio práctico (${block7Count})`
                      : `Block 7 · Practical (${block7Count})`}
                  </span>
                </Link>
                <Link
                  href="/fundamentals?module=think-before-coding-pseudocode"
                  className="studio-pill-3d inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <Code2 className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                  <span>
                    {locale === "es"
                      ? `Bloque 8 · Código real (${block8Count})`
                      : `Block 8 · Real code (${block8Count})`}
                  </span>
                </Link>
                <Link
                  href="/fundamentals?module=packages-npm-package-json-pip"
                  className="studio-pill-3d inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <Compass className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                  <span>
                    {locale === "es"
                      ? `Bloque 9 · Publicar app (${block9Count})`
                      : `Block 9 · Ship app (${block9Count})`}
                  </span>
                </Link>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-text-secondary">
                <span>
                  {locale === "es"
                    ? "Avance en Fundamentos"
                    : "Fundamentals progress"}
                </span>
                <span className="font-mono font-semibold text-text-primary">
                  {loaded
                    ? locale === "es"
                      ? `${fundamentalsStats.completedCount}/${fundamentalsStats.totalModules} módulos (${fundamentalsStats.completionPercent}%)`
                      : `${fundamentalsStats.completedCount}/${fundamentalsStats.totalModules} modules (${fundamentalsStats.completionPercent}%)`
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
                className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-bg-elevated"
              >
                <div
                  style={{ width: `${fundamentalsStats.completionPercent}%` }}
                  className="h-full rounded-full bg-status-success transition-all duration-300"
                />
              </div>
            </div>
          </div>

          {/* Tile 4: Quick Tools Bento */}
          <div className="studio-bento-tile flex flex-col justify-between gap-3 rounded-2xl p-5 md:col-span-4">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wide text-text-secondary">
                {locale === "es" ? "Accesos rápidos" : "Quick access"}
              </p>
              <p className="font-mono text-2xl font-bold text-text-primary">
                {fundamentalsModules.length + lessons.length}{" "}
                <span className="font-sans text-xs font-medium text-text-secondary">
                  {locale === "es" ? "contenidos totales" : "total items"}
                </span>
              </p>
              <p className="text-[11px] text-text-secondary">
                {locale === "es"
                  ? `${FUNDAMENTALS_BLOCKS.length} bloques de Fundamentos · ${lessons.length} lecciones prácticas`
                  : `${FUNDAMENTALS_BLOCKS.length} Fundamentals blocks · ${lessons.length} hands-on lessons`}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/practice"
                className="studio-pill-3d flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-center text-xs font-bold"
              >
                <Code2 className="h-4 w-4 text-accent-text" aria-hidden="true" />
                <span>{locale === "es" ? "Práctica" : "Practice"}</span>
              </Link>
              <Link
                href="/explore"
                className="studio-pill-3d flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-center text-xs font-bold"
              >
                <Compass className="h-4 w-4 text-accent-text" aria-hidden="true" />
                <span>{locale === "es" ? "Explorar" : "Explore"}</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Visual ordered map of universal lessons */}
        <section aria-labelledby="map-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2
                id="map-heading"
                className="text-lg font-bold tracking-tight text-text-primary sm:text-xl"
              >
                {locale === "es"
                  ? `Mapa de la ruta (${lessons.length} lecciones prácticas)`
                  : `Learning path map (${lessons.length} hands-on lessons)`}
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
                        "border border-badge-success-border bg-badge-success-bg text-badge-success-text",
                      cta: locale === "es" ? "Repasar" : "Review",
                    }
                  : status === "in_progress"
                    ? {
                        label: locale === "es" ? "En progreso" : "In progress",
                        className:
                          "border border-badge-warning-border bg-badge-warning-bg text-badge-warning-text",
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
                          ? "border-badge-success-border bg-badge-success-bg text-badge-success-text"
                          : status === "in_progress"
                            ? "border-badge-warning-border bg-badge-warning-bg text-badge-warning-text"
                            : isContinueTarget
                              ? "border-accent bg-surface-accent-tint text-accent-text"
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
                    className={`studio-card-3d min-w-0 flex-1 rounded-2xl p-4 sm:p-5 ${
                      isContinueTarget ? "border-accent/60" : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>

                      <span className="inline-flex items-center gap-1 rounded-full border border-badge-accent-border bg-badge-accent-bg px-2.5 py-0.5 text-[11px] font-semibold text-badge-accent-text">
                        <WidgetIcon
                          className="h-3 w-3 shrink-0"
                          aria-hidden="true"
                        />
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
                        className={`inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold sm:w-auto sm:text-sm ${
                          isContinueTarget && status !== "completed"
                            ? "studio-btn-3d"
                            : "studio-pill-3d"
                        }`}
                      >
                        <span>{statusMeta.cta}</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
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
