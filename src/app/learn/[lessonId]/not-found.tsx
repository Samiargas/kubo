import { ArrowLeft, BookOpen } from "lucide-react";
import Link from "next/link";
import { getAllUniversalLessons } from "@/lib/content/universal-lessons";

export default function LessonNotFound() {
  const lessons = getAllUniversalLessons();
  const firstLesson = lessons[0];

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-6 px-5 py-12">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-bg-surface px-3 py-1 text-xs font-medium text-text-secondary">
          <BookOpen className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          <span>404 · Lección no encontrada</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary">
          No encontramos esa lección
        </h1>
        <p className="text-sm leading-relaxed text-text-secondary">
          Verifica el identificador en la URL o selecciona una de las lecciones
          universales disponibles sin conexión.
        </p>
      </div>

      <ul className="space-y-2">
        {lessons.map((lesson) => (
          <li key={lesson.id}>
            <Link
              href={`/learn/${lesson.id}`}
              className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-bg-surface px-4 py-3 text-sm font-medium text-text-primary transition-colors hover:border-accent"
            >
              <span className="truncate">
                {lesson.order}. {lesson.title.es}
              </span>
              <span className="shrink-0 font-mono text-xs text-accent">
                Abrir
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-3">
        {firstLesson && (
          <Link
            href={`/learn/${firstLesson.id}`}
            className="inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground"
          >
            Ir a la Lección 1
          </Link>
        )}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-surface px-4 py-2 text-xs font-medium text-text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Volver al inicio</span>
        </Link>
      </div>
    </main>
  );
}
