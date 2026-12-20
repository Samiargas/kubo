"use client";

import {
  BarChart3,
  CheckCircle2,
  Circle,
  Code2,
  Compass,
  Map as MapIcon,
  X,
} from "lucide-react";
import Link from "next/link";
import type {
  LessonProgress,
  Locale,
  UniversalLesson,
} from "@/lib/contracts";
import type { LanguagePackManifest } from "@/lib/execution";

export type MobileNavSection = "ruta" | "practica" | "explorar" | "progreso";

interface MobileBottomNavProps {
  activeSection: MobileNavSection;
  locale: Locale;
  currentLessonId: string;
  allLessons: readonly UniversalLesson[];
  allPacks: readonly LanguagePackManifest[];
  progressList: readonly LessonProgress[];
  onSelectSection: (section: MobileNavSection) => void;
}

const NAV_ITEMS: ReadonlyArray<{
  id: MobileNavSection;
  label: { es: string; en: string };
  Icon: typeof MapIcon;
}> = [
  { id: "ruta", label: { es: "Ruta", en: "Path" }, Icon: MapIcon },
  { id: "practica", label: { es: "Práctica", en: "Practice" }, Icon: Code2 },
  { id: "explorar", label: { es: "Explorar", en: "Explore" }, Icon: Compass },
  { id: "progreso", label: { es: "Progreso", en: "Progress" }, Icon: BarChart3 },
];

export function MobileBottomNav({
  activeSection,
  locale,
  currentLessonId,
  allLessons,
  allPacks,
  progressList,
  onSelectSection,
}: MobileBottomNavProps) {
  const progressByLessonId = new Map<string, LessonProgress>(
    progressList.map((item) => [item.lessonId, item]),
  );

  const completedCount = allLessons.filter(
    (l) => progressByLessonId.get(l.id)?.status === "completed",
  ).length;

  const totalAttempts = progressList.reduce((acc, p) => acc + p.attempts, 0);

  return (
    <>
      {/* Overlay sheet for Ruta / Explorar / Progreso */}
      {activeSection !== "practica" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            NAV_ITEMS.find((n) => n.id === activeSection)?.label[locale] ??
            "Navegación"
          }
          className="fixed inset-x-0 top-14 bottom-14 z-40 overflow-y-auto bg-bg-primary p-4 lg:hidden"
        >
          <div className="mx-auto max-w-lg space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-text-primary">
                {activeSection === "ruta"
                  ? locale === "es"
                    ? "Ruta de fundamentos"
                    : "Foundations Path"
                  : activeSection === "explorar"
                    ? locale === "es"
                      ? "Explorar paquetes de lenguaje"
                      : "Explore Language Packs"
                    : locale === "es"
                      ? "Tu progreso offline"
                      : "Your Offline Progress"}
              </h2>
              <button
                type="button"
                onClick={() => onSelectSection("practica")}
                aria-label={
                  locale === "es" ? "Volver a la práctica" : "Back to practice"
                }
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-bg-surface text-text-primary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {activeSection === "ruta" && (
              <ol className="space-y-2.5">
                {allLessons.map((lesson) => {
                  const prog = progressByLessonId.get(lesson.id);
                  const isCurrent = lesson.id === currentLessonId;
                  const isDone = prog?.status === "completed";

                  return (
                    <li key={lesson.id}>
                      <Link
                        href={`/learn/${lesson.id}`}
                        onClick={() => onSelectSection("practica")}
                        className={`flex items-start gap-3 rounded-xl border p-3 transition-colors ${
                          isCurrent
                            ? "border-accent bg-accent/10"
                            : "border-border-subtle bg-bg-surface hover:border-accent/50"
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2
                            className="mt-0.5 h-5 w-5 shrink-0 text-status-success"
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle
                            className="mt-0.5 h-5 w-5 shrink-0 text-text-secondary"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-semibold text-accent">
                              {locale === "es"
                                ? `Lección ${lesson.order}`
                                : `Lesson ${lesson.order}`}
                            </span>
                            <span className="text-[11px] text-text-secondary">
                              {lesson.estimatedMinutes} min
                            </span>
                          </div>
                          <p className="mt-0.5 text-sm font-semibold text-text-primary">
                            {lesson.title[locale]}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-xs text-text-secondary">
                            {lesson.summary[locale]}
                          </p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            )}

            {activeSection === "explorar" && (
              <ul className="space-y-2.5">
                {allPacks.map((pack) => (
                  <li
                    key={pack.id}
                    className="rounded-xl border border-border-subtle bg-bg-surface p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-text-primary">
                        {pack.name[locale]}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          pack.status === "local_instant"
                            ? "bg-status-success/15 text-status-success"
                            : pack.status === "local_on_demand"
                              ? "bg-status-warning/15 text-status-warning"
                              : "bg-bg-elevated text-text-secondary"
                        }`}
                      >
                        {pack.honest_metadata.status_label[locale]}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                      {pack.honest_metadata.notice[locale]}
                    </p>
                  </li>
                ))}
              </ul>
            )}

            {activeSection === "progreso" && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border-subtle bg-bg-surface p-3">
                    <span className="text-xs text-text-secondary">
                      {locale === "es" ? "Completadas" : "Completed"}
                    </span>
                    <p className="mt-1 font-mono text-2xl font-bold text-status-success">
                      {completedCount}/{allLessons.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border-subtle bg-bg-surface p-3">
                    <span className="text-xs text-text-secondary">
                      {locale === "es" ? "Ejecuciones" : "Attempts"}
                    </span>
                    <p className="mt-1 font-mono text-2xl font-bold text-accent">
                      {totalAttempts}
                    </p>
                  </div>
                </div>

                <ul className="space-y-2">
                  {allLessons.map((lesson) => {
                    const prog = progressByLessonId.get(lesson.id);
                    return (
                      <li
                        key={lesson.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-surface px-3 py-2 text-xs"
                      >
                        <span className="min-w-0 truncate font-medium text-text-primary">
                          {lesson.order}. {lesson.title[locale]}
                        </span>
                        <span className="shrink-0 font-mono text-text-secondary">
                          {prog
                            ? `${prog.passedTests}/${prog.totalTests}`
                            : `0/${lesson.testCases.length}`}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fixed bottom navigation bar (4 tabs, 360px safe) */}
      <nav
        aria-label={
          locale === "es" ? "Navegación principal móvil" : "Mobile navigation"
        }
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-bg-surface/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur lg:hidden"
      >
        <ul className="grid h-14 grid-cols-4">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeSection === id;
            return (
              <li key={id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => onSelectSection(id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex h-full w-full flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition-colors ${
                    isActive
                      ? "text-accent"
                      : "text-text-secondary hover:text-text-primary"
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 shrink-0 ${
                      isActive ? "text-accent" : "text-text-secondary"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{label[locale]}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
