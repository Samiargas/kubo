"use client";

import React from "react";

interface MarkdownContentProps {
  content: string;
  className?: string;
}

/**
 * Renders inline bold (`**text**`) and inline code (`` `code` ``) safely as
 * React nodes without using `dangerouslySetInnerHTML`.
 */
function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      tokens.push(
        <strong key={`b-${keyIdx++}`} className="font-semibold text-text-primary">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      tokens.push(
        <code
          key={`c-${keyIdx++}`}
          className="rounded bg-bg-elevated px-1.5 py-0.5 font-mono text-[0.875em] text-text-primary break-words"
        >
          {token.slice(1, -1)}
        </code>,
      );
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

export function MarkdownContent({ content, className }: MarkdownContentProps) {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i] ?? "";
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith("### ")) {
      blocks.push(
        <h3
          key={`h3-${i}`}
          className="mt-4 text-sm font-semibold tracking-tight text-text-primary first:mt-0"
        >
          {renderInline(trimmed.slice(4))}
        </h3>,
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith("## ")) {
      blocks.push(
        <h2
          key={`h2-${i}`}
          className="mt-4 text-base font-semibold tracking-tight text-text-primary first:mt-0"
        >
          {renderInline(trimmed.slice(3))}
        </h2>,
      );
      i += 1;
      continue;
    }

    // Unordered list
    if (trimmed.startsWith("- ")) {
      const items: React.ReactNode[] = [];
      const startIdx = i;
      while (i < lines.length) {
        const current = (lines[i] ?? "").trim();
        if (!current.startsWith("- ")) break;
        items.push(
          <li key={`ul-${i}`} className="leading-relaxed">
            {renderInline(current.slice(2))}
          </li>,
        );
        i += 1;
      }
      blocks.push(
        <ul
          key={`list-ul-${startIdx}`}
          className="my-2 list-disc space-y-1.5 pl-5 text-sm text-text-secondary"
        >
          {items}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: React.ReactNode[] = [];
      const startIdx = i;
      while (i < lines.length) {
        const current = (lines[i] ?? "").trim();
        const match = current.match(/^\d+\.\s+(.*)$/);
        if (!match) break;
        const itemText = match[1] ?? "";
        items.push(
          <li key={`ol-${i}`} className="leading-relaxed">
            {renderInline(itemText)}
          </li>,
        );
        i += 1;
      }
      blocks.push(
        <ol
          key={`list-ol-${startIdx}`}
          className="my-2 list-decimal space-y-1.5 pl-5 text-sm text-text-secondary"
        >
          {items}
        </ol>,
      );
      continue;
    }

    // Paragraph (join consecutive non-special lines)
    const paragraphLines: string[] = [];
    const startIdx = i;
    while (i < lines.length) {
      const current = (lines[i] ?? "").trim();
      if (
        !current ||
        current.startsWith("## ") ||
        current.startsWith("### ") ||
        current.startsWith("- ") ||
        /^\d+\.\s+/.test(current)
      ) {
        break;
      }
      paragraphLines.push(current);
      i += 1;
    }

    blocks.push(
      <p
        key={`p-${startIdx}`}
        className="my-2 text-sm leading-relaxed text-text-secondary first:mt-0 last:mb-0"
      >
        {renderInline(paragraphLines.join(" "))}
      </p>,
    );
  }

  return <div className={className}>{blocks}</div>;
}
