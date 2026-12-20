"use client";

import { Undo2 } from "lucide-react";
import type { Locale } from "@/lib/contracts";

interface MobileSymbolBarProps {
  locale: Locale;
  disabled?: boolean;
  keyboardOffsetPx?: number;
  onInsertPair: (open: string, close: string) => void;
  onInsertText: (text: string) => void;
  onInsertIndent: () => void;
  onUndo: () => void;
}

type SymbolButton =
  | {
      kind: "pair";
      label: string;
      open: string;
      close: string;
      ariaEs: string;
      ariaEn: string;
    }
  | {
      kind: "text";
      label: string;
      value: string;
      ariaEs: string;
      ariaEn: string;
    }
  | {
      kind: "tab";
      label: string;
      ariaEs: string;
      ariaEn: string;
    }
  | {
      kind: "undo";
      labelEs: string;
      labelEn: string;
      ariaEs: string;
      ariaEn: string;
    };

const SYMBOL_KEYS: readonly SymbolButton[] = [
  {
    kind: "pair",
    label: "( )",
    open: "(",
    close: ")",
    ariaEs: "Insertar paréntesis ( )",
    ariaEn: "Insert parentheses ( )",
  },
  {
    kind: "pair",
    label: "{ }",
    open: "{",
    close: "}",
    ariaEs: "Insertar llaves { }",
    ariaEn: "Insert curly braces { }",
  },
  {
    kind: "pair",
    label: "[ ]",
    open: "[",
    close: "]",
    ariaEs: "Insertar corchetes [ ]",
    ariaEn: "Insert square brackets [ ]",
  },
  {
    kind: "pair",
    label: "< >",
    open: "<",
    close: ">",
    ariaEs: "Insertar signos menor y mayor < >",
    ariaEn: "Insert angle brackets < >",
  },
  {
    kind: "text",
    label: "=",
    value: "=",
    ariaEs: "Insertar signo igual =",
    ariaEn: "Insert equals sign =",
  },
  {
    kind: "text",
    label: ":",
    value: ":",
    ariaEs: "Insertar dos puntos :",
    ariaEn: "Insert colon :",
  },
  {
    kind: "text",
    label: ";",
    value: ";",
    ariaEs: "Insertar punto y coma ;",
    ariaEn: "Insert semicolon ;",
  },
  {
    kind: "text",
    label: '"',
    value: '"',
    ariaEs: "Insertar comillas dobles",
    ariaEn: "Insert double quote",
  },
  {
    kind: "text",
    label: "'",
    value: "'",
    ariaEs: "Insertar comilla simple",
    ariaEn: "Insert single quote",
  },
  {
    kind: "text",
    label: "_",
    value: "_",
    ariaEs: "Insertar guion bajo _",
    ariaEn: "Insert underscore _",
  },
  {
    kind: "tab",
    label: "Tab",
    ariaEs: "Insertar sangría Tab",
    ariaEn: "Insert Tab indent",
  },
  {
    kind: "undo",
    labelEs: "Deshacer",
    labelEn: "Undo",
    ariaEs: "Deshacer último cambio",
    ariaEn: "Undo last edit",
  },
];

export function MobileSymbolBar({
  locale,
  disabled = false,
  keyboardOffsetPx = 0,
  onInsertPair,
  onInsertText,
  onInsertIndent,
  onUndo,
}: MobileSymbolBarProps) {
  // Position above fixed bottom nav (56px) or lifted above virtual keyboard when open
  const bottomStyle =
    keyboardOffsetPx > 0
      ? { bottom: `${keyboardOffsetPx}px` }
      : { bottom: "calc(3.5rem + env(safe-area-inset-bottom, 0px))" };

  return (
    <div
      role="toolbar"
      aria-label={
        locale === "es"
          ? "Barra rápida de símbolos para código"
          : "Quick code symbols toolbar"
      }
      style={bottomStyle}
      className="fixed inset-x-0 z-30 border-t border-border-subtle bg-bg-surface/95 px-2 py-1.5 shadow-sm backdrop-blur lg:hidden"
    >
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
        {SYMBOL_KEYS.map((item) => {
          const ariaLabel = locale === "es" ? item.ariaEs : item.ariaEn;

          const handlePress = () => {
            if (disabled) return;
            switch (item.kind) {
              case "pair":
                onInsertPair(item.open, item.close);
                break;
              case "text":
                onInsertText(item.value);
                break;
              case "tab":
                onInsertIndent();
                break;
              case "undo":
                onUndo();
                break;
            }
          };

          const keyId =
            item.kind === "undo" ? "undo" : item.kind === "tab" ? "tab" : item.label;

          return (
            <button
              key={keyId}
              type="button"
              disabled={disabled}
              aria-label={ariaLabel}
              onMouseDown={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                // Keep soft keyboard / editor focus active on touch devices
                if (e.pointerType !== "mouse") {
                  e.preventDefault();
                }
              }}
              onClick={handlePress}
              className={`inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1 rounded-lg border px-2.5 font-mono text-xs font-semibold transition-colors active:scale-95 disabled:opacity-40 ${
                item.kind === "undo"
                  ? "border-accent/40 bg-accent/10 text-accent"
                  : "border-border-subtle bg-bg-elevated text-text-primary hover:border-accent"
              }`}
            >
              {item.kind === "undo" ? (
                <>
                  <Undo2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="font-sans">
                    {locale === "es" ? item.labelEs : item.labelEn}
                  </span>
                </>
              ) : (
                <span>{item.label}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
