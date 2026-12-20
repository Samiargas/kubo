import type { Metadata } from "next";
import { LearningPathView } from "@/components/views";
import { getAllUniversalLessons } from "@/lib/content/universal-lessons";

export const metadata: Metadata = {
  title: "Ruta de aprendizaje",
  description:
    "Mapa visual de las 5 lecciones semilla universales con avance guardado en IndexedDB.",
};

export default function HomePage() {
  const lessons = getAllUniversalLessons();
  return <LearningPathView lessons={lessons} />;
}
