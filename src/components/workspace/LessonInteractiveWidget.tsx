"use client";

import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ListOrdered,
  Puzzle,
  RotateCcw,
  StepForward,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import type {
  InteractiveWidget,
  Locale,
  LocalizedText,
} from "@/lib/contracts";
import { Utf8InspectorWidget } from "./Utf8InspectorWidget";

interface LessonInteractiveWidgetProps {
  kind: InteractiveWidget;
  locale: Locale;
  widgetConfig?: Record<string, unknown>;
}

function readLocalized(value: unknown, locale: Locale, fallback: string): string {
  if (
    value &&
    typeof value === "object" &&
    "es" in value &&
    "en" in value &&
    typeof (value as LocalizedText).es === "string" &&
    typeof (value as LocalizedText).en === "string"
  ) {
    return (value as LocalizedText)[locale];
  }
  return fallback;
}

interface StepItem {
  step: number;
  label: LocalizedText;
  state: Record<string, unknown>;
}

function StepperVisualizerWidget({
  locale,
  widgetConfig,
}: {
  locale: Locale;
  widgetConfig?: Record<string, unknown>;
}) {
  const rawSteps = Array.isArray(widgetConfig?.steps)
    ? (widgetConfig.steps as StepItem[])
    : [];
  const [currentIdx, setCurrentIdx] = useState(0);

  if (rawSteps.length === 0) return null;

  const currentStep = rawSteps[currentIdx] ?? rawSteps[0];
  if (!currentStep) return null;

  const title = readLocalized(
    widgetConfig?.title,
    locale,
    locale === "es" ? "Visualizador paso a paso" : "Step-by-step visualizer",
  );

  return (
    <section
      aria-label={title}
      className="rounded-xl border border-border-subtle bg-bg-surface p-3 sm:p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <StepForward className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          <h3 className="truncate text-sm font-semibold text-text-primary">{title}</h3>
        </div>
        <span className="shrink-0 rounded-full bg-bg-elevated px-2.5 py-0.5 font-mono text-xs text-text-secondary">
          {currentIdx + 1} / {rawSteps.length}
        </span>
      </div>

      <div
        aria-live="polite"
        className="mt-3 rounded-lg border border-border-subtle bg-bg-primary p-3"
      >
        <p className="text-xs font-semibold text-accent">
          {readLocalized(currentStep.label, locale, `Paso ${currentStep.step}`)}
        </p>
        <dl className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {Object.entries(currentStep.state).map(([key, val]) => (
            <div
              key={key}
              className="flex items-center justify-between gap-2 rounded bg-bg-surface px-2.5 py-1.5 text-xs border border-border-subtle"
            >
              <dt className="font-mono text-text-secondary">{key}</dt>
              <dd className="font-mono font-semibold text-text-primary">
                {String(val)}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            disabled={currentIdx === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-bg-elevated px-2.5 py-1.5 text-xs font-medium text-text-primary disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{locale === "es" ? "Anterior" : "Prev"}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setCurrentIdx((i) => Math.min(rawSteps.length - 1, i + 1))
            }
            disabled={currentIdx === rawSteps.length - 1}
            className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1.5 text-xs font-medium text-accent-foreground disabled:opacity-40"
          >
            <span>{locale === "es" ? "Siguiente" : "Next"}</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCurrentIdx(0)}
          className="inline-flex items-center gap-1 rounded-lg border border-border-subtle px-2.5 py-1.5 text-xs text-text-secondary hover:text-text-primary"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{locale === "es" ? "Reiniciar" : "Reset"}</span>
        </button>
      </div>
    </section>
  );
}

interface BlankSpec {
  id: string;
  expected: string;
  options: string[];
}

function FillTheBlankWidget({
  locale,
  widgetConfig,
}: {
  locale: Locale;
  widgetConfig?: Record<string, unknown>;
}) {
  const blanks = Array.isArray(widgetConfig?.blanks)
    ? (widgetConfig.blanks as BlankSpec[])
    : [];
  const template =
    typeof widgetConfig?.template === "string" ? widgetConfig.template : "";
  const prompt = readLocalized(
    widgetConfig?.prompt,
    locale,
    locale === "es" ? "Completa los espacios" : "Fill in the blanks",
  );

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);

  if (blanks.length === 0) return null;

  const allCorrect =
    blanks.length > 0 && blanks.every((b) => answers[b.id] === b.expected);

  const previewLines = template.split("\n").map((line) => {
    let rendered = line;
    for (const b of blanks) {
      const val = answers[b.id] ?? `[ #${b.id} ]`;
      rendered = rendered.replace(`___${b.id}___`, val);
    }
    return rendered;
  });

  return (
    <section
      aria-label={prompt}
      className="rounded-xl border border-border-subtle bg-bg-surface p-3 sm:p-4"
    >
      <div className="flex items-center gap-2">
        <Puzzle className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
        <h3 className="text-sm font-semibold text-text-primary">{prompt}</h3>
      </div>

      <pre className="mt-3 overflow-x-auto rounded-lg border border-border-subtle bg-bg-primary p-3 font-mono text-xs leading-relaxed text-text-primary">
        {previewLines.join("\n")}
      </pre>

      <div className="mt-3 space-y-2">
        {blanks.map((blank) => {
          const selected = answers[blank.id];
          const isCorrect = selected === blank.expected;
          return (
            <div
              key={blank.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-primary px-3 py-2"
            >
              <span className="font-mono text-xs font-medium text-text-secondary">
                {locale === "es" ? `Espacio #${blank.id}` : `Blank #${blank.id}`}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {blank.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={selected === opt}
                    onClick={() => {
                      setAnswers((prev) => ({ ...prev, [blank.id]: opt }));
                      setChecked(false);
                    }}
                    className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                      selected === opt
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-border-subtle bg-bg-surface text-text-primary hover:border-accent"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {checked && (
                <span className="text-xs" aria-live="polite">
                  {isCorrect ? (
                    <CheckCircle2
                      className="h-4 w-4 text-status-success"
                      aria-label={locale === "es" ? "Correcto" : "Correct"}
                    />
                  ) : (
                    <XCircle
                      className="h-4 w-4 text-status-error"
                      aria-label={locale === "es" ? "Incorrecto" : "Incorrect"}
                    />
                  )}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setChecked(true)}
          className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground"
        >
          {locale === "es" ? "Comprobar" : "Check"}
        </button>

        {checked && (
          <span
            aria-live="polite"
            className={`text-xs font-medium ${
              allCorrect ? "text-status-success" : "text-status-error"
            }`}
          >
            {allCorrect
              ? locale === "es"
                ? "¡Excelente! Todas las condiciones son correctas."
                : "Great! All conditions are correct."
              : locale === "es"
                ? "Revisa los operadores marcados e intenta de nuevo."
                : "Review the marked operators and try again."}
          </span>
        )}
      </div>
    </section>
  );
}

interface OrderBlock {
  id: string;
  order: number;
  label: LocalizedText;
}

function CodeOrderingWidget({
  locale,
  widgetConfig,
}: {
  locale: Locale;
  widgetConfig?: Record<string, unknown>;
}) {
  const initialBlocks = Array.isArray(widgetConfig?.blocks)
    ? ([...(widgetConfig.blocks as OrderBlock[])].reverse())
    : [];
  const [blocks, setBlocks] = useState<OrderBlock[]>(initialBlocks);
  const [checked, setChecked] = useState(false);

  if (blocks.length === 0) return null;

  const prompt = readLocalized(
    widgetConfig?.prompt,
    locale,
    locale === "es" ? "Ordena los bloques" : "Order the blocks",
  );

  const moveBlock = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= blocks.length) return;
    setBlocks((prev) => {
      const next = [...prev];
      const currentItem = next[index];
      const targetItem = next[target];
      if (!currentItem || !targetItem) return prev;
      next[index] = targetItem;
      next[target] = currentItem;
      return next;
    });
    setChecked(false);
  };

  const isCorrect = blocks.every((block, idx) => block.order === idx + 1);

  return (
    <section
      aria-label={prompt}
      className="rounded-xl border border-border-subtle bg-bg-surface p-3 sm:p-4"
    >
      <div className="flex items-center gap-2">
        <ListOrdered className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
        <h3 className="text-sm font-semibold text-text-primary">{prompt}</h3>
      </div>

      <ol className="mt-3 space-y-2">
        {blocks.map((block, idx) => {
          const rightSpot = checked && block.order === idx + 1;
          return (
            <li
              key={block.id}
              className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 text-xs ${
                checked
                  ? rightSpot
                    ? "border-status-success/50 bg-status-success/5"
                    : "border-status-error/50 bg-status-error/5"
                  : "border-border-subtle bg-bg-primary"
              }`}
            >
              <span className="leading-snug text-text-primary">
                <span className="mr-2 font-mono font-bold text-accent">
                  {idx + 1}.
                </span>
                {readLocalized(block.label, locale, block.id)}
              </span>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveBlock(idx, -1)}
                  disabled={idx === 0}
                  aria-label={
                    locale === "es" ? "Subir bloque" : "Move block up"
                  }
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-subtle bg-bg-surface text-text-primary disabled:opacity-40"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => moveBlock(idx, 1)}
                  disabled={idx === blocks.length - 1}
                  aria-label={
                    locale === "es" ? "Bajar bloque" : "Move block down"
                  }
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-subtle bg-bg-surface text-text-primary disabled:opacity-40"
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setChecked(true)}
          className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground"
        >
          {locale === "es" ? "Comprobar orden" : "Check order"}
        </button>

        {checked && (
          <span
            aria-live="polite"
            className={`text-xs font-medium ${
              isCorrect ? "text-status-success" : "text-status-error"
            }`}
          >
            {isCorrect
              ? locale === "es"
                ? "¡Orden correcto!"
                : "Correct order!"
              : locale === "es"
                ? "Algunos bloques aún están fuera de orden."
                : "Some blocks are still out of order."}
          </span>
        )}
      </div>
    </section>
  );
}

export function LessonInteractiveWidget({
  kind,
  locale,
  widgetConfig,
}: LessonInteractiveWidgetProps) {
  switch (kind) {
    case "utf8_inspector":
      return <Utf8InspectorWidget locale={locale} widgetConfig={widgetConfig} />;
    case "stepper_visualizer":
      return (
        <StepperVisualizerWidget locale={locale} widgetConfig={widgetConfig} />
      );
    case "fill_the_blank":
      return <FillTheBlankWidget locale={locale} widgetConfig={widgetConfig} />;
    case "code_ordering":
      return <CodeOrderingWidget locale={locale} widgetConfig={widgetConfig} />;
  }
}
