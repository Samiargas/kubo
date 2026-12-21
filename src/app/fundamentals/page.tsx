import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/shell";
import { FundamentalsView } from "@/components/views";
import { getAllFundamentalsModules } from "@/content/fundamentals-guide";

export const metadata: Metadata = {
  title: "Fundamentos del lenguaje",
  description:
    "Ruta de 12 módulos paso a paso desde cero hasta bases profesionales: símbolos, lógica, errores, clases, terminal/Git, Frontend/Backend/APIs y conexión al sandbox.",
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
