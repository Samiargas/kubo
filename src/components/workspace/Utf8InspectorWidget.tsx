"use client";

import { Binary, CheckCircle2, Info, Sparkles, X, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import type { Locale } from "@/lib/contracts";

interface Utf8InspectorWidgetProps {
  locale: Locale;
  widgetConfig?: Record<string, unknown>;
}

interface InspectedCodePoint {
  index: number;
  char: string;
  displayLabel: string;
  decimal: number;
  codePointHex: string;
  utf8HexBytes: string[];
  utf8BinaryBytes: string[];
  byteLength: number;
  inAscii7Bit: boolean;
  isJoinerOrModifier: boolean;
}

const DEFAULT_PRESETS: ReadonlyArray<{
  value: string;
  label: { es: string; en: string };
}> = [
  { value: ",", label: { es: "Coma (,)", en: "Comma (,)" } },
  { value: "Ñ", label: { es: "Letra Ñ", en: "Letter Ñ" } },
  { value: "😀", label: { es: "Emoji 😀", en: "Emoji 😀" } },
  { value: "€", label: { es: "Euro €", en: "Euro €" } },
  { value: "👩‍💻", label: { es: "ZWJ 👩‍💻", en: "ZWJ 👩‍💻" } },
  { value: "👍🏽", label: { es: "Tono 👍🏽", en: "Skin 👍🏽" } },
  { value: "🇲🇽", label: { es: "Bandera 🇲🇽", en: "Flag 🇲🇽" } },
];

function getSpecialCodePointLabel(cp: number, char: string, locale: Locale): string {
  if (cp === 0x200d) {
    return locale === "es" ? "ZWJ (conector)" : "ZWJ (joiner)";
  }
  if (cp === 0x20) {
    return locale === "es" ? "Espacio" : "Space";
  }
  if (cp === 0x0a) {
    return locale === "es" ? "Salto (\\n)" : "Newline (\\n)";
  }
  if (cp === 0x09) {
    return locale === "es" ? "Tab (\\t)" : "Tab (\\t)";
  }
  if (cp >= 0x1f3fb && cp <= 0x1f3ff) {
    return `${char} (${locale === "es" ? "mod. tono" : "skin tone"})`;
  }
  if (cp >= 0x1f1e6 && cp <= 0x1f1ff) {
    return `${char} (${locale === "es" ? "región" : "region"})`;
  }
  return char;
}

function countGraphemes(text: string): number {
  if (!text) return 0;
  if (
    typeof Intl !== "undefined" &&
    "Segmenter" in Intl &&
    typeof Intl.Segmenter === "function"
  ) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    return Array.from(segmenter.segment(text)).length;
  }
  return Array.from(text).length;
}

export function Utf8InspectorWidget({
  locale,
  widgetConfig,
}: Utf8InspectorWidgetProps) {
  const initialSample =
    typeof widgetConfig?.defaultSample === "string" &&
    widgetConfig.defaultSample.length > 0
      ? widgetConfig.defaultSample
      : ",Ñ😀";

  const [sample, setSample] = useState<string>(initialSample);
  const [showBinary, setShowBinary] = useState<boolean>(false);

  const inspection = useMemo(() => {
    const encoder = new TextEncoder();
    const chars = Array.from(sample).slice(0, 12);
    const items: InspectedCodePoint[] = chars.map((ch, index) => {
      const cp = ch.codePointAt(0) ?? 0;
      const bytes = Array.from(encoder.encode(ch));
      const utf8HexBytes = bytes.map((b) =>
        b.toString(16).toUpperCase().padStart(2, "0"),
      );
      const utf8BinaryBytes = bytes.map((b) => b.toString(2).padStart(8, "0"));
      const codePointHex = `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`;
      const isJoinerOrModifier =
        cp === 0x200d ||
        (cp >= 0x1f3fb && cp <= 0x1f3ff) ||
        (cp >= 0xfe00 && cp <= 0xfe0f);

      return {
        index,
        char: ch,
        displayLabel: getSpecialCodePointLabel(cp, ch, locale),
        decimal: cp,
        codePointHex,
        utf8HexBytes,
        utf8BinaryBytes,
        byteLength: bytes.length,
        inAscii7Bit: cp <= 0x7f,
        isJoinerOrModifier,
      };
    });

    const totalUtf8Bytes = items.reduce((acc, item) => acc + item.byteLength, 0);
    const visibleSymbols = countGraphemes(chars.join(""));
    const utf16Units = chars.join("").length;

    return {
      items,
      totalUtf8Bytes,
      visibleSymbols,
      codePointCount: items.length,
      utf16Units,
      isCombinedSequence: items.length > visibleSymbols,
      wasTruncated: Array.from(sample).length > 12,
    };
  }, [sample, locale]);

  return (
    <section
      aria-labelledby="utf8-inspector-title"
      className="rounded-xl border border-border-subtle bg-bg-surface p-3 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3
              id="utf8-inspector-title"
              className="text-sm font-semibold text-text-primary"
            >
              {locale === "es"
                ? "Inspector interactivo UTF-8"
                : "Interactive UTF-8 Inspector"}
            </h3>
            <p className="text-xs text-text-secondary">
              {locale === "es"
                ? "Escribe cualquier carácter o emoji para inspeccionar su código y bytes reales."
                : "Type any character or emoji to inspect its real code point and UTF-8 bytes."}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowBinary((prev) => !prev)}
          aria-pressed={showBinary}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-elevated px-2.5 py-1.5 text-xs font-medium text-text-primary transition-colors hover:border-accent"
        >
          <Binary className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          <span>{showBinary ? "Hex" : locale === "es" ? "Ver bits" : "Show bits"}</span>
        </button>
      </div>

      {/* Input field */}
      <div className="mt-3">
        <label
          htmlFor="utf8-inspector-input"
          className="block text-xs font-medium text-text-secondary"
        >
          {locale === "es"
            ? "Carácter o texto a inspeccionar (máx. 12 puntos de código)"
            : "Character or text to inspect (max. 12 code points)"}
        </label>
        <div className="mt-1.5 flex items-center gap-2">
          <input
            id="utf8-inspector-input"
            type="text"
            value={sample}
            onChange={(e) => setSample(e.target.value)}
            placeholder={locale === "es" ? "Ej.: , Ñ 😀 € 👩‍💻" : "e.g. , Ñ 😀 € 👩‍💻"}
            aria-describedby="utf8-inspector-summary"
            className="min-w-0 flex-1 rounded-lg border border-border-subtle bg-bg-primary px-3 py-2 font-mono text-base text-text-primary placeholder:text-text-secondary/70 focus:border-accent"
          />
          {sample.length > 0 && (
            <button
              type="button"
              onClick={() => setSample("")}
              aria-label={locale === "es" ? "Limpiar texto" : "Clear input"}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated text-text-secondary transition-colors hover:text-text-primary"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Quick preset chips */}
      <div
        className="mt-2.5 flex flex-wrap gap-1.5"
        role="group"
        aria-label={
          locale === "es" ? "Ejemplos rápidos de caracteres" : "Quick character presets"
        }
      >
        {DEFAULT_PRESETS.map((preset) => {
          const active = sample === preset.value;
          return (
            <button
              key={preset.value}
              type="button"
              onClick={() => setSample(preset.value)}
              aria-pressed={active}
              className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                active
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-border-subtle bg-bg-elevated text-text-primary hover:border-accent"
              }`}
            >
              {preset.label[locale]}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setSample(initialSample)}
          className="rounded-full border border-border-subtle bg-bg-primary px-2.5 py-1 text-xs font-medium text-text-secondary transition-colors hover:border-accent hover:text-text-primary"
        >
          {initialSample}
        </button>
      </div>

      {/* Live summary strip */}
      <div
        id="utf8-inspector-summary"
        aria-live="polite"
        className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-bg-elevated p-2.5 text-xs sm:grid-cols-4"
      >
        <div>
          <span className="block text-[11px] text-text-secondary">
            {locale === "es" ? "Símbolos visibles" : "Visible symbols"}
          </span>
          <span className="font-mono font-semibold text-text-primary">
            {inspection.visibleSymbols}
          </span>
        </div>
        <div>
          <span className="block text-[11px] text-text-secondary">
            {locale === "es" ? "Puntos de código" : "Code points"}
          </span>
          <span className="font-mono font-semibold text-text-primary">
            {inspection.codePointCount}
          </span>
        </div>
        <div>
          <span className="block text-[11px] text-text-secondary">
            {locale === "es" ? "Bytes UTF-8" : "UTF-8 bytes"}
          </span>
          <span className="font-mono font-semibold text-accent">
            {inspection.totalUtf8Bytes} B
          </span>
        </div>
        <div>
          <span className="block text-[11px] text-text-secondary">
            JS <code className="font-mono">.length</code>
          </span>
          <span className="font-mono font-semibold text-text-primary">
            {inspection.utf16Units}
          </span>
        </div>
      </div>

      {inspection.isCombinedSequence && (
        <div
          role="note"
          className="mt-2.5 flex items-start gap-2 rounded-lg border border-accent/30 bg-accent/5 p-2.5 text-xs text-text-primary"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          <p className="leading-relaxed">
            {locale === "es"
              ? `Secuencia combinada detectada: ${inspection.visibleSymbols} símbolo(s) visible(s) formados por ${inspection.codePointCount} puntos de código Unicode.`
              : `Combined sequence detected: ${inspection.visibleSymbols} visible symbol(s) composed of ${inspection.codePointCount} Unicode code points.`}
          </p>
        </div>
      )}

      {inspection.wasTruncated && (
        <p className="mt-2 text-xs text-status-warning">
          {locale === "es"
            ? "Mostrando los primeros 12 puntos de código."
            : "Showing the first 12 code points."}
        </p>
      )}

      {/* Per-code-point inspection cards */}
      {inspection.items.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-border-subtle p-4 text-center text-xs text-text-secondary">
          {locale === "es"
            ? "Escribe un carácter arriba o elige un ejemplo rápido para inspeccionarlo."
            : "Type a character above or pick a quick example to inspect it."}
        </p>
      ) : (
        <ul
          className="mt-3 space-y-2.5"
          aria-label={
            locale === "es"
              ? "Detalle por punto de código Unicode"
              : "Unicode code point breakdown"
          }
        >
          {inspection.items.map((item) => (
            <li
              key={`${item.index}-${item.codePointHex}`}
              className="rounded-lg border border-border-subtle bg-bg-primary p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-border-subtle bg-bg-surface px-2 text-lg font-semibold text-text-primary"
                    aria-label={item.displayLabel}
                  >
                    {item.isJoinerOrModifier ? (
                      <span className="font-mono text-xs">{item.displayLabel}</span>
                    ) : (
                      item.displayLabel
                    )}
                  </span>
                  <div>
                    <div className="font-mono text-sm font-bold text-text-primary">
                      {item.codePointHex}
                    </div>
                    <div className="text-xs text-text-secondary">
                      {locale === "es" ? "Decimal:" : "Decimal:"}{" "}
                      <span className="font-mono font-medium text-text-primary">
                        {item.decimal}
                      </span>
                    </div>
                  </div>
                </div>

                {/* ASCII 7-bit badge */}
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
                    item.inAscii7Bit
                      ? "bg-status-success/15 text-status-success"
                      : "bg-status-warning/15 text-status-warning"
                  }`}
                >
                  {item.inAscii7Bit ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {item.inAscii7Bit
                      ? locale === "es"
                        ? "ASCII 7 bits (≤ 127)"
                        : "7-bit ASCII (≤ 127)"
                      : locale === "es"
                        ? "No ASCII (> 127)"
                        : "Non-ASCII (> 127)"}
                  </span>
                </span>
              </div>

              {/* UTF-8 bytes & byte length */}
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-text-secondary">UTF-8:</span>
                  {item.utf8HexBytes.map((hexByte, byteIdx) => (
                    <span
                      key={`${item.index}-b-${byteIdx}`}
                      className="inline-flex flex-col items-center rounded border border-border-subtle bg-bg-surface px-2 py-0.5 font-mono text-xs font-semibold text-accent"
                    >
                      <span>{hexByte}</span>
                      {showBinary && (
                        <span className="text-[10px] font-normal text-text-secondary">
                          {item.utf8BinaryBytes[byteIdx]}
                        </span>
                      )}
                    </span>
                  ))}
                </div>

                <span className="rounded bg-bg-elevated px-2 py-0.5 font-mono text-xs font-medium text-text-primary">
                  {item.byteLength}{" "}
                  {item.byteLength === 1
                    ? "byte"
                    : "bytes"}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
