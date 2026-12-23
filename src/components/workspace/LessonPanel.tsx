"use client";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  Loader2,
  Volume2,
  VolumeX,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect } from "react";
import { stopAllSpeech, useSpeechSynthesis } from "@/lib/ai/use-speech";
import type { Locale, UniversalLesson } from "@/lib/contracts";
import { HintsPanel } from "./HintsPanel";
import { MarkdownContent } from "./MarkdownContent";
import { InteractiveWidgetSkeleton } from "./WorkspaceSkeletons";

const DeferredInteractiveWidget = dynamic(
  () =>
    import("./LessonInteractiveWidget").then(
      (mod) => mod.LessonInteractiveWidget,
    ),
  {
    ssr: false,
    loading: () => <InteractiveWidgetSkeleton />,
  },
);

interface LessonPanelProps {
  lesson: UniversalLesson;
  locale: Locale;
  isCompleted: boolean;
  previousLesson: UniversalLesson | null;
  nextLesson: UniversalLesson | null;
}

const DIFFICULTY_LABELS: Record<
  UniversalLesson["difficulty"],
  { es: string; en: string }
> = {
  beginner: { es: "Principiante", en: "Beginner" },
  intermediate: { es: "Intermedio", en: "Intermediate" },
  advanced: { es: "Avanzado", en: "Advanced" },
};

export function LessonPanel({
  lesson,
  locale,
  isCompleted,
  previousLesson,
  nextLesson,
}: LessonPanelProps) {
  const tts = useSpeechSynthesis({ locale });
  const lessonSpeechId = `lesson:${lesson.id}`;
  const isLessonLoading = tts.loadingId === lessonSpeechId;
  const isLessonSpeaking = tts.speakingId === lessonSpeechId;

  useEffect(() => {
    return () => {
      stopAllSpeech();
    };
  }, [lesson.id]);

  const handleToggleLessonSpeech = () => {
    const fullText = [
      `${lesson.title[locale]}. ${lesson.summary[locale]}`,
      `${locale === "es" ? "Concepto clave." : "Key concept."}\n\n${lesson.explanation[locale]}`,
      `${locale === "es" ? "Instrucciones del reto." : "Challenge instructions."}\n\n${lesson.instructions[locale]}`,
    ].join("\n\n");
    tts.toggleSpeak(lessonSpeechId, fullText);
  };

  return (
    <article
      aria-label={locale === "es" ? "Contenido de la lección" : "Lesson content"}
      className="h-full overflow-y-auto bg-bg-primary p-3 sm:p-5"
    >
      <div className="mx-auto max-w-2xl space-y-4 pb-6">
        {/* Metadata header */}
        <header className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-accent/10 px-2.5 py-0.5 font-mono font-semibold text-accent">
              {locale === "es"
                ? `Lección ${lesson.order}`
                : `Lesson ${lesson.order}`}
            </span>
            <span className="rounded-full border border-border-subtle bg-bg-surface px-2.5 py-0.5 text-text-secondary">
              {DIFFICULTY_LABELS[lesson.difficulty][locale]}
            </span>
            <span className="inline-flex items-center gap-1 text-text-secondary">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {lesson.estimatedMinutes} min
            </span>
            {isCompleted && (
              <span className="inline-flex items-center gap-1 rounded-full bg-status-success/15 px-2.5 py-0.5 font-medium text-status-success">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {locale === "es" ? "Completada" : "Completed"}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1">
              <h1 className="text-lg font-bold tracking-tight text-text-primary sm:text-xl">
                {lesson.title[locale]}
              </h1>
              <p className="text-sm leading-relaxed text-text-secondary">
                {lesson.summary[locale]}
              </p>
            </div>
            {tts.supported && (
              <button
                type="button"
                onClick={handleToggleLessonSpeech}
                aria-pressed={isLessonSpeaking || isLessonLoading}
                className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isLessonSpeaking || isLessonLoading
                    ? "border-accent bg-surface-accent-tint text-accent-text"
                    : "border-border-subtle bg-bg-elevated text-text-primary hover:border-accent"
                }`}
              >
                {isLessonLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
                    <span>{locale === "es" ? "Cargando voz..." : "Loading voice..."}</span>
                  </>
                ) : isLessonSpeaking ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{locale === "es" ? "Detener" : "Stop"}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{locale === "es" ? "Escuchar lección" : "Listen to lesson"}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </header>

        {/* Conceptual explanation */}
        <section
          aria-labelledby="lesson-explanation-heading"
          className="rounded-xl border border-border-subtle bg-bg-surface p-3 sm:p-4"
        >
          <div className="flex items-center gap-2 border-b border-border-subtle pb-2">
            <BookOpen className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2
              id="lesson-explanation-heading"
              className="text-sm font-semibold text-text-primary"
            >
              {locale === "es" ? "Concepto clave" : "Key concept"}
            </h2>
          </div>
          <MarkdownContent
            content={lesson.explanation[locale]}
            className="mt-3"
          />
        </section>

        {/* Interactive concept widget (deferred with skeleton) */}
        <DeferredInteractiveWidget
          kind={lesson.interactiveWidget}
          locale={locale}
          widgetConfig={lesson.widgetConfig}
        />

        {/* Exercise instructions */}
        <section
          aria-labelledby="lesson-instructions-heading"
          className="rounded-xl border border-accent/30 bg-bg-surface p-3 sm:p-4"
        >
          <div className="flex items-center gap-2 border-b border-border-subtle pb-2">
            <ClipboardList className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2
              id="lesson-instructions-heading"
              className="text-sm font-semibold text-text-primary"
            >
              {locale === "es" ? "Instrucciones del reto" : "Challenge instructions"}
            </h2>
          </div>
          <MarkdownContent
            content={lesson.instructions[locale]}
            className="mt-3"
          />
        </section>

        {/* Progressive 3-level manual hints */}
        <HintsPanel hints={lesson.hints} locale={locale} />

        {/* Previous / Next lesson navigation */}
        <nav
          aria-label={
            locale === "es"
              ? "Navegación entre lecciones"
              : "Lesson navigation"
          }
          className="flex flex-wrap items-center justify-between gap-2 pt-2"
        >
          {previousLesson ? (
            <Link
              href={`/learn/${previousLesson.id}`}
              className="inline-flex min-w-0 items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-surface px-3 py-2 text-xs font-medium text-text-primary transition-colors hover:border-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {locale === "es" ? "Anterior" : "Previous"}
              </span>
            </Link>
          ) : (
            <span />
          )}

          {nextLesson && (
            <Link
              href={`/learn/${nextLesson.id}`}
              className="inline-flex min-w-0 items-center gap-1.5 rounded-lg border border-accent bg-accent/10 px-3 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <span className="truncate">
                {locale === "es"
                  ? `Siguiente: Lección ${nextLesson.order}`
                  : `Next: Lesson ${nextLesson.order}`}
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Link>
          )}
        </nav>
      </div>
    </article>
  );
}
