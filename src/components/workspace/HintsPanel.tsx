"use client";

import { Lightbulb, Lock, RotateCcw, Unlock } from "lucide-react";
import { useState } from "react";
import type { Locale, ProgressiveHint } from "@/lib/contracts";
import { MarkdownContent } from "./MarkdownContent";

interface HintsPanelProps {
  hints: readonly ProgressiveHint[];
  locale: Locale;
}

export function HintsPanel({ hints, locale }: HintsPanelProps) {
  const [unlockedCount, setUnlockedCount] = useState<number>(0);

  const orderedHints = [...hints].sort((a, b) => a.level - b.level);
  const total = orderedHints.length;
  const nextLevel = unlockedCount + 1;
  const canUnlockMore = unlockedCount < total;

  return (
    <section
      aria-labelledby="hints-panel-heading"
      className="rounded-xl border border-border-subtle bg-bg-surface p-3 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Lightbulb
            className="h-4 w-4 shrink-0 text-status-warning"
            aria-hidden="true"
          />
          <h3
            id="hints-panel-heading"
            className="text-sm font-semibold text-text-primary"
          >
            {locale === "es" ? "Pistas progresivas" : "Progressive hints"}
          </h3>
          <span className="rounded-full bg-bg-elevated px-2 py-0.5 font-mono text-xs text-text-secondary">
            {unlockedCount}/{total}
          </span>
        </div>

        {unlockedCount > 0 && (
          <button
            type="button"
            onClick={() => setUnlockedCount(0)}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>{locale === "es" ? "Ocultar" : "Hide"}</span>
          </button>
        )}
      </div>

      <p className="mt-1.5 text-xs text-text-secondary">
        {locale === "es"
          ? "Desbloquea una pista a la vez si te atascas. Cada nivel da más detalle."
          : "Unlock one hint at a time when stuck. Each level reveals more detail."}
      </p>

      <ol className="mt-3 space-y-2" aria-live="polite">
        {orderedHints.map((hint, idx) => {
          const isUnlocked = idx < unlockedCount;
          const isNext = idx === unlockedCount;

          return (
            <li
              key={hint.level}
              className={`rounded-lg border p-3 transition-colors ${
                isUnlocked
                  ? "border-status-warning/40 bg-status-warning/5"
                  : "border-border-subtle bg-bg-primary"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-primary">
                  {isUnlocked ? (
                    <Unlock
                      className="h-3.5 w-3.5 text-status-warning"
                      aria-hidden="true"
                    />
                  ) : (
                    <Lock
                      className="h-3.5 w-3.5 text-text-secondary"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {locale === "es"
                      ? `Pista ${hint.level} de ${total}`
                      : `Hint ${hint.level} of ${total}`}
                  </span>
                </span>

                {!isUnlocked && (
                  <span className="text-[11px] text-text-secondary">
                    {isNext
                      ? locale === "es"
                        ? "Disponible"
                        : "Ready"
                      : locale === "es"
                        ? `Requiere pista ${hint.level - 1}`
                        : `Requires hint ${hint.level - 1}`}
                  </span>
                )}
              </div>

              {isUnlocked ? (
                <MarkdownContent
                  content={hint.text[locale]}
                  className="mt-2 text-xs text-text-primary"
                />
              ) : (
                <p className="mt-1.5 text-xs italic text-text-secondary">
                  {isNext
                    ? locale === "es"
                      ? "Pulsa el botón inferior para revelar esta pista."
                      : "Use the button below to reveal this hint."
                    : locale === "es"
                      ? "Bloqueada hasta desbloquear la pista anterior."
                      : "Locked until you unlock the previous hint."}
                </p>
              )}
            </li>
          );
        })}
      </ol>

      {canUnlockMore && (
        <button
          type="button"
          onClick={() => setUnlockedCount((prev) => Math.min(total, prev + 1))}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border-subtle bg-bg-elevated px-3 py-2 text-xs font-semibold text-text-primary transition-colors hover:border-accent hover:text-accent"
        >
          <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {locale === "es"
              ? `Desbloquear pista ${nextLevel} de ${total}`
              : `Unlock hint ${nextLevel} of ${total}`}
          </span>
        </button>
      )}
    </section>
  );
}
