import type { Metadata } from "next";
import { LearningPathView } from "@/components/views";
import { getAllUniversalLessons } from "@/lib/content/universal-lessons";

export const metadata: Metadata = {
  title: {
    absolute: "Kubo — Código que encaja.",
  },
  description:
    "Kubo — Código que encaja. Mapa visual de lecciones universales y fundamentos de programación con avance guardado en IndexedDB.",
};

export default function HomePage() {
  const lessons = getAllUniversalLessons();
  return <LearningPathView lessons={lessons} />;
}
