import React from "react";

export function CodeEditorSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Cargando editor de código"
      className="flex h-full min-h-[220px] flex-col gap-2.5 bg-bg-surface p-4"
    >
      <div className="flex items-center justify-between">
        <div className="h-4 w-28 animate-pulse rounded bg-bg-elevated" />
        <div className="h-4 w-20 animate-pulse rounded bg-bg-elevated" />
      </div>
      <div className="space-y-2 pt-2">
        <div className="h-3.5 w-3/4 animate-pulse rounded bg-bg-elevated" />
        <div className="h-3.5 w-5/6 animate-pulse rounded bg-bg-elevated" />
        <div className="h-3.5 w-2/3 animate-pulse rounded bg-bg-elevated" />
        <div className="h-3.5 w-4/5 animate-pulse rounded bg-bg-elevated" />
        <div className="h-3.5 w-1/2 animate-pulse rounded bg-bg-elevated" />
      </div>
      <span className="sr-only">Cargando editor CodeMirror...</span>
    </div>
  );
}

export function InteractiveWidgetSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Cargando widget interactivo"
      className="rounded-xl border border-border-subtle bg-bg-surface p-4"
    >
      <div className="h-4 w-44 animate-pulse rounded bg-bg-elevated" />
      <div className="mt-3 h-10 w-full animate-pulse rounded-lg bg-bg-elevated" />
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="h-12 animate-pulse rounded-lg bg-bg-elevated" />
        <div className="h-12 animate-pulse rounded-lg bg-bg-elevated" />
        <div className="h-12 animate-pulse rounded-lg bg-bg-elevated" />
        <div className="h-12 animate-pulse rounded-lg bg-bg-elevated" />
      </div>
      <span className="sr-only">Cargando widget interactivo...</span>
    </div>
  );
}

export function OutputPanelSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Ejecutando pruebas"
      className="space-y-2.5 p-3"
    >
      <div className="h-9 w-full animate-pulse rounded-lg bg-bg-elevated" />
      <div className="h-12 w-full animate-pulse rounded-lg bg-bg-elevated" />
      <div className="h-12 w-full animate-pulse rounded-lg bg-bg-elevated" />
      <span className="sr-only">Ejecutando código y evaluando pruebas...</span>
    </div>
  );
}

export function WorkspacePageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Cargando espacio de aprendizaje"
      className="flex min-h-dvh flex-col bg-bg-primary"
    >
      {/* Header skeleton */}
      <div className="flex h-14 items-center justify-between border-b border-border-subtle bg-bg-surface px-4">
        <div className="flex items-center gap-3">
          <div className="h-6 w-6 animate-pulse rounded bg-bg-elevated" />
          <div className="h-4 w-40 animate-pulse rounded bg-bg-elevated" />
        </div>
        <div className="h-9 w-24 animate-pulse rounded-lg bg-bg-elevated" />
      </div>

      {/* Responsive body skeleton */}
      <div className="grid flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="h-7 w-3/4 animate-pulse rounded bg-bg-elevated" />
          <div className="space-y-2">
            <div className="h-4 w-full animate-pulse rounded bg-bg-elevated" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-bg-elevated" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-bg-elevated" />
          </div>
          <InteractiveWidgetSkeleton />
        </div>

        <div className="flex flex-col gap-4 lg:col-span-7">
          <div className="flex-1 overflow-hidden rounded-xl border border-border-subtle bg-bg-surface">
            <CodeEditorSkeleton />
          </div>
          <div className="h-52 overflow-hidden rounded-xl border border-border-subtle bg-bg-surface">
            <OutputPanelSkeleton />
          </div>
        </div>
      </div>
      <span className="sr-only">Cargando lección y entorno de práctica...</span>
    </div>
  );
}
