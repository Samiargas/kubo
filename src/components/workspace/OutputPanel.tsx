"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FlaskConical,
  Info,
  Loader2,
  Lock,
  Play,
  Sparkles,
  Terminal,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import type {
  ExecutionResult,
  Locale,
  LocalizedText,
  TestCase,
  UniversalAdapterLanguage,
} from "@/lib/contracts";
import type { PyodideLoadProgress } from "@/lib/execution";
import {
  getExecutionStatusLabel,
  type TranslatedErrorHint,
} from "@/lib/workspace/error-hints";
import { MarkdownContent } from "./MarkdownContent";
import { OutputPanelSkeleton } from "./WorkspaceSkeletons";

export type OutputSubTab = "tests" | "console" | "preview";

interface OutputPanelProps {
  locale: Locale;
  testCases: readonly TestCase[];
  execution: ExecutionResult | null;
  isRunning: boolean;
  cacheHit: boolean;
  honestNotice?: LocalizedText;
  translatedHints: readonly TranslatedErrorHint[];
  testLogs: Record<string, { stdout: string; stderr: string }>;
  canRunLocally: boolean;
  customStdin: string;
  onChangeCustomStdin: (value: string) => void;
  onRunCustomStdin: () => void;
  customOutput: ExecutionResult | null;
  activeSubTab: OutputSubTab;
  onChangeSubTab: (tab: OutputSubTab) => void;
  selectedLanguage?: UniversalAdapterLanguage;
  pyodideProgress?: Readonly<PyodideLoadProgress>;
}

export function OutputPanel({
  locale,
  testCases,
  execution,
  isRunning,
  cacheHit,
  honestNotice,
  translatedHints,
  testLogs,
  canRunLocally,
  customStdin,
  onChangeCustomStdin,
  onRunCustomStdin,
  customOutput,
  activeSubTab,
  onChangeSubTab,
  selectedLanguage,
  pyodideProgress,
}: OutputPanelProps) {
  const isLoadingPyodide =
    isRunning &&
    selectedLanguage === "python" &&
    (pyodideProgress?.stage === "downloading" ||
      pyodideProgress?.stage === "initializing");
  const [expandedTestId, setExpandedTestId] = useState<string | null>(null);

  const passedCount = execution?.passedTests ?? 0;
  const totalCount = execution?.totalTests ?? testCases.length;

  const statusTone =
    !execution
      ? "neutral"
      : execution.status === "passed"
        ? "success"
        : execution.status === "timeout" || execution.status === "output_limit"
          ? "warning"
          : "error";

  const firstVisibleCase = testCases.find((tc) => !tc.hidden) ?? testCases[0];
  const firstVisibleResult = firstVisibleCase
    ? execution?.testResults.find((r) => r.testCaseId === firstVisibleCase.id)
    : undefined;

  return (
    <section
      aria-label={
        locale === "es"
          ? "Salida, resultados de pruebas y vista previa"
          : "Output, test results, and preview"
      }
      className="flex h-full min-h-0 flex-col bg-bg-surface"
    >
      {/* Sub-tabs header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle px-2.5 py-1.5 sm:px-3">
        <div
          role="tablist"
          aria-label={locale === "es" ? "Vistas de salida" : "Output views"}
          className="flex items-center gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === "tests"}
            onClick={() => onChangeSubTab("tests")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              activeSubTab === "tests"
                ? "bg-accent/10 text-accent"
                : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
            }`}
          >
            <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{locale === "es" ? "Pruebas" : "Tests"}</span>
            <span
              className={`rounded-full px-1.5 py-0.2 font-mono text-[11px] font-semibold ${
                statusTone === "success"
                  ? "bg-status-success/15 text-status-success"
                  : statusTone === "error"
                    ? "bg-status-error/15 text-status-error"
                    : "bg-bg-elevated text-text-secondary"
              }`}
            >
              {passedCount}/{totalCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === "console"}
            onClick={() => onChangeSubTab("console")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              activeSubTab === "console"
                ? "bg-accent/10 text-accent"
                : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
            }`}
          >
            <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{locale === "es" ? "Consola" : "Console"}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === "preview"}
            onClick={() => onChangeSubTab("preview")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              activeSubTab === "preview"
                ? "bg-accent/10 text-accent"
                : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
            }`}
          >
            <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{locale === "es" ? "Vista previa" : "Preview"}</span>
          </button>
        </div>

        {/* Duration / cache pill */}
        {execution && (
          <div className="flex items-center gap-1.5 text-[11px] text-text-secondary">
            {cacheHit && (
              <span className="rounded-full bg-bg-elevated px-2 py-0.5 font-medium text-text-primary">
                {locale === "es" ? "Caché" : "Cached"}
              </span>
            )}
            <span className="inline-flex items-center gap-1 font-mono">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {Math.round(execution.durationMs)} ms
            </span>
          </div>
        )}
      </div>

      {/* Scrollable panel body */}
      <div className="min-h-0 flex-1 overflow-y-auto p-3" aria-live="polite">
        {isLoadingPyodide && pyodideProgress ? (
          <div className="space-y-3 rounded-xl border border-accent/30 bg-accent/5 p-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-semibold text-text-primary">
                {pyodideProgress.stage === "downloading" ? (
                  <Download className="h-4 w-4 text-accent" aria-hidden="true" />
                ) : (
                  <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
                )}
                <span>
                  {pyodideProgress.stage === "downloading"
                    ? locale === "es"
                      ? `Descargando Python (Pyodide · ~${pyodideProgress.estimatedDownloadMb} MB)`
                      : `Downloading Python (Pyodide · ~${pyodideProgress.estimatedDownloadMb} MB)`
                    : locale === "es"
                      ? "Inicializando Python (Pyodide)..."
                      : "Initializing Python (Pyodide)..."}
                </span>
              </span>
              <span className="font-mono font-semibold text-accent">
                {pyodideProgress.percent}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={
                locale === "es"
                  ? "Progreso de descarga de Pyodide"
                  : "Pyodide download progress"
              }
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pyodideProgress.percent}
              className="h-2 w-full overflow-hidden rounded-full bg-bg-elevated"
            >
              <div
                className="h-full rounded-full bg-accent transition-all duration-150"
                style={{ width: `${Math.max(4, pyodideProgress.percent)}%` }}
              />
            </div>
            <p className="text-text-secondary">
              {pyodideProgress.message[locale]}
            </p>
          </div>
        ) : isRunning ? (
          <OutputPanelSkeleton />
        ) : (
          <div className="space-y-3">
            {/* Honest notice banner (e.g. Python lazy or Rust remote or rate limit) */}
            {honestNotice && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-lg border border-status-warning/40 bg-status-warning/10 p-2.5 text-xs text-text-primary"
              >
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-status-warning"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">{honestNotice[locale]}</p>
              </div>
            )}

            {/* Local errorHints translator cards */}
            {translatedHints.length > 0 && (
              <div
                role="region"
                aria-label={
                  locale === "es"
                    ? "Traductor local de errores"
                    : "Local error translator"
                }
                className="space-y-2"
              >
                {translatedHints.map((hint) => (
                  <div
                    key={hint.id}
                    className="flex items-start gap-2 rounded-lg border border-accent/40 bg-accent/10 p-2.5 text-xs text-text-primary"
                  >
                    <Sparkles
                      className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-accent">
                        {locale === "es"
                          ? "Sugerencia local del error"
                          : "Local error explanation"}
                      </p>
                      <MarkdownContent
                        content={hint.message[locale]}
                        className="mt-0.5 text-xs text-text-primary"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TESTS TAB */}
            {activeSubTab === "tests" && (
              <div className="space-y-2.5">
                {execution ? (
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                      statusTone === "success"
                        ? "border-status-success/40 bg-status-success/10 text-status-success"
                        : statusTone === "warning"
                          ? "border-status-warning/40 bg-status-warning/10 text-status-warning"
                          : "border-status-error/40 bg-status-error/10 text-status-error"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {statusTone === "success" ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : statusTone === "warning" ? (
                        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>{getExecutionStatusLabel(execution.status, locale)}</span>
                    </span>
                    <span className="font-mono">
                      {passedCount} / {totalCount}
                    </span>
                  </div>
                ) : (
                  <p className="rounded-lg border border-dashed border-border-subtle bg-bg-primary px-3 py-2.5 text-xs text-text-secondary">
                    {canRunLocally
                      ? selectedLanguage === "python" &&
                        pyodideProgress?.stage !== "ready"
                        ? locale === "es"
                          ? 'Pulsa "Ejecutar" para descargar Python (Pyodide, ~14 MB la primera vez) y validar todos los casos de prueba en tu navegador.'
                          : 'Press "Run" to download Python (Pyodide, ~14 MB on first use) and validate all test cases in your browser.'
                        : locale === "es"
                          ? 'Pulsa "Ejecutar" para evaluar tu código contra los casos de prueba en el Web Worker local.'
                          : 'Press "Run" to evaluate your code against all test cases in the local Web Worker.'
                      : locale === "es"
                        ? "Este lenguaje está en modo lectura/servidor. Cambia a JavaScript o Python para ejecutar las pruebas localmente."
                        : "This language is in read/server mode. Switch to JavaScript or Python to run tests locally."}
                  </p>
                )}

                <ul className="space-y-2">
                  {testCases.map((tc) => {
                    const result = execution?.testResults.find(
                      (r) => r.testCaseId === tc.id,
                    );
                    const isExpanded = expandedTestId === tc.id;
                    const logs = testLogs[tc.id];

                    return (
                      <li
                        key={tc.id}
                        className="rounded-lg border border-border-subtle bg-bg-primary"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTestId(isExpanded ? null : tc.id)
                          }
                          aria-expanded={isExpanded}
                          className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            {!result ? (
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full bg-text-secondary/40"
                                aria-hidden="true"
                              />
                            ) : result.passed ? (
                              <CheckCircle2
                                className="h-4 w-4 shrink-0 text-status-success"
                                aria-hidden="true"
                              />
                            ) : (
                              <XCircle
                                className="h-4 w-4 shrink-0 text-status-error"
                                aria-hidden="true"
                              />
                            )}
                            <span className="truncate font-medium text-text-primary">
                              {tc.name[locale]}
                            </span>
                            {tc.hidden && (
                              <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-bg-elevated px-1.5 py-0.5 text-[10px] text-text-secondary">
                                <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                                {locale === "es" ? "Oculta" : "Hidden"}
                              </span>
                            )}
                          </div>

                          <span className="shrink-0 font-mono text-[11px] text-text-secondary">
                            {!result
                              ? locale === "es"
                                ? "Pendiente"
                                : "Pending"
                              : result.passed
                                ? locale === "es"
                                  ? "OK"
                                  : "PASS"
                                : locale === "es"
                                  ? "Fallo"
                                  : "FAIL"}
                          </span>
                        </button>

                        {isExpanded && (
                          <div className="space-y-2 border-t border-border-subtle px-3 py-2.5 text-xs">
                            {tc.hidden ? (
                              <p className="text-text-secondary">
                                {locale === "es"
                                  ? "Caso de prueba oculto para validar casos límite sin revelar la entrada exacta."
                                  : "Hidden test case used to verify edge cases without revealing exact input."}
                              </p>
                            ) : (
                              <>
                                <div>
                                  <span className="font-semibold text-text-secondary">
                                    {locale === "es" ? "Entrada (stdin):" : "Input (stdin):"}
                                  </span>
                                  <pre className="mt-1 overflow-x-auto rounded bg-bg-surface p-2 font-mono text-text-primary">
                                    {tc.input || "(vacío)"}
                                  </pre>
                                </div>
                                <div>
                                  <span className="font-semibold text-text-secondary">
                                    {locale === "es" ? "Esperado:" : "Expected:"}
                                  </span>
                                  <pre className="mt-1 overflow-x-auto rounded bg-bg-surface p-2 font-mono text-status-success">
                                    {tc.expectedOutput}
                                  </pre>
                                </div>
                                {result && (
                                  <div>
                                    <span className="font-semibold text-text-secondary">
                                      {locale === "es" ? "Obtenido:" : "Actual:"}
                                    </span>
                                    <pre
                                      className={`mt-1 overflow-x-auto rounded bg-bg-surface p-2 font-mono ${
                                        result.passed
                                          ? "text-status-success"
                                          : "text-status-error"
                                      }`}
                                    >
                                      {result.actualOutput.trim() ||
                                        (locale === "es"
                                          ? "(sin salida)"
                                          : "(no output)")}
                                    </pre>
                                  </div>
                                )}
                              </>
                            )}

                            {(result?.error || logs?.stderr) && (
                              <div>
                                <span className="font-semibold text-status-error">
                                  stderr:
                                </span>
                                <pre className="mt-1 overflow-x-auto rounded bg-status-error/10 p-2 font-mono text-status-error">
                                  {result?.error || logs?.stderr}
                                </pre>
                              </div>
                            )}

                            {result && !result.passed && tc.hint && (
                              <p className="rounded bg-status-warning/10 p-2 text-text-primary">
                                <span className="font-semibold">
                                  {locale === "es" ? "Pista del caso: " : "Case hint: "}
                                </span>
                                {tc.hint[locale]}
                              </p>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* CONSOLE TAB */}
            {activeSubTab === "console" && (
              <div className="space-y-3">
                {/* Custom stdin playground */}
                <div className="rounded-lg border border-border-subtle bg-bg-primary p-2.5">
                  <label
                    htmlFor="custom-stdin-input"
                    className="block text-xs font-semibold text-text-primary"
                  >
                    {locale === "es"
                      ? "Probar con entrada personalizada (stdin)"
                      : "Test with custom input (stdin)"}
                  </label>
                  <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                    <textarea
                      id="custom-stdin-input"
                      rows={2}
                      value={customStdin}
                      onChange={(e) => onChangeCustomStdin(e.target.value)}
                      placeholder={firstVisibleCase?.input ?? ""}
                      className="min-w-0 flex-1 rounded-md border border-border-subtle bg-bg-surface px-2.5 py-1.5 font-mono text-xs text-text-primary"
                    />
                    <button
                      type="button"
                      disabled={!canRunLocally || isRunning}
                      onClick={onRunCustomStdin}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border border-border-subtle bg-bg-elevated px-3 py-2 text-xs font-semibold text-text-primary transition-colors hover:border-accent disabled:opacity-40"
                    >
                      <Play className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      <span>{locale === "es" ? "Probar stdin" : "Run stdin"}</span>
                    </button>
                  </div>
                </div>

                {/* Custom output */}
                {customOutput && (
                  <div className="space-y-1.5 rounded-lg border border-accent/30 bg-bg-primary p-2.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-accent">
                      {locale === "es"
                        ? "Salida de prueba personalizada"
                        : "Custom input output"}
                    </span>
                    <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-xs text-text-primary">
                      {customOutput.stdout || (locale === "es" ? "(stdout vacío)" : "(empty stdout)")}
                    </pre>
                    {customOutput.stderr && (
                      <pre className="overflow-x-auto whitespace-pre-wrap rounded bg-status-error/10 p-2 font-mono text-xs text-status-error">
                        {customOutput.stderr}
                      </pre>
                    )}
                  </div>
                )}

                {/* Suite stdout / stderr */}
                <div className="space-y-2">
                  <div>
                    <h4 className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
                      stdout
                    </h4>
                    <pre className="mt-1 min-h-[56px] overflow-x-auto whitespace-pre-wrap rounded-lg border border-border-subtle bg-bg-primary p-2.5 font-mono text-xs text-text-primary">
                      {execution?.stdout ||
                        (locale === "es"
                          ? "Sin salida estándar todavía."
                          : "No standard output yet.")}
                    </pre>
                  </div>

                  {execution?.stderr && (
                    <div>
                      <h4 className="text-[11px] font-semibold uppercase tracking-wide text-status-error">
                        stderr
                      </h4>
                      <pre className="mt-1 overflow-x-auto whitespace-pre-wrap rounded-lg border border-status-error/30 bg-status-error/10 p-2.5 font-mono text-xs text-status-error">
                        {execution.stderr}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PREVIEW TAB */}
            {activeSubTab === "preview" && (
              <div className="space-y-3">
                <div className="rounded-lg border border-border-subtle bg-bg-primary p-3">
                  <h4 className="text-xs font-semibold text-text-primary">
                    {locale === "es"
                      ? "Vista previa de entrada → salida"
                      : "Input → Output Preview"}
                  </h4>
                  <p className="mt-1 text-xs text-text-secondary">
                    {locale === "es"
                      ? "Compara visualmente el ejemplo principal con la salida real de tu programa."
                      : "Visually compare the main sample with your program's actual output."}
                  </p>

                  {firstVisibleCase && (
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <div className="rounded-lg border border-border-subtle bg-bg-surface p-2.5">
                        <span className="text-[11px] font-semibold text-text-secondary">
                          {locale === "es" ? "Entrada de ejemplo" : "Sample input"}
                        </span>
                        <pre className="mt-1 overflow-x-auto font-mono text-xs text-text-primary">
                          {firstVisibleCase.input}
                        </pre>
                      </div>
                      <div className="rounded-lg border border-border-subtle bg-bg-surface p-2.5">
                        <span className="text-[11px] font-semibold text-text-secondary">
                          {locale === "es"
                            ? "Salida esperada"
                            : "Expected output"}
                        </span>
                        <pre className="mt-1 overflow-x-auto font-mono text-xs text-status-success">
                          {firstVisibleCase.expectedOutput}
                        </pre>
                      </div>
                    </div>
                  )}

                  {firstVisibleResult && (
                    <div className="mt-2 rounded-lg border border-border-subtle bg-bg-surface p-2.5">
                      <span className="text-[11px] font-semibold text-text-secondary">
                        {locale === "es"
                          ? "Tu salida actual"
                          : "Your current output"}
                      </span>
                      <pre
                        className={`mt-1 overflow-x-auto font-mono text-xs ${
                          firstVisibleResult.passed
                            ? "text-status-success"
                            : "text-status-error"
                        }`}
                      >
                        {firstVisibleResult.actualOutput.trim() ||
                          (locale === "es" ? "(vacío)" : "(empty)")}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
