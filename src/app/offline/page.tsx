import type { Metadata } from "next";
import { Home, WifiOff } from "lucide-react";
import Link from "next/link";
import { OfflineRetryButton } from "./OfflineRetryButton";

export const metadata: Metadata = {
  title: "Sin conexión",
  description: "Modo sin conexión de Kubo — Código que encaja.",
};

export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center px-6 text-center">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-border-subtle bg-bg-surface text-accent">
        <WifiOff className="h-8 w-8" aria-hidden="true" />
      </div>

      <h1 className="text-2xl font-bold tracking-tight text-text-primary">
        Estás sin conexión
      </h1>
      <p className="mt-2 text-sm text-text-secondary">
        No se pudo cargar esta página porque no hay conexión a internet. Tu
        progreso local y tus borradores permanecen seguros en el dispositivo y
        se sincronizarán cuando vuelvas a estar en línea.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <OfflineRetryButton />
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-border-subtle bg-bg-surface px-4 py-2.5 text-sm font-medium text-text-primary transition-colors hover:bg-bg-elevated"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          <span>Volver al inicio</span>
        </Link>
      </div>
    </main>
  );
}
