import type { Locale } from "@/lib/contracts";

const MAX_SPEECH_TOTAL_CHARS = 20_000;

/**
 * Cleans Markdown into natural spoken text while preserving paragraph breaks
 * so long lessons and modules can be split cleanly into sequential audio chunks.
 */
export function stripMarkdownForSpeech(input: string, locale: Locale): string {
  const codeFallback =
    locale === "en"
      ? "\nCode block omitted.\n"
      : "\nBloque de código omitido.\n";

  const paragraphs = input
    .replace(/\r\n?/g, "\n")
    .replace(/```[\s\S]*?```/g, codeFallback)
    .split(/\n{2,}/)
    .map((paragraph) =>
      paragraph
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/https?:\/\/\S+/g, "")
        .replace(/[#>*_~|]+/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter((paragraph) => paragraph.length > 0);

  const cleaned = paragraphs.join("\n\n");
  if (cleaned.length <= MAX_SPEECH_TOTAL_CHARS) {
    return cleaned;
  }

  const sliced = cleaned.slice(0, MAX_SPEECH_TOTAL_CHARS);
  const lastPeriod = Math.max(
    sliced.lastIndexOf(". "),
    sliced.lastIndexOf("! "),
    sliced.lastIndexOf("? "),
    sliced.lastIndexOf("\n\n"),
  );
  return (lastPeriod > MAX_SPEECH_TOTAL_CHARS - 2000
    ? sliced.slice(0, lastPeriod + 1)
    : sliced
  ).trim();
}

function splitLongSentenceByWords(sentence: string, maxLen: number): string[] {
  const words = sentence.split(/\s+/).filter(Boolean);
  const parts: string[] = [];
  let current = "";

  for (const word of words) {
    if (!current) {
      if (word.length <= maxLen) {
        current = word;
      } else {
        for (let i = 0; i < word.length; i += maxLen) {
          parts.push(word.slice(i, i + maxLen));
        }
      }
      continue;
    }

    if (current.length + 1 + word.length <= maxLen) {
      current = `${current} ${word}`;
    } else {
      parts.push(current);
      if (word.length <= maxLen) {
        current = word;
      } else {
        current = "";
        for (let i = 0; i < word.length; i += maxLen) {
          parts.push(word.slice(i, i + maxLen));
        }
      }
    }
  }

  if (current) {
    parts.push(current);
  }
  return parts;
}

/**
 * Splits spoken text into ordered chunks <= `maxChunkChars`, preferring
 * paragraph and sentence boundaries so playback flows naturally without cutoffs.
 */
export function splitSpeechChunks(
  text: string,
  maxChunkChars: number,
): string[] {
  const limit = Math.max(40, Math.floor(maxChunkChars));
  const trimmed = text.trim();
  if (!trimmed) return [];

  const paragraphs = trimmed
    .split(/\n+/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const units: string[] = [];
  for (const paragraph of paragraphs) {
    if (paragraph.length <= limit) {
      units.push(paragraph);
      continue;
    }

    const sentences = paragraph
      .split(/(?<=[.!?…])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const sentence of sentences) {
      if (sentence.length <= limit) {
        units.push(sentence);
      } else {
        units.push(...splitLongSentenceByWords(sentence, limit));
      }
    }
  }

  const chunks: string[] = [];
  let buffer = "";

  for (const unit of units) {
    if (!buffer) {
      buffer = unit;
      continue;
    }
    if (buffer.length + 1 + unit.length <= limit) {
      buffer = `${buffer} ${unit}`;
    } else {
      chunks.push(buffer);
      buffer = unit;
    }
  }

  if (buffer) {
    chunks.push(buffer);
  }
  return chunks;
}
