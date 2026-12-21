"use client";

import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Cloud,
  Cpu,
  Database,
  Info,
  Laptop,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  Terminal,
  WifiOff,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { AppShell, useAppPreferences } from "@/components/shell";
import { CodeEditorSkeleton } from "@/components/workspace/WorkspaceSkeletons";
import { getFundamentalsSandboxPreset } from "@/content/fundamentals-guide";
import type {
  ExecutionResult,
  LessonDraft,
  LessonProgress,
  Locale,
  LocalizedText,
  UniversalLesson,
} from "@/lib/contracts";
import {
  AVAILABILITY_FILTER_LABELS,
  getLanguageCatalogEntry,
  getWidgetBadgeLabel,
} from "@/lib/content/language-catalog";
import {
  type ExecutionPreviewMetadata,
  type LanguagePackManifest,
  type LanguagePackStatus,
  type PyodideLoadProgress,
  SSR_IDLE_PYODIDE_PROGRESS,
  validateSourceSize,
} from "@/lib/execution";
import {
  getLessonDisplayStatus,
  getProgressRepository,
  makeSandboxDraftKey,
} from "@/lib/storage";
import {
  getWorkspaceExecutionEngine,
  getWorkspacePyodideRunner,
} from "@/lib/workspace/lesson-runner";

const DynamicCodeEditor = dynamic(
  () =>
    import("@/components/workspace/CodeEditor").then((mod) => mod.CodeEditor),
  {
    ssr: false,
    loading: () => <CodeEditorSkeleton />,
  },
);

interface PracticeViewProps {
  lessons: readonly UniversalLesson[];
  packs: readonly LanguagePackManifest[];
}

const FEATURED_LANG_IDS = [
  "javascript",
  "html_css",
  "python",
  "sql",
  "rust",
  "logic_foundations",
] as const;

const STATUS_ORDER: readonly LanguagePackStatus[] = [
  "local_instant",
  "local_on_demand",
  "server_sandbox",
  "logic_only",
];

function getStatusBadgeClasses(status: LanguagePackStatus): string {
  switch (status) {
    case "local_instant":
      return "bg-status-success/15 text-status-success-text";
    case "local_on_demand":
      return "bg-status-warning/15 text-status-warning-text";
    case "server_sandbox":
      return "bg-accent/12 text-accent-text";
    case "logic_only":
      return "bg-bg-elevated text-text-secondary";
  }
}

function PackStatusIcon({
  status,
  className,
}: {
  status: LanguagePackStatus;
  className?: string;
}) {
  switch (status) {
    case "local_instant":
      return <Laptop className={className} aria-hidden="true" />;
    case "local_on_demand":
      return <Cpu className={className} aria-hidden="true" />;
    case "server_sandbox":
      return <Cloud className={className} aria-hidden="true" />;
    case "logic_only":
      return <BookOpenCheck className={className} aria-hidden="true" />;
  }
}

function subscribePyodideState(callback: () => void): () => void {
  const runner = getWorkspacePyodideRunner();
  return runner ? runner.subscribeLoadState(callback) : () => {};
}

function getPyodideSnapshot(): Readonly<PyodideLoadProgress> {
  return (
    getWorkspacePyodideRunner()?.getLoadStateSnapshot() ??
    SSR_IDLE_PYODIDE_PROGRESS
  );
}

function getPyodideServerSnapshot(): Readonly<PyodideLoadProgress> {
  return SSR_IDLE_PYODIDE_PROGRESS;
}

function getPrimaryActionLabel(
  pack: LanguagePackManifest,
  locale: Locale,
  isRunning: boolean,
  pyodideProgress?: Readonly<PyodideLoadProgress>,
): string {
  if (pack.runner === "pyodide_lazy" && pack.honest_metadata.ready_for_execution) {
    if (isRunning && pyodideProgress?.stage === "downloading") {
      return locale === "es"
        ? `Descargando Python (${pyodideProgress.percent}%)...`
        : `Downloading Python (${pyodideProgress.percent}%)...`;
    }
    if (isRunning && pyodideProgress?.stage === "initializing") {
      return locale === "es"
        ? "Inicializando Python..."
        : "Initializing Python...";
    }
    if (isRunning) {
      return locale === "es" ? "Ejecutando..." : "Running...";
    }
    if (pyodideProgress?.stage === "ready") {
      return locale === "es"
        ? "Ejecutar Python en navegador"
        : "Run Python in browser";
    }
    const mb = pack.honest_metadata.initial_download_mb ?? 14;
    return locale === "es"
      ? `Descargar y ejecutar Python (~${mb} MB)`
      : `Download & run Python (~${mb} MB)`;
  }
  if (isRunning) {
    return locale === "es" ? "Ejecutando..." : "Running...";
  }
  if (pack.runner === "js_worker") {
    return locale === "es" ? "Ejecutar en navegador" : "Run in browser";
  }
  if (pack.runner === "html_css_iframe") {
    return locale === "es" ? "Actualizar vista previa" : "Update preview";
  }
  return locale === "es" ? "Comprobar disponibilidad" : "Check availability";
}

export function PracticeView({ lessons, packs }: PracticeViewProps) {
  const { preferences, isOnline } = useAppPreferences();
  const locale = preferences.locale;
  const pyodideProgress = useSyncExternalStore(
    subscribePyodideState,
    getPyodideSnapshot,
    getPyodideServerSnapshot,
  );
  const searchParams = useSearchParams();
  const requestedLang = searchParams.get("lang");
  const requestedPreset = searchParams.get("preset");
  const queryScopeKey = `${requestedLang ?? ""}::${requestedPreset ?? ""}`;

  const packsById = useMemo(
    () => new Map(packs.map((pack) => [pack.language_id, pack])),
    [packs],
  );

  const initialLang = useMemo(() => {
    if (requestedLang && packsById.has(requestedLang)) {
      return requestedLang;
    }
    if (packsById.has("javascript")) {
      return "javascript";
    }
    return packs[0]?.language_id ?? "javascript";
  }, [requestedLang, packsById, packs]);

  const [manualSelection, setManualSelection] = useState<{
    forQuery: string;
    langId: string;
  } | null>(null);
  const [dismissedPresetScope, setDismissedPresetScope] = useState<string | null>(
    null,
  );
  const [savedDraftForLang, setSavedDraftForLang] = useState<string | null>(
    null,
  );

  const selectedLangId =
    manualSelection &&
    manualSelection.forQuery === queryScopeKey &&
    packsById.has(manualSelection.langId)
      ? manualSelection.langId
      : initialLang;

  const presetCandidate = useMemo(
    () =>
      requestedPreset
        ? getFundamentalsSandboxPreset(requestedPreset, selectedLangId)
        : null,
    [requestedPreset, selectedLangId],
  );
  const isPresetActive =
    presetCandidate !== null &&
    dismissedPresetScope !== queryScopeKey &&
    manualSelection?.forQuery !== queryScopeKey;

  const [progressList, setProgressList] = useState<LessonProgress[]>([]);
  const [drafts, setDrafts] = useState<LessonDraft[]>([]);
  const [sandboxCode, setSandboxCode] = useState<string>(() => {
    if (requestedPreset) {
      const initialPreset = getFundamentalsSandboxPreset(
        requestedPreset,
        initialLang,
      );
      if (initialPreset) return initialPreset.code;
    }
    return getLanguageCatalogEntry(initialLang).sandboxStarter;
  });
  const [stdin, setStdin] = useState<string>(() => {
    if (requestedPreset) {
      const initialPreset = getFundamentalsSandboxPreset(
        requestedPreset,
        initialLang,
      );
      if (initialPreset) return initialPreset.stdin;
    }
    return "";
  });
  const [draftLoadedFor, setDraftLoadedFor] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">(
    "idle",
  );
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [preview, setPreview] = useState<ExecutionPreviewMetadata | undefined>(
    undefined,
  );
  const [honestNotice, setHonestNotice] = useState<LocalizedText | undefined>(
    undefined,
  );
  const [rateLimited, setRateLimited] = useState<boolean>(false);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activePack =
    packsById.get(selectedLangId) ??
    packs[0] ??
    null;

  const groupedPacks = useMemo(() => {
    return STATUS_ORDER.map((status) => ({
      status,
      items: packs.filter((pack) => pack.status === status),
    })).filter((group) => group.items.length > 0);
  }, [packs]);

  const prioritizedLessons = useMemo(() => {
    return [...lessons].sort((a, b) => {
      const rank = (lesson: UniversalLesson) => {
        const st = getLessonDisplayStatus(lesson.id, progressList, drafts);
        if (st === "in_progress") return 0;
        if (st === "completed") return 1;
        return 2;
      };
      const diff = rank(a) - rank(b);
      return diff !== 0 ? diff : a.order - b.order;
    });
  }, [lessons, progressList, drafts]);

  // Hydrate lesson progress/drafts for Quick Review
  useEffect(() => {
    let active = true;
    async function loadReviewData() {
      try {
        const repo = getProgressRepository();
        const [storedProgress, storedDrafts] = await Promise.all([
          repo.listProgress(),
          repo.listDrafts(),
        ]);
        if (!active) return;
        setProgressList(storedProgress);
        setDrafts(storedDrafts);
      } catch {
        // Non-blocking fallback
      }
    }
    void loadReviewData();
    return () => {
      active = false;
    };
  }, []);

  // Load isolated sandbox draft (`sandbox::<lang>`) whenever language changes.
  // When a Fundamentals preset is active, keep the saved draft untouched.
  useEffect(() => {
    if (!activePack) return;
    let active = true;
    const langId = activePack.language_id;
    const sandboxKey = makeSandboxDraftKey(langId);

    async function loadSandboxDraft() {
      const starter = getLanguageCatalogEntry(langId).sandboxStarter;
      try {
        const repo = getProgressRepository();
        const savedDraft = await repo.getDraft(sandboxKey);
        if (!active) return;
        setSavedDraftForLang(savedDraft?.code ?? null);
        if (isPresetActive && presetCandidate) {
          setSandboxCode(presetCandidate.code);
          setStdin(presetCandidate.stdin);
          setSaveState("idle");
        } else {
          setSandboxCode(savedDraft?.code ?? starter);
          setSaveState(savedDraft ? "saved" : "idle");
        }
      } catch {
        if (!active) return;
        setSavedDraftForLang(null);
        if (isPresetActive && presetCandidate) {
          setSandboxCode(presetCandidate.code);
          setStdin(presetCandidate.stdin);
        } else {
          setSandboxCode(starter);
        }
        setSaveState("idle");
      } finally {
        if (active) {
          setDraftLoadedFor(langId);
          setResult(null);
          setPreview(undefined);
          setHonestNotice(undefined);
          setRateLimited(false);
        }
      }
    }

    void loadSandboxDraft();

    return () => {
      active = false;
    };
  }, [activePack, isPresetActive, presetCandidate]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const scheduleSandboxSave = useCallback(
    (pack: LanguagePackManifest, nextCode: string) => {
      if (draftLoadedFor !== pack.language_id) return;
      setSaveState("saving");
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = setTimeout(async () => {
        try {
          const repo = getProgressRepository();
          await repo.saveDraft({
            lessonId: makeSandboxDraftKey(pack.language_id),
            packId: pack.id,
            code: nextCode,
            updatedAt: new Date().toISOString(),
          });
          setSaveState("saved");
        } catch {
          setSaveState("idle");
        }
      }, 450);
    },
    [draftLoadedFor],
  );

  const handleCodeChange = useCallback(
    (nextCode: string) => {
      setSandboxCode(nextCode);
      if (activePack && !isPresetActive) {
        scheduleSandboxSave(activePack, nextCode);
      }
    },
    [activePack, isPresetActive, scheduleSandboxSave],
  );

  const handleResetTemplate = useCallback(() => {
    if (!activePack) return;
    if (isPresetActive && presetCandidate) {
      setSandboxCode(presetCandidate.code);
      setStdin(presetCandidate.stdin);
      setResult(null);
      setPreview(undefined);
      setHonestNotice(undefined);
      return;
    }
    const starter = getLanguageCatalogEntry(
      activePack.language_id,
    ).sandboxStarter;
    setSandboxCode(starter);
    scheduleSandboxSave(activePack, starter);
    setResult(null);
    setPreview(undefined);
    setHonestNotice(undefined);
  }, [activePack, isPresetActive, presetCandidate, scheduleSandboxSave]);

  const handleExitPreset = useCallback(() => {
    if (!activePack) return;
    const starter = getLanguageCatalogEntry(
      activePack.language_id,
    ).sandboxStarter;
    setDismissedPresetScope(queryScopeKey);
    setSandboxCode(savedDraftForLang ?? starter);
    setStdin("");
    setSaveState(savedDraftForLang !== null ? "saved" : "idle");
    setResult(null);
    setPreview(undefined);
    setHonestNotice(undefined);
  }, [activePack, queryScopeKey, savedDraftForLang]);

  const handleSelectLanguage = (langId: string) => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    setManualSelection({ forQuery: queryScopeKey, langId });
  };

  const handleExecute = useCallback(async () => {
    if (!activePack || isRunning) return;
    setIsRunning(true);
    setHonestNotice(undefined);
    setRateLimited(false);

    try {
      const engine = getWorkspaceExecutionEngine();

      // For lazy Python, validate size and load Pyodide BEFORE consuming rate-limit quota
      if (
        activePack.runner === "pyodide_lazy" &&
        activePack.honest_metadata.ready_for_execution
      ) {
        const sizeCheck = validateSourceSize(
          sandboxCode,
          activePack.limits.source_max_kb,
        );
        if (sizeCheck.valid) {
          const pyRunner = getWorkspacePyodideRunner(engine);
          if (pyRunner && !pyRunner.isReady()) {
            const loadState = await pyRunner.prepare({ confirmDownload: true });
            if (loadState.stage !== "ready") {
              setHonestNotice(loadState.message);
              setResult({
                status: "runtime_error",
                stdout: "",
                stderr: `${loadState.message.es} / ${loadState.message.en}`,
                exitCode: null,
                durationMs: 0,
                truncated: false,
                testResults: [],
                passedTests: 0,
                totalTests: 0,
                executedAt: new Date().toISOString(),
              });
              return;
            }
          }
        }
      }

      const response = await engine.execute({
        language_id: activePack.language_id,
        code: sandboxCode,
        lesson_id:
          isPresetActive && presetCandidate
            ? makeSandboxDraftKey(
                `preset::${presetCandidate.module.id}::${activePack.language_id}`,
              )
            : makeSandboxDraftKey(activePack.language_id),
        stdin,
        bypassCache: true,
      });

      setResult(response.result);
      setPreview(response.preview);
      setHonestNotice(response.honestNotice);
      setRateLimited(response.rateLimited);
    } finally {
      setIsRunning(false);
    }
  }, [activePack, isPresetActive, isRunning, presetCandidate, sandboxCode, stdin]);

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Page heading */}
        <header className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            {locale === "es" ? "Práctica y sandbox libre" : "Practice & free sandbox"}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-text-secondary sm:text-base">
            {locale === "es"
              ? "Repasa tus lecciones rápido o experimenta con cualquier lenguaje del registro. Los borradores del sandbox se guardan por separado para no sobrescribir tus lecciones."
              : "Review lessons quickly or experiment with any language from the registry. Sandbox drafts are stored separately so your lesson drafts stay untouched."}
          </p>
        </header>

        {/* Section 1: Quick Review */}
        <section aria-labelledby="quick-review-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="quick-review-heading"
              className="text-lg font-bold tracking-tight text-text-primary"
            >
              {locale === "es" ? "Repaso rápido" : "Quick review"}
            </h2>
            <Link
              href="/"
              className="text-xs font-semibold text-accent-text hover:underline"
            >
              {locale === "es" ? "Ver mapa completo" : "View full path"}
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {prioritizedLessons.map((lesson) => {
              const status = getLessonDisplayStatus(
                lesson.id,
                progressList,
                drafts,
              );
              return (
                <Link
                  key={lesson.id}
                  href={`/learn/${lesson.id}`}
                  className="group flex flex-col justify-between rounded-xl border border-border-subtle bg-bg-surface p-4 transition-colors hover:border-accent/50"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-accent-text">
                        {locale === "es"
                          ? `Lección ${lesson.order}`
                          : `Lesson ${lesson.order}`}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          status === "completed"
                            ? "bg-status-success/15 text-status-success-text"
                            : status === "in_progress"
                              ? "bg-status-warning/15 text-status-warning-text"
                              : "bg-bg-elevated text-text-secondary"
                        }`}
                      >
                        {status === "completed"
                          ? locale === "es"
                            ? "Completada"
                            : "Completed"
                          : status === "in_progress"
                            ? locale === "es"
                              ? "En progreso"
                              : "In progress"
                            : locale === "es"
                              ? "Sin empezar"
                              : "Not started"}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-text-primary group-hover:text-accent-text">
                      {lesson.title[locale]}
                    </h3>
                    <p className="mt-1 text-xs text-text-secondary">
                      {getWidgetBadgeLabel(lesson.interactiveWidget, locale)}
                    </p>
                  </div>
                  <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent-text">
                    <span>
                      {status === "completed"
                        ? locale === "es"
                          ? "Repasar"
                          : "Review"
                        : status === "in_progress"
                          ? locale === "es"
                            ? "Retomar"
                            : "Resume"
                          : locale === "es"
                            ? "Practicar"
                            : "Practice"}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Section 2: Free Sandbox */}
        {activePack && (
          <section
            aria-labelledby="sandbox-heading"
            className="space-y-4 rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-xs sm:p-6"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-1">
                <h2
                  id="sandbox-heading"
                  className="text-lg font-bold tracking-tight text-text-primary sm:text-xl"
                >
                  {locale === "es" ? "Sandbox libre" : "Free sandbox"}
                </h2>
                <p className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
                  <ShieldCheck
                    className="h-3.5 w-3.5 shrink-0 text-status-success-text"
                    aria-hidden="true"
                  />
                  <span>
                    {locale === "es"
                      ? "Borrador independiente del sandbox: tus borradores de lecciones siguen intactos."
                      : "Independent sandbox draft: your lesson drafts stay untouched."}
                  </span>
                </p>
              </div>

              <div className="w-full sm:w-64">
                <label
                  htmlFor="sandbox-language-select"
                  className="mb-1 block text-xs font-semibold text-text-secondary"
                >
                  {locale === "es"
                    ? "Lenguaje del registro (15)"
                    : "Registry language (15)"}
                </label>
                <select
                  id="sandbox-language-select"
                  value={activePack.language_id}
                  onChange={(e) => handleSelectLanguage(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border-subtle bg-bg-primary px-3 text-sm font-medium text-text-primary"
                >
                  {groupedPacks.map((group) => (
                    <optgroup
                      key={group.status}
                      label={`${AVAILABILITY_FILTER_LABELS[group.status][locale]} (${group.status})`}
                    >
                      {group.items.map((pack) => (
                        <option key={pack.id} value={pack.language_id}>
                          {pack.name[locale]} ({pack.file_extension})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick-pick language pills */}
            <div
              role="group"
              aria-label={
                locale === "es"
                  ? "Accesos rápidos de lenguaje"
                  : "Quick language shortcuts"
              }
              className="flex flex-wrap gap-1.5"
            >
              {FEATURED_LANG_IDS.map((id) => {
                const pack = packsById.get(id);
                if (!pack) return null;
                const isSelected = activePack.language_id === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectLanguage(id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      isSelected
                        ? "border-accent bg-accent/12 font-semibold text-accent-text"
                        : "border-border-subtle bg-bg-primary text-text-secondary hover:border-accent/50 hover:text-text-primary"
                    }`}
                  >
                    <span>{pack.name[locale]}</span>
                    <span className="font-mono text-[10px] opacity-80">
                      {pack.status}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Honest status & limits card for selected pack */}
            <div className="rounded-xl border border-border-subtle bg-bg-primary p-3.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold ${getStatusBadgeClasses(activePack.status)}`}
                >
                  <PackStatusIcon
                    status={activePack.status}
                    className="h-3.5 w-3.5 shrink-0"
                  />
                  <span>{AVAILABILITY_FILTER_LABELS[activePack.status][locale]}</span>
                </span>
                <code className="rounded bg-bg-elevated px-2 py-0.5 font-mono text-[11px] font-semibold text-text-primary">
                  {activePack.status}
                </code>
                {activePack.honest_metadata.requires_initial_download &&
                  activePack.honest_metadata.initial_download_mb !== null && (
                    <span className="rounded-full bg-status-warning/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-status-warning-text">
                      ~{activePack.honest_metadata.initial_download_mb} MB
                    </span>
                  )}
                {activePack.runner === "pyodide_lazy" &&
                  activePack.honest_metadata.ready_for_execution && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        pyodideProgress.stage === "ready"
                          ? "bg-status-success/15 text-status-success-text"
                          : pyodideProgress.stage === "downloading" ||
                              pyodideProgress.stage === "initializing"
                            ? "bg-accent/15 text-accent-text"
                            : "bg-bg-elevated text-text-secondary"
                      }`}
                    >
                      {pyodideProgress.stage === "ready"
                        ? locale === "es"
                          ? "Listo en navegador"
                          : "Ready in browser"
                        : pyodideProgress.stage === "downloading"
                          ? locale === "es"
                            ? `Descargando ${pyodideProgress.percent}%`
                            : `Downloading ${pyodideProgress.percent}%`
                          : pyodideProgress.stage === "initializing"
                            ? locale === "es"
                              ? "Inicializando..."
                              : "Initializing..."
                            : pyodideProgress.stage === "offline" || !isOnline
                              ? locale === "es"
                                ? "Sin conexión · descarga pendiente"
                                : "Offline · download pending"
                              : locale === "es"
                                ? "Pendiente de descarga"
                                : "Pending download"}
                    </span>
                  )}
              </div>

              <p className="mt-2 leading-relaxed text-text-primary">
                {activePack.honest_metadata.notice[locale]}
              </p>

              {activePack.runner === "pyodide_lazy" &&
                activePack.honest_metadata.ready_for_execution &&
                (pyodideProgress.stage === "downloading" ||
                  pyodideProgress.stage === "initializing") && (
                  <div className="mt-2.5 space-y-1.5">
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
                        className="h-full rounded-full bg-accent-solid transition-all duration-150"
                        style={{
                          width: `${Math.max(4, pyodideProgress.percent)}%`,
                        }}
                      />
                    </div>
                    <p className="text-[11px] text-text-secondary">
                      {pyodideProgress.message[locale]}
                    </p>
                  </div>
                )}

              {activePack.runner === "pyodide_lazy" &&
                activePack.honest_metadata.ready_for_execution &&
                !isOnline &&
                pyodideProgress.stage !== "ready" && (
                  <p className="mt-2 inline-flex items-start gap-1.5 rounded-lg bg-status-warning/15 px-2.5 py-1.5 text-[11px] text-text-primary">
                    <WifiOff
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-warning-text"
                      aria-hidden="true"
                    />
                    <span>
                      {locale === "es"
                        ? `Sin conexión a internet: necesitas conexión la primera vez para descargar Pyodide (~${activePack.honest_metadata.initial_download_mb ?? 14} MB). Después funcionará offline.`
                        : `No internet connection: you need to be online once to download Pyodide (~${activePack.honest_metadata.initial_download_mb ?? 14} MB). It will work offline afterwards.`}
                    </span>
                  </p>
                )}

              <dl className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-text-secondary">
                <div>
                  <dt className="inline font-semibold text-text-primary">
                    {locale === "es" ? "Tiempo:" : "Timeout:"}{" "}
                  </dt>
                  <dd className="inline font-mono">
                    {activePack.limits.timeout_ms / 1000}s
                  </dd>
                </div>
                <div>
                  <dt className="inline font-semibold text-text-primary">
                    {locale === "es" ? "Memoria:" : "Memory:"}{" "}
                  </dt>
                  <dd className="inline font-mono">
                    {activePack.limits.memory_mb} MB
                  </dd>
                </div>
                <div>
                  <dt className="inline font-semibold text-text-primary">
                    {locale === "es" ? "Red:" : "Network:"}{" "}
                  </dt>
                  <dd className="inline">
                    {locale === "es" ? "deshabilitada" : "disabled"}
                  </dd>
                </div>
                <div>
                  <dt className="inline font-semibold text-text-primary">
                    {locale === "es" ? "Límite:" : "Rate limit:"}{" "}
                  </dt>
                  <dd className="inline font-mono">
                    {activePack.limits.rate_limit_per_min}/min
                  </dd>
                </div>
              </dl>
            </div>

            {/* Fundamentals Preset Banner (keeps saved sandbox draft untouched) */}
            {isPresetActive && presetCandidate && (
              <div
                role="status"
                aria-live="polite"
                className="flex flex-col gap-3 rounded-xl border border-accent/40 bg-accent/8 p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <p className="font-semibold text-accent-text">
                    {locale === "es"
                      ? `Ejemplo cargado desde Fundamentos · Módulo ${presetCandidate.module.order}: ${presetCandidate.module.title.es}`
                      : `Example loaded from Fundamentals · Module ${presetCandidate.module.order}: ${presetCandidate.module.title.en}`}
                  </p>
                  <p className="text-text-secondary">
                    {savedDraftForLang !== null
                      ? locale === "es"
                        ? "Tu borrador guardado en este lenguaje sigue intacto en IndexedDB."
                        : "Your saved draft for this language remains untouched in IndexedDB."
                      : locale === "es"
                        ? "Los cambios en este ejemplo no sobrescriben tu borrador del sandbox."
                        : "Edits to this example do not overwrite your sandbox draft."}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleExitPreset}
                    className="inline-flex min-h-9 items-center justify-center rounded-lg border border-border-subtle bg-bg-surface px-3 py-1.5 font-semibold text-text-primary transition-colors hover:border-accent"
                  >
                    {savedDraftForLang !== null
                      ? locale === "es"
                        ? "Volver a mi borrador"
                        : "Back to my draft"
                      : locale === "es"
                        ? "Salir del ejemplo"
                        : "Exit example"}
                  </button>
                  <Link
                    href={`/fundamentals?module=${presetCandidate.module.id}`}
                    className="inline-flex min-h-9 items-center justify-center rounded-lg bg-accent-solid px-3 py-1.5 font-semibold text-accent-foreground transition-opacity hover:opacity-95"
                  >
                    {locale === "es"
                      ? "Volver a Fundamentos"
                      : "Back to Fundamentals"}
                  </Link>
                </div>
              </div>
            )}

            {/* Editor utility bar */}
            <div className="overflow-hidden rounded-xl border border-border-subtle">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-elevated/70 px-3 py-2 text-[11px]">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold text-text-primary">
                    sandbox{activePack.file_extension}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 text-text-secondary"
                    aria-live="polite"
                  >
                    <Database className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {isPresetActive
                      ? locale === "es"
                        ? "Ejemplo de Fundamentos (borrador guardado intacto)"
                        : "Fundamentals example (saved draft intact)"
                      : saveState === "saving"
                        ? locale === "es"
                          ? "Guardando borrador..."
                          : "Saving draft..."
                        : saveState === "saved"
                          ? locale === "es"
                            ? "Borrador aislado guardado"
                            : "Isolated draft saved"
                          : locale === "es"
                            ? "Plantilla inicial"
                            : "Starter template"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleResetTemplate}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border-subtle bg-bg-surface px-2.5 py-1 font-medium text-text-primary transition-colors hover:border-accent"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {isPresetActive
                      ? locale === "es"
                        ? "Restaurar ejemplo"
                        : "Reset example"
                      : locale === "es"
                        ? "Restaurar plantilla"
                        : "Reset template"}
                  </span>
                </button>
              </div>

              <div className="h-72 sm:h-80">
                <DynamicCodeEditor
                  value={sandboxCode}
                  language={activePack.language_id}
                  fontSize={preferences.fontSize}
                  locale={locale}
                  onChange={handleCodeChange}
                />
              </div>
            </div>

            {/* Optional stdin + Primary Run CTA */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              {activePack.runner !== "html_css_iframe" &&
              activePack.runner !== "logic_only" ? (
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="sandbox-stdin"
                    className="mb-1 block text-xs font-semibold text-text-secondary"
                  >
                    {locale === "es"
                      ? "Entrada estándar opcional (stdin)"
                      : "Optional standard input (stdin)"}
                  </label>
                  <textarea
                    id="sandbox-stdin"
                    rows={2}
                    value={stdin}
                    onChange={(e) => setStdin(e.target.value)}
                    placeholder={
                      locale === "es"
                        ? "Escribe líneas de entrada si tu programa las lee..."
                        : "Enter input lines if your code reads stdin..."
                    }
                    className="w-full rounded-lg border border-border-subtle bg-bg-primary px-3 py-2 font-mono text-xs text-text-primary placeholder:text-text-secondary/70"
                  />
                </div>
              ) : (
                <div className="hidden flex-1 sm:block" />
              )}

              <button
                type="button"
                onClick={() => void handleExecute()}
                disabled={isRunning}
                className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-accent-solid px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-xs transition-opacity hover:opacity-95 disabled:opacity-60 sm:w-auto"
              >
                {isRunning ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                )}
                <span>
                  {getPrimaryActionLabel(
                    activePack,
                    locale,
                    isRunning,
                    activePack.runner === "pyodide_lazy"
                      ? pyodideProgress
                      : undefined,
                  )}
                </span>
              </button>
            </div>

            {/* Honest output / sandboxed preview panel */}
            <div
              role="region"
              aria-label={locale === "es" ? "Salida del sandbox" : "Sandbox output"}
              aria-live="polite"
              className="space-y-3 rounded-xl border border-border-subtle bg-bg-primary p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-primary">
                  <Terminal className="h-4 w-4 text-accent-text" aria-hidden="true" />
                  <span>
                    {activePack.runner === "html_css_iframe"
                      ? locale === "es"
                        ? "Vista previa aislada"
                        : "Isolated preview"
                      : locale === "es"
                        ? "Resultado de ejecución"
                        : "Execution output"}
                  </span>
                </span>

                {result && (
                  <span className="font-mono text-[11px] text-text-secondary">
                    {result.status} · {Math.round(result.durationMs)} ms
                  </span>
                )}
              </div>

              {!result && !preview && (
                <p className="text-xs text-text-secondary">
                  {locale === "es"
                    ? "Pulsa el botón principal para ejecutar código local (JavaScript o Python con Pyodide bajo demanda), renderizar la vista previa (HTML/CSS) o comprobar el estado real de este paquete."
                    : "Press the primary button to run local code (JavaScript or on-demand Python via Pyodide), render preview (HTML/CSS), or check this pack's real execution status."}
                </p>
              )}

              {honestNotice && (
                <div className="flex items-start gap-2 rounded-lg border border-status-warning/35 bg-status-warning/10 p-3 text-xs text-text-primary">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-status-warning-text"
                    aria-hidden="true"
                  />
                  <p className="min-w-0 leading-relaxed">
                    {honestNotice[locale]}
                  </p>
                </div>
              )}

              {rateLimited && (
                <div className="flex items-start gap-2 rounded-lg border border-status-error/35 bg-status-error/10 p-3 text-xs text-text-primary">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-status-error-text"
                    aria-hidden="true"
                  />
                  <p>
                    {locale === "es"
                      ? "Se alcanzó temporalmente el límite de ejecuciones. Espera unos segundos."
                      : "Execution rate limit temporarily reached. Please wait a few seconds."}
                  </p>
                </div>
              )}

              {preview?.kind === "html_css_iframe" && (
                <div className="space-y-2">
                  <p className="text-[11px] text-text-secondary">
                    {locale === "es"
                      ? 'Aislado con sandbox="allow-scripts" (sin allow-same-origin) y CSP sin red.'
                      : 'Isolated with sandbox="allow-scripts" (no allow-same-origin) and network-blocked CSP.'}
                  </p>
                  <iframe
                    title={
                      locale === "es"
                        ? "Vista previa aislada de HTML y CSS"
                        : "Isolated HTML and CSS preview"
                    }
                    srcDoc={preview.srcDoc}
                    sandbox="allow-scripts"
                    referrerPolicy="no-referrer"
                    allow=""
                    className="h-72 w-full rounded-lg border border-border-subtle bg-white"
                  />
                  {preview.warnings.length > 0 && (
                    <ul className="list-disc space-y-1 pl-4 text-[11px] text-status-warning-text">
                      {preview.warnings.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {result &&
                preview?.kind !== "html_css_iframe" &&
                activePack.honest_metadata.ready_for_execution && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      {result.status === "passed" ? (
                        <>
                          <CheckCircle2
                            className="h-4 w-4 text-status-success-text"
                            aria-hidden="true"
                          />
                          <span className="text-status-success-text">
                            {locale === "es"
                              ? "Ejecución completada"
                              : "Execution completed"}
                          </span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle
                            className="h-4 w-4 text-status-error-text"
                            aria-hidden="true"
                          />
                          <span className="text-status-error-text">
                            {result.status}
                          </span>
                        </>
                      )}
                    </div>

                    {result.stdout && (
                      <div>
                        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
                          stdout
                        </p>
                        <pre className="max-h-56 overflow-auto rounded-lg border border-border-subtle bg-bg-surface p-3 font-mono text-xs text-text-primary">
                          {result.stdout}
                        </pre>
                      </div>
                    )}

                    {result.stderr && (
                      <div>
                        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-status-error-text">
                          stderr
                        </p>
                        <pre className="max-h-56 overflow-auto rounded-lg border border-status-error/30 bg-status-error/10 p-3 font-mono text-xs text-text-primary">
                          {result.stderr}
                        </pre>
                      </div>
                    )}

                    {!result.stdout && !result.stderr && (
                      <p className="font-mono text-xs text-text-secondary">
                        {activePack.language_id === "python"
                          ? locale === "es"
                            ? "(Sin salida impresa. Usa print(...) para mostrar resultados.)"
                            : "(No output printed. Use print(...) to print results.)"
                          : locale === "es"
                            ? "(Sin salida impresa. Usa console.log(...) para mostrar resultados.)"
                            : "(No output printed. Use console.log(...) to print results.)"}
                      </p>
                    )}

                    {result.truncated && (
                      <p className="text-[11px] font-medium text-status-warning-text">
                        {locale === "es"
                          ? "La salida fue truncada por superar el límite de tamaño del paquete."
                          : "Output was truncated because it exceeded the pack size limit."}
                      </p>
                    )}
                  </div>
                )}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
