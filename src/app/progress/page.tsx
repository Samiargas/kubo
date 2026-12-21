import type { Metadata } from "next";
import { ProgressSettingsView } from "@/components/views";
import { getAllFundamentalsModules } from "@/content/fundamentals-guide";
import { getAllUniversalLessons } from "@/lib/content/universal-lessons";

export const metadata: Metadata = {
  title: "Progreso y ajustes",
  description:
    "Resumen de avance, racha local, exportación/importación segura de IndexedDB y preferencias en vivo.",
};

export default function ProgressPage() {
  const lessons = getAllUniversalLessons();
  const fundamentalsModules = getAllFundamentalsModules();
  return (
    <ProgressSettingsView
      lessons={lessons}
      fundamentalsModules={fundamentalsModules}
    />
  );
}
