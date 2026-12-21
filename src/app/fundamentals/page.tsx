import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/shell";
import { FundamentalsView } from "@/components/views";
import {
  FUNDAMENTALS_BLOCKS,
  getAllFundamentalsModules,
} from "@/content/fundamentals-guide";

const modulesCount = getAllFundamentalsModules().length;
const blocksCount = FUNDAMENTALS_BLOCKS.length;

export const metadata: Metadata = {
  title: "Fundamentos del lenguaje",
  description: `Kubo — Código que encaja. Ruta de ${modulesCount} módulos organizados en ${blocksCount} bloques (Bloque 0 al Bloque ${blocksCount - 1}): desde primeros pasos hasta criterio práctico, seguridad y diseño PWA.`,
};

export default function FundamentalsPage() {
  const modules = getAllFundamentalsModules();

  return (
    <Suspense
      fallback={
        <AppShell>
          <div className="space-y-4">
            <div className="h-28 w-full animate-pulse rounded-2xl border border-border-subtle bg-bg-surface" />
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="hidden h-96 animate-pulse rounded-2xl border border-border-subtle bg-bg-surface lg:col-span-4 lg:block" />
              <div className="h-96 animate-pulse rounded-2xl border border-border-subtle bg-bg-surface lg:col-span-8" />
            </div>
          </div>
        </AppShell>
      }
    >
      <FundamentalsView modules={modules} />
    </Suspense>
  );
}
