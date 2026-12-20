import type { TestCase, TestCaseResult } from "@/lib/contracts";

const utf8Encoder = new TextEncoder();

export type OutputStreamName = "stdout" | "stderr";

export interface SourceSizeCheckResult {
  valid: boolean;
  byteSize: number;
  maxBytes: number;
  maxKb: number;
  message?: string;
}

export interface OutputTruncationResult {
  output: string;
  truncated: boolean;
  originalBytes: number;
  finalBytes: number;
  maxBytes: number;
}

export function getUtf8ByteLength(text: string): number {
  return utf8Encoder.encode(text).byteLength;
}

export function validateSourceSize(
  code: string,
  sourceMaxKb: number,
): SourceSizeCheckResult {
  const maxBytes = Math.max(1, Math.floor(sourceMaxKb * 1024));
  const byteSize = getUtf8ByteLength(code);

  if (byteSize > maxBytes) {
    const actualKb = (byteSize / 1024).toFixed(2);
    return {
      valid: false,
      byteSize,
      maxBytes,
      maxKb: sourceMaxKb,
      message: `El código fuente (${actualKb} KB) supera el límite máximo permitido de ${sourceMaxKb} KB / Source code (${actualKb} KB) exceeds the ${sourceMaxKb} KB limit.`,
    };
  }

  return {
    valid: true,
    byteSize,
    maxBytes,
    maxKb: sourceMaxKb,
  };
}

/**
 * Slices a string so its UTF-8 byte length does not exceed `maxBytes`,
 * without splitting multi-byte UTF-8 sequences or UTF-16 surrogate pairs.
 */
export function sliceUtf8Safe(text: string, maxBytes: number): string {
  if (maxBytes <= 0 || text.length === 0) {
    return "";
  }

  if (getUtf8ByteLength(text) <= maxBytes) {
    return text;
  }

  let usedBytes = 0;
  let endIndex = 0;

  for (let i = 0; i < text.length; ) {
    const codePoint = text.codePointAt(i);
    if (codePoint === undefined) {
      break;
    }
    const charUnits = codePoint > 0xffff ? 2 : 1;
    const charBytes =
      codePoint <= 0x7f
        ? 1
        : codePoint <= 0x7ff
          ? 2
          : codePoint <= 0xffff
            ? 3
            : 4;

    if (usedBytes + charBytes > maxBytes) {
      break;
    }

    usedBytes += charBytes;
    endIndex = i + charUnits;
    i += charUnits;
  }

  return text.slice(0, endIndex);
}

export function buildTruncationNotice(
  stream: OutputStreamName,
  limitLabel: string,
): string {
  return `\n... [Salida ${stream} truncada: se superó el límite de ${limitLabel} / ${stream} truncated: exceeded ${limitLabel} limit]`;
}

/**
 * Truncates stdout/stderr strictly within `maxBytes` while appending a clear,
 * human-readable truncation notice.
 */
export function truncateOutputByBytes(
  text: string,
  maxBytes: number,
  stream: OutputStreamName,
  limitLabel?: string,
): OutputTruncationResult {
  const safeMaxBytes = Math.max(1, Math.floor(maxBytes));
  const originalBytes = getUtf8ByteLength(text);

  if (originalBytes <= safeMaxBytes) {
    return {
      output: text,
      truncated: false,
      originalBytes,
      finalBytes: originalBytes,
      maxBytes: safeMaxBytes,
    };
  }

  const label =
    limitLabel ??
    (safeMaxBytes >= 1024
      ? `${(safeMaxBytes / 1024).toFixed(safeMaxBytes % 1024 === 0 ? 0 : 1)} KB`
      : `${safeMaxBytes} B`);
  const notice = buildTruncationNotice(stream, label);
  const noticeBytes = getUtf8ByteLength(notice);

  if (noticeBytes >= safeMaxBytes) {
    const fallbackNotice = `[${stream} truncado / truncated]`;
    const output = sliceUtf8Safe(fallbackNotice, safeMaxBytes);
    return {
      output,
      truncated: true,
      originalBytes,
      finalBytes: getUtf8ByteLength(output),
      maxBytes: safeMaxBytes,
    };
  }

  const headBudget = safeMaxBytes - noticeBytes;
  const head = sliceUtf8Safe(text, headBudget);
  const output = `${head}${notice}`;

  return {
    output,
    truncated: true,
    originalBytes,
    finalBytes: getUtf8ByteLength(output),
    maxBytes: safeMaxBytes,
  };
}

export function truncateOutput(
  text: string,
  maxKb: number,
  stream: OutputStreamName,
): OutputTruncationResult {
  return truncateOutputByBytes(text, maxKb * 1024, stream, `${maxKb} KB`);
}

function compareOutput(
  actual: string,
  expected: string,
  comparison: TestCase["comparison"],
): boolean {
  switch (comparison) {
    case "exact":
      return actual === expected;
    case "trimmed":
      return actual.trim() === expected.trim();
    case "regex": {
      try {
        return new RegExp(expected, "m").test(actual);
      } catch {
        return false;
      }
    }
    case "json": {
      try {
        return (
          JSON.stringify(JSON.parse(actual)) ===
          JSON.stringify(JSON.parse(expected))
        );
      } catch {
        return false;
      }
    }
  }
}

export function evaluateTestCases(
  actualOutput: string,
  testCases: readonly TestCase[],
  durationMs = 0,
): {
  testResults: TestCaseResult[];
  passedTests: number;
  totalTests: number;
} {
  const perTestDuration =
    testCases.length > 0 ? Math.max(0, durationMs / testCases.length) : 0;

  const testResults: TestCaseResult[] = testCases.map((tc) => {
    const passed = compareOutput(actualOutput, tc.expectedOutput, tc.comparison);
    return {
      testCaseId: tc.id,
      passed,
      actualOutput,
      expectedOutput: tc.hidden ? undefined : tc.expectedOutput,
      durationMs: perTestDuration,
    };
  });

  const passedTests = testResults.filter((r) => r.passed).length;

  return {
    testResults,
    passedTests,
    totalTests: testResults.length,
  };
}
