import lesson01 from "../../../content/universal/01-texto-en-computadoras.json";
import lesson02 from "../../../content/universal/02-variables-y-tipos-de-datos.json";
import lesson03 from "../../../content/universal/03-condicionales-y-logica-booleana.json";
import lesson04 from "../../../content/universal/04-bucles-e-iteracion.json";
import lesson05 from "../../../content/universal/05-funciones-y-descomposicion.json";

import {
  type UniversalLesson,
  UniversalLessonSchema,
} from "@/lib/contracts";

const RAW_UNIVERSAL_LESSONS: readonly unknown[] = [
  lesson01,
  lesson02,
  lesson03,
  lesson04,
  lesson05,
];

let cachedLessons: readonly UniversalLesson[] | null = null;

export function getAllUniversalLessons(): readonly UniversalLesson[] {
  if (!cachedLessons) {
    cachedLessons = RAW_UNIVERSAL_LESSONS.map((raw) =>
      UniversalLessonSchema.parse(raw),
    ).sort((a, b) => a.order - b.order);
  }
  return cachedLessons;
}

/**
 * Resolves a lesson by exact `id`, `slug`, or numeric order (`"1"`, `"01"`).
 */
export function getUniversalLessonById(
  lessonIdOrSlug: string,
): UniversalLesson | null {
  const normalized = decodeURIComponent(lessonIdOrSlug).trim().toLowerCase();
  if (!normalized) {
    return null;
  }

  const lessons = getAllUniversalLessons();

  const directMatch = lessons.find(
    (lesson) =>
      lesson.id.toLowerCase() === normalized ||
      lesson.slug.toLowerCase() === normalized,
  );
  if (directMatch) {
    return directMatch;
  }

  if (/^\d+$/.test(normalized)) {
    const orderNum = Number.parseInt(normalized, 10);
    return lessons.find((lesson) => lesson.order === orderNum) ?? null;
  }

  return null;
}

export function getAdjacentUniversalLessons(lessonId: string): {
  previous: UniversalLesson | null;
  next: UniversalLesson | null;
} {
  const lessons = getAllUniversalLessons();
  const index = lessons.findIndex((lesson) => lesson.id === lessonId);
  if (index === -1) {
    return { previous: null, next: null };
  }
  return {
    previous: index > 0 ? (lessons[index - 1] ?? null) : null,
    next: index < lessons.length - 1 ? (lessons[index + 1] ?? null) : null,
  };
}

export function getUniversalLessonStaticParams(): Array<{ lessonId: string }> {
  const lessons = getAllUniversalLessons();
  const params: Array<{ lessonId: string }> = [];
  const seen = new Set<string>();

  for (const lesson of lessons) {
    for (const candidate of [lesson.id, lesson.slug, String(lesson.order)]) {
      if (!seen.has(candidate)) {
        seen.add(candidate);
        params.push({ lessonId: candidate });
      }
    }
  }

  return params;
}
