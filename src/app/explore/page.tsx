import type { Metadata } from "next";
import { ExploreView } from "@/components/views";
import { getAllUniversalLessons } from "@/lib/content/universal-lessons";
import { getDefaultLanguagePackRegistry } from "@/lib/execution";

export const metadata: Metadata = {
  title: "Explorar",
  description:
    "Catálogo honesto de lenguajes y conceptos basado en content/packs/ con disponibilidad y límites reales.",
};

export default function ExplorePage() {
  const lessons = getAllUniversalLessons();
  const packs = getDefaultLanguagePackRegistry().listAll();

  return <ExploreView packs={packs} lessons={lessons} />;
}
