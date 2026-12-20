import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonWorkspace } from "@/components/workspace";
import {
  getAdjacentUniversalLessons,
  getAllUniversalLessons,
  getUniversalLessonById,
  getUniversalLessonStaticParams,
} from "@/lib/content/universal-lessons";

interface LearnLessonPageProps {
  params: Promise<{
    lessonId: string;
  }>;
}

export function generateStaticParams() {
  return getUniversalLessonStaticParams();
}

export async function generateMetadata({
  params,
}: LearnLessonPageProps): Promise<Metadata> {
  const { lessonId } = await params;
  const lesson = getUniversalLessonById(lessonId);

  if (!lesson) {
    return {
      title: "Lección no encontrada",
    };
  }

  return {
    title: `Lección ${lesson.order}: ${lesson.title.es}`,
    description: lesson.summary.es,
  };
}

export default async function LearnLessonPage({
  params,
}: LearnLessonPageProps) {
  const { lessonId } = await params;
  const lesson = getUniversalLessonById(lessonId);

  if (!lesson) {
    notFound();
  }

  const allLessons = getAllUniversalLessons();
  const { previous, next } = getAdjacentUniversalLessons(lesson.id);

  return (
    <LessonWorkspace
      lesson={lesson}
      allLessons={allLessons}
      previousLesson={previous}
      nextLesson={next}
    />
  );
}
