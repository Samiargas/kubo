import { ExecutionResultSchema } from "@/lib/contracts";
import { getUtf8ByteLength, validateSourceSize } from "../guards";
import type {
  ExecutionPreviewMetadata,
  LanguageRunner,
  RunnerExecutionContext,
  RunnerExecutionOutput,
} from "../types";

/**
 * Strictly restricted iframe sandbox value:
 * allows inline scripts inside the isolated opaque origin, NEVER allows
 * `allow-same-origin`, top navigation, popups, or form submission.
 */
export const HTML_CSS_IFRAME_SANDBOX = "allow-scripts" as const;

/**
 * Strict Content-Security-Policy injected into preview documents to guarantee
 * `network: "disabled"` even inside the sandboxed iframe.
 */
export const HTML_CSS_PREVIEW_CSP = [
  "default-src 'none'",
  "style-src 'unsafe-inline'",
  "script-src 'unsafe-inline'",
  "img-src data: blob:",
  "font-src data:",
  "connect-src 'none'",
  "frame-src 'none'",
  "object-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join("; ");

export interface HtmlCssPreviewInput {
  html: string;
  css?: string;
  sourceMaxKb?: number;
}

export interface HtmlCssPreviewResult {
  valid: boolean;
  error?: string;
  byteSize: number;
  preview?: ExecutionPreviewMetadata & {
    iframeAttributes: {
      srcDoc: string;
      sandbox: "allow-scripts";
      referrerPolicy: "no-referrer";
      allow: "";
    };
  };
}

/**
 * Runtime guardrail ensuring an iframe sandbox attribute never enables
 * `allow-same-origin` alongside `allow-scripts` (which would break sandbox
 * isolation and allow escaping the sandbox).
 */
export function assertSafeSandboxAttribute(sandbox: string): "allow-scripts" {
  const tokens = sandbox
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0);

  if (tokens.includes("allow-same-origin")) {
    throw new Error(
      'Unsafe iframe sandbox configuration: "allow-same-origin" is strictly forbidden.',
    );
  }
  if (tokens.length !== 1 || tokens[0] !== HTML_CSS_IFRAME_SANDBOX) {
    throw new Error(
      `Unsafe iframe sandbox configuration: expected strictly "${HTML_CSS_IFRAME_SANDBOX}", received "${sandbox}".`,
    );
  }

  return HTML_CSS_IFRAME_SANDBOX;
}

function sanitizeMarkupForPreview(rawHtml: string): {
  sanitized: string;
  warnings: string[];
} {
  const warnings: string[] = [];
  let sanitized = rawHtml;

  // Strip <base ...> tags to prevent relative URL hijacking
  const baseTagPattern = /<base\b[^>]*>/gi;
  if (baseTagPattern.test(sanitized)) {
    sanitized = sanitized.replace(baseTagPattern, "");
    warnings.push("Se eliminó la etiqueta <base> por seguridad del sandbox.");
  }

  // Strip <meta http-equiv="refresh" ...> or user CSP overrides
  const metaHazardPattern =
    /<meta\b[^>]*http-equiv\s*=\s*["']?(?:refresh|content-security-policy)["']?[^>]*>/gi;
  if (metaHazardPattern.test(sanitized)) {
    sanitized = sanitized.replace(metaHazardPattern, "");
    warnings.push(
      "Se eliminó una etiqueta <meta http-equiv> no permitida en la vista previa.",
    );
  }

  return { sanitized, warnings };
}

function escapeStyleContent(css: string): string {
  return css.replace(/<\/style/gi, "<\\/style");
}

/**
 * Builds a safe, self-contained HTML `srcDoc` payload meant exclusively for
 * `<iframe sandbox="allow-scripts">` (without `allow-same-origin`).
 */
export function buildSafeHtmlCssPreview(
  input: HtmlCssPreviewInput,
): HtmlCssPreviewResult {
  const sourceMaxKb = input.sourceMaxKb ?? 64;
  const combinedSource = input.css ? `${input.html}\n${input.css}` : input.html;
  const sizeCheck = validateSourceSize(combinedSource, sourceMaxKb);

  if (!sizeCheck.valid) {
    return {
      valid: false,
      error: sizeCheck.message,
      byteSize: sizeCheck.byteSize,
    };
  }

  const sandbox = assertSafeSandboxAttribute(HTML_CSS_IFRAME_SANDBOX);
  const { sanitized, warnings } = sanitizeMarkupForPreview(input.html);
  const safeCss = input.css ? escapeStyleContent(input.css) : "";

  const cspMetaTag = `<meta http-equiv="Content-Security-Policy" content="${HTML_CSS_PREVIEW_CSP}">`;
  const styleTag = safeCss ? `<style>\n${safeCss}\n</style>` : "";

  let srcDoc: string;
  const hasHtmlWrapper = /<html\b/i.test(sanitized);

  if (hasHtmlWrapper) {
    if (/<head\b[^>]*>/i.test(sanitized)) {
      srcDoc = sanitized.replace(
        /<head\b[^>]*>/i,
        (match) => `${match}\n  ${cspMetaTag}${styleTag ? `\n  ${styleTag}` : ""}`,
      );
    } else {
      srcDoc = sanitized.replace(
        /<html\b[^>]*>/i,
        (match) =>
          `${match}\n<head>\n  <meta charset="utf-8">\n  ${cspMetaTag}${styleTag ? `\n  ${styleTag}` : ""}\n</head>`,
      );
    }
  } else {
    srcDoc = [
      "<!DOCTYPE html>",
      '<html lang="es">',
      "<head>",
      '  <meta charset="utf-8">',
      '  <meta name="viewport" content="width=device-width, initial-scale=1">',
      `  ${cspMetaTag}`,
      ...(styleTag ? [`  ${styleTag}`] : []),
      "</head>",
      "<body>",
      sanitized,
      "</body>",
      "</html>",
    ].join("\n");
  }

  const preview: ExecutionPreviewMetadata & {
    iframeAttributes: {
      srcDoc: string;
      sandbox: "allow-scripts";
      referrerPolicy: "no-referrer";
      allow: "";
    };
  } = {
    kind: "html_css_iframe",
    srcDoc,
    sandbox,
    csp: HTML_CSS_PREVIEW_CSP,
    referrerPolicy: "no-referrer",
    allow: "",
    warnings,
    iframeAttributes: {
      srcDoc,
      sandbox,
      referrerPolicy: "no-referrer",
      allow: "",
    },
  };

  return {
    valid: true,
    byteSize: getUtf8ByteLength(srcDoc),
    preview,
  };
}

export class HtmlCssPreviewRunner implements LanguageRunner {
  readonly runnerKind = "html_css_iframe" as const;

  private readonly now: () => number;

  constructor(options: { now?: () => number } = {}) {
    this.now = options.now ?? (() => Date.now());
  }

  async execute(context: RunnerExecutionContext): Promise<RunnerExecutionOutput> {
    const startedAt = this.now();
    const built = buildSafeHtmlCssPreview({
      html: context.code,
      css: context.css,
      sourceMaxKb: context.limits.source_max_kb,
    });

    if (!built.valid || !built.preview) {
      const result = ExecutionResultSchema.parse({
        status: "compile_error",
        stdout: "",
        stderr: built.error ?? "HTML/CSS preview source limit exceeded.",
        exitCode: 1,
        durationMs: Math.max(0, this.now() - startedAt),
        truncated: false,
        testResults: [],
        passedTests: 0,
        totalTests: context.testCases.length,
        executedAt: new Date(this.now()).toISOString(),
      });
      return { result, cacheable: true };
    }

    const result = ExecutionResultSchema.parse({
      status: "passed",
      stdout: "",
      stderr: built.preview.warnings.join("\n"),
      exitCode: 0,
      durationMs: Math.max(0, this.now() - startedAt),
      truncated: false,
      testResults: [],
      passedTests: context.testCases.length,
      totalTests: context.testCases.length,
      executedAt: new Date(this.now()).toISOString(),
    });

    return {
      result,
      cacheable: true,
      preview: {
        kind: built.preview.kind,
        srcDoc: built.preview.srcDoc,
        sandbox: built.preview.sandbox,
        csp: built.preview.csp,
        referrerPolicy: built.preview.referrerPolicy,
        allow: built.preview.allow,
        warnings: built.preview.warnings,
      },
    };
  }
}
