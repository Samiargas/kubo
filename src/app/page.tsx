import type { Metadata } from "next";
import { LearningPathView } from "@/components/views";
import {
  FUNDAMENTALS_BLOCKS,
  getAllFundamentalsModules,
} from "@/content/fundamentals-guide";
import { getAllUniversalLessons } from "@/lib/content/universal-lessons";

const lessonsCount = getAllUniversalLessons().length;
const fundamentalsCount = getAllFundamentalsModules().length;
const blocksCount = FUNDAMENTALS_BLOCKS.length;

export const metadata: Metadata = {
  title: {
    absolute: "Kubo — Código que encaja.",
  },
  description: `Kubo — Código que encaja. Mapa visual de ${lessonsCount} lecciones prácticas y ${fundamentalsCount} módulos de Fundamentos en ${blocksCount} bloques, con avance guardado en IndexedDB.`,
};

export default function HomePage() {
  const lessons = getAllUniversalLessons();
  return <LearningPathView lessons={lessons} />;
}
