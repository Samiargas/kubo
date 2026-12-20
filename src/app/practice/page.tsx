import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/shell";
import { PracticeView } from "@/components/views";
import { getAllUniversalLessons } from "@/lib/content/universal-lessons";
import { getDefaultLanguagePackRegistry } from "@/lib/execution";

export const metadata: Metadata = {
  title: "Práctica",
  description:
    "Repaso rápido de lecciones y sandbox libre aislado para probar lenguajes del registro.",
};

export default function PracticePage() {
  const lessons = getAllUniversalLessons();
  const packs = getDefaultLanguagePackRegistry().listAll();

  return (
    <Suspense
      fallback={
        <AppShell>
          <div className="space-y-4">
            <div className="h-9 w-56 animate-pulse rounded-lg bg-bg-elevated" />
            <div className="h-4 w-full max-w-xl animate-pulse rounded bg-bg-elevated" />
            <div className="h-80 w-full animate-pulse rounded-2xl border border-border-subtle bg-bg-surface" />
          </div>
        </AppShell>
      }
    >
      <PracticeView lessons={lessons} packs={packs} />
    </Suspense>
  );
}
