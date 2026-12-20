import { Code2, Database, ShieldCheck, WifiOff } from "lucide-react";
import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-8 px-6 py-16">
      <header className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-bg-surface px-3 py-1 text-xs font-medium text-text-secondary">
          <Code2 className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>CodeLearn PWA · Base arquitectónica</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
          Entorno inicial listo
        </h1>
        <p className="max-w-xl text-base text-text-secondary">
          Proyecto configurado con Next.js App Router, TypeScript estricto,
          Tailwind CSS, Serwist PWA, contratos Zod y capa de almacenamiento
          offline en IndexedDB.
        </p>
      </header>

      <section
        aria-label="Módulos configurados"
        className="grid gap-4 sm:grid-cols-3"
      >
        <article className="rounded-xl border border-border-subtle bg-bg-surface p-4">
          <ShieldCheck className="mb-2 h-5 w-5 text-accent" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-text-primary">
            Contratos Zod
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            Esquemas estrictos para packs, lecciones, límites, resultados y
            solicitudes al tutor.
          </p>
        </article>

        <article className="rounded-xl border border-border-subtle bg-bg-surface p-4">
          <Database className="mb-2 h-5 w-5 text-accent" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-text-primary">
            IndexedDB desacoplado
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            Repositorio de borradores, progreso, cola de sincronización y
            preferencias ES/EN.
          </p>
        </article>

        <article className="rounded-xl border border-border-subtle bg-bg-surface p-4">
          <WifiOff className="mb-2 h-5 w-5 text-accent" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-text-primary">
            PWA Offline-First
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            Manifiesto standalone, iconos estándar/maskable y fallback{" "}
            <Link
              href="/offline"
              className="font-medium text-accent underline underline-offset-2"
            >
              /offline
            </Link>
            .
          </p>
        </article>
      </section>
    </main>
  );
}
