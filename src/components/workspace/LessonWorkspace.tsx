"use client";

import {
  BookOpen,
  Bot,
  Check,
  Code2,
  Database,
  Globe,
  Loader2,
  Monitor,
  Moon,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Terminal,
  Type,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  DESKTOP_NAV_ITEMS,
  OfflineBanner,
  useAppPreferences,
} from "@/components/shell";
import type {
  ExecutionResult,
  FontSizePreference,
  LessonProgress,
  LocalizedText,
  ThemePreference,
  UniversalAdapterLanguage,
  UniversalLesson,
} from "@/lib/contracts";
import {
  getDefaultLanguagePackRegistry,
  type LanguagePackManifest,
  type PyodideLoadProgress,
  SSR_IDLE_PYODIDE_PROGRESS,
} from "@/lib/execution";
import { getProgressRepository } from "@/lib/storage";
import { matchLocalErrorHints } from "@/lib/workspace/error-hints";
import {
  executeUniversalLesson,
  getWorkspacePyodideRunner,
} from "@/lib/workspace/lesson-runner";
import type { CodeEditorHandle } from "./CodeEditor";
import { LanguageSelector } from "./LanguageSelector";
import { LessonPanel } from "./LessonPanel";
import { MobileBottomNav } from "./MobileBottomNav";
import { MobileSymbolBar } from "./MobileSymbolBar";
import { OutputPanel, type OutputSubTab } from "./OutputPanel";
import {
  EMPTY_TUTOR_SESSION,
  TutorPanel,
  type TutorSessionState,
} from "./TutorPanel";
import {
  CodeEditorSkeleton,
  InteractiveWidgetSkeleton,
  OutputPanelSkeleton,
} from "./WorkspaceSkeletons";

const DynamicCodeEditor = dynamic(
  () => import("./CodeEditor").then((mod) => mod.CodeEditor),
  {
    ssr: false,
    loading: () => <CodeEditorSkeleton />,
  },
);

type MobileTab = "learn" | "code" | "output" | "tutor";
type DesktopLeftTab = "lesson" | "tutor";
type SaveState = "idle" | "saving" | "saved";

interface LessonWorkspaceProps {
  lesson: UniversalLesson;
  allLessons: readonly UniversalLesson[];
  previousLesson: UniversalLesson | null;
  nextLesson: UniversalLesson | null;
}

const FONT_SIZES: readonly FontSizePreference[] = ["sm", "md", "lg", "xl"];
const THEME_CYCLE: readonly ThemePreference[] = ["system", "light", "dark"];

function draftKey(lessonId: string, language: UniversalAdapterLanguage): string {
  return `${lessonId}::${language}`;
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

export function LessonWorkspace({
  lesson,
  previousLesson,
  nextLesson,
}: LessonWorkspaceProps) {
  // User preferences persisted globally via AppPreferencesProvider -> ProgressRepository
  const { preferences, updatePreferences, isOnline } = useAppPreferences();
  const pyodideProgress = useSyncExternalStore(
    subscribePyodideState,
    getPyodideSnapshot,
    getPyodideServerSnapshot,
  );
  const locale = preferences.locale;
  const theme = preferences.theme;
  const fontSize = preferences.fontSize;
  const [showSettings, setShowSettings] = useState<boolean>(false);

  // Language adapter & code state
  const [selectedLanguage, setSelectedLanguage] =
    useState<UniversalAdapterLanguage>("javascript");
  const [codeByLanguage, setCodeByLanguage] = useState<
    Record<UniversalAdapterLanguage, string>
  >({
    javascript: lesson.adapters.javascript.starter,
    python: lesson.adapters.python.starter,
    rust: lesson.adapters.rust.starter,
  });
  const [comparingReference, setComparingReference] = useState<boolean>(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [draftsLoaded, setDraftsLoaded] = useState<boolean>(false);

  // Execution state
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [execution, setExecution] = useState<ExecutionResult | null>(null);
  const [cacheHit, setCacheHit] = useState<boolean>(false);
  const [honestNotice, setHonestNotice] = useState<LocalizedText | undefined>(
    undefined,
  );
  const [testLogs, setTestLogs] = useState<
    Record<string, { stdout: string; stderr: string }>
  >({});
  const [customStdin, setCustomStdin] = useState<string>(
    lesson.testCases[0]?.input ?? "",
  );
  const [customOutput, setCustomOutput] = useState<ExecutionResult | null>(null);

  // Progress state
  const [progressList, setProgressList] = useState<LessonProgress[]>([]);

  // Navigation & layout state
  const [isDesktop, setIsDesktop] = useState<boolean | null>(null);
  const [mobileTab, setMobileTab] = useState<MobileTab>("learn");
  const [desktopLeftTab, setDesktopLeftTab] =
    useState<DesktopLeftTab>("lesson");
  const [tutorSession, setTutorSession] =
    useState<TutorSessionState>(EMPTY_TUTOR_SESSION);
  const [outputSubTab, setOutputSubTab] = useState<OutputSubTab>("tests");
  const [keyboardOffsetPx, setKeyboardOffsetPx] = useState<number>(0);

  // Resizable desktop split-pane percentages
  const [leftPanePercent, setLeftPanePercent] = useState<number>(44);
  const [editorPanePercent, setEditorPanePercent] = useState<number>(58);

  const desktopContainerRef = useRef<HTMLDivElement>(null);
  const rightPaneContainerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<CodeEditorHandle | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cursorOffsetRef = useRef<number | undefined>(undefined);

  // Language pack registry metadata
  const packsMap = useMemo(() => {
    const registry = getDefaultLanguagePackRegistry();
    return {
      javascript: registry.getByLanguageId("javascript"),
      python: registry.getByLanguageId("python"),
      rust: registry.getByLanguageId("rust"),
    } satisfies Record<
      UniversalAdapterLanguage,
      LanguagePackManifest | undefined
    >;
  }, []);

  const activeAdapter = lesson.adapters[selectedLanguage];
  const activePack = packsMap[selectedLanguage];
  const canRunLocally = Boolean(
    (activePack?.status === "local_instant" ||
      activePack?.status === "local_on_demand") &&
      activePack.honest_metadata.ready_for_execution,
  );

  const activeCode = comparingReference
    ? activeAdapter.referenceSolution
    : codeByLanguage[selectedLanguage];

  const isLessonCompleted = useMemo(
    () =>
      progressList.some(
        (p) => p.lessonId === lesson.id && p.status === "completed",
      ),
    [progressList, lesson.id],
  );

  // Local errorHints translator
  const translatedHints = useMemo(
    () =>
      matchLocalErrorHints({
        language: selectedLanguage,
        errorHints: activeAdapter.errorHints,
        code: codeByLanguage[selectedLanguage],
        execution,
      }),
    [selectedLanguage, activeAdapter.errorHints, codeByLanguage, execution],
  );

  // 1. Hydrate saved drafts and lesson progress from IndexedDB
  useEffect(() => {
    let cancelled = false;

    async function hydrateFromStorage() {
      try {
        const repo = getProgressRepository();
        const [jsDraft, pyDraft, rsDraft, allProgress] = await Promise.all([
          repo.getDraft(draftKey(lesson.id, "javascript")),
          repo.getDraft(draftKey(lesson.id, "python")),
          repo.getDraft(draftKey(lesson.id, "rust")),
          repo.listProgress(),
        ]);

        if (cancelled) return;

        setCodeByLanguage({
          javascript: jsDraft?.code ?? lesson.adapters.javascript.starter,
          python: pyDraft?.code ?? lesson.adapters.python.starter,
          rust: rsDraft?.code ?? lesson.adapters.rust.starter,
        });
        setProgressList(allProgress);
        setDraftsLoaded(true);
      } catch {
        if (!cancelled) {
          setDraftsLoaded(true);
        }
      }
    }

    void hydrateFromStorage();

    return () => {
      cancelled = true;
    };
  }, [lesson]);

  // Detect desktop/landscape tablet (>= 1024px) to guarantee a single mounted CodeMirror instance
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktop(mql.matches);
    sync();
    mql.addEventListener("change", sync);
    return () => mql.removeEventListener("change", sync);
  }, []);

  // Track mobile software keyboard height via visualViewport for Quick Symbol Bar
  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;
    const vv = window.visualViewport;
    const updateOffset = () => {
      const keyboardHeight = Math.max(
        0,
        window.innerHeight - vv.height - vv.offsetTop,
      );
      setKeyboardOffsetPx(keyboardHeight > 80 ? Math.round(keyboardHeight) : 0);
    };
    vv.addEventListener("resize", updateOffset);
    vv.addEventListener("scroll", updateOffset);
    return () => {
      vv.removeEventListener("resize", updateOffset);
      vv.removeEventListener("scroll", updateOffset);
    };
  }, []);

  // Cleanup pending autosave timer on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  // Auto-save code drafts to IndexedDB (debounced)
  const scheduleDraftSave = useCallback(
    (
      lang: UniversalAdapterLanguage,
      nextCode: string,
      cursorOffset?: number,
    ) => {
      if (!draftsLoaded) return;
      setSaveState("saving");
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = setTimeout(async () => {
        try {
          const repo = getProgressRepository();
          await repo.saveDraft({
            lessonId: draftKey(lesson.id, lang),
            packId: lesson.adapters[lang].packId,
            code: nextCode,
            cursorOffset,
            updatedAt: new Date().toISOString(),
          });
          setSaveState("saved");
        } catch {
          setSaveState("idle");
        }
      }, 450);
    },
    [draftsLoaded, lesson],
  );

  const handleCodeChange = useCallback(
    (nextCode: string, cursorOffset?: number) => {
      if (comparingReference) return;
      cursorOffsetRef.current = cursorOffset;
      setCodeByLanguage((prev) => ({
        ...prev,
        [selectedLanguage]: nextCode,
      }));
      scheduleDraftSave(selectedLanguage, nextCode, cursorOffset);
    },
    [comparingReference, selectedLanguage, scheduleDraftSave],
  );

  const handleResetStarter = useCallback(async () => {
    const starter = lesson.adapters[selectedLanguage].starter;
    setComparingReference(false);
    setCodeByLanguage((prev) => ({
      ...prev,
      [selectedLanguage]: starter,
    }));
    scheduleDraftSave(selectedLanguage, starter, 0);
  }, [lesson, selectedLanguage, scheduleDraftSave]);

  const handleSelectLanguage = useCallback((lang: UniversalAdapterLanguage) => {
    setSelectedLanguage(lang);
    setComparingReference(false);
    setExecution(null);
    setHonestNotice(undefined);
    setCustomOutput(null);
  }, []);

  // Execute code & persist progress
  const handleRunTests = useCallback(async () => {
    if (isRunning) return;
    setIsRunning(true);
    setHonestNotice(undefined);
    setOutputSubTab("tests");

    // On mobile, switch to Output tab so user sees results immediately
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileTab("output");
    }

    try {
      const codeToRun = comparingReference
        ? activeAdapter.referenceSolution
        : codeByLanguage[selectedLanguage];

      const response = await executeUniversalLesson({
        lesson,
        language: selectedLanguage,
        code: codeToRun,
      });

      setExecution(response.result);
      setCacheHit(response.cacheHit);
      setHonestNotice(response.honestNotice);
      setTestLogs(response.testLogs);

      // Persist progress only for actual runnable local executions (skip offline/load notices)
      if (canRunLocally && !response.rateLimited && !response.honestNotice) {
        try {
          const repo = getProgressRepository();
          const existing = await repo.getProgress(lesson.id);
          const nowIso = new Date().toISOString();
          const passedAll =
            response.result.status === "passed" &&
            response.result.passedTests === response.result.totalTests &&
            response.result.totalTests > 0;

          await repo.saveProgress({
            lessonId: lesson.id,
            packId: activeAdapter.packId,
            status:
              passedAll || existing?.status === "completed"
                ? "completed"
                : "in_progress",
            attempts: (existing?.attempts ?? 0) + 1,
            passedTests: Math.max(
              existing?.passedTests ?? 0,
              response.result.passedTests,
            ),
            totalTests: response.result.totalTests,
            completedAt:
              existing?.completedAt ?? (passedAll ? nowIso : null),
            updatedAt: nowIso,
          });

          const updated = await repo.listProgress();
          setProgressList(updated);
        } catch {
          // Non-blocking persistence error
        }
      }
    } finally {
      setIsRunning(false);
    }
  }, [
    isRunning,
    comparingReference,
    activeAdapter,
    codeByLanguage,
    selectedLanguage,
    lesson,
    canRunLocally,
  ]);

  const handleRunCustomStdin = useCallback(async () => {
    if (isRunning || !canRunLocally) return;
    setIsRunning(true);
    try {
      const codeToRun = comparingReference
        ? activeAdapter.referenceSolution
        : codeByLanguage[selectedLanguage];
      const response = await executeUniversalLesson({
        lesson,
        language: selectedLanguage,
        code: codeToRun,
        customStdin,
        bypassCache: true,
      });
      setCustomOutput(response.result);
      setHonestNotice(response.honestNotice);
    } finally {
      setIsRunning(false);
    }
  }, [
    isRunning,
    canRunLocally,
    comparingReference,
    activeAdapter,
    codeByLanguage,
    selectedLanguage,
    lesson,
    customStdin,
  ]);

  // Desktop split-pane horizontal drag (left vs right)
  const startHorizontalResize = (e: ReactPointerEvent<HTMLDivElement>) => {
    const container = desktopContainerRef.current;
    if (!container) return;
    e.preventDefault();
    const rect = container.getBoundingClientRect();

    const onMove = (moveEvent: PointerEvent) => {
      const ratio = ((moveEvent.clientX - rect.left) / rect.width) * 100;
      setLeftPanePercent(Math.min(65, Math.max(28, ratio)));
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Desktop split-pane vertical drag (editor vs output)
  const startVerticalResize = (e: ReactPointerEvent<HTMLDivElement>) => {
    const container = rightPaneContainerRef.current;
    if (!container) return;
    e.preventDefault();
    const rect = container.getBoundingClientRect();

    const onMove = (moveEvent: PointerEvent) => {
      const ratio = ((moveEvent.clientY - rect.top) / rect.height) * 100;
      setEditorPanePercent(Math.min(75, Math.max(30, ratio)));
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleHorizontalSeparatorKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setLeftPanePercent((p) => Math.max(28, p - 3));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setLeftPanePercent((p) => Math.min(65, p + 3));
    }
  };

  const handleVerticalSeparatorKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setEditorPanePercent((p) => Math.max(30, p - 4));
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setEditorPanePercent((p) => Math.min(75, p + 4));
    }
  };

  const cycleTheme = () => {
    const idx = THEME_CYCLE.indexOf(theme);
    const next = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length] ?? "system";
    void updatePreferences({ theme: next });
  };

  const cycleFontSize = () => {
    const idx = FONT_SIZES.indexOf(fontSize);
    const next = FONT_SIZES[(idx + 1) % FONT_SIZES.length] ?? "md";
    void updatePreferences({ fontSize: next });
  };

  const toggleLocale = () => {
    void updatePreferences({ locale: locale === "es" ? "en" : "es" });
  };

  // Shared editor section markup (used in both desktop & mobile layouts)
  const editorPanelContent = (
    <div className="flex h-full min-h-0 flex-col bg-bg-surface">
      <LanguageSelector
        selectedLanguage={selectedLanguage}
        packs={packsMap}
        locale={locale}
        comparingReference={comparingReference}
        onSelectLanguage={handleSelectLanguage}
        onToggleReference={() => setComparingReference((prev) => !prev)}
        pyodideProgress={pyodideProgress}
        isOnline={isOnline}
      />

      {/* Editor utility strip: filename, autosave status, reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-elevated/60 px-2.5 py-1.5 text-[11px] sm:px-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-mono font-semibold text-text-primary">
            main{activePack?.file_extension ?? ".js"}
          </span>
          {comparingReference ? (
            <span className="rounded bg-accent/15 px-1.5 py-0.5 font-medium text-accent">
              {locale === "es" ? "Solución (solo lectura)" : "Reference (read-only)"}
            </span>
          ) : (
            <span
              className="inline-flex items-center gap-1 text-text-secondary"
              aria-live="polite"
            >
              <Database className="h-3 w-3 shrink-0" aria-hidden="true" />
              {saveState === "saving"
                ? locale === "es"
                  ? "Guardando..."
                  : "Saving..."
                : saveState === "saved"
                  ? locale === "es"
                    ? "Guardado"
                    : "Saved"
                  : locale === "es"
                    ? "Borrador local"
                    : "Local draft"}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => void handleResetStarter()}
          className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 font-medium text-text-secondary transition-colors hover:bg-bg-surface hover:text-text-primary"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          <span>{locale === "es" ? "Reiniciar" : "Reset"}</span>
        </button>
      </div>

      {/* CodeMirror 6 instance */}
      <div className="min-h-0 flex-1">
        <DynamicCodeEditor
          editorRef={editorRef}
          value={activeCode}
          language={selectedLanguage}
          fontSize={fontSize}
          locale={locale}
          readOnly={comparingReference}
          onChange={handleCodeChange}
        />
      </div>
    </div>
  );

  const outputPanelContent = (
    <OutputPanel
      locale={locale}
      testCases={lesson.testCases}
      execution={execution}
      isRunning={isRunning}
      cacheHit={cacheHit}
      honestNotice={honestNotice}
      translatedHints={translatedHints}
      testLogs={testLogs}
      canRunLocally={canRunLocally}
      customStdin={customStdin}
      onChangeCustomStdin={setCustomStdin}
      onRunCustomStdin={() => void handleRunCustomStdin()}
      customOutput={customOutput}
      activeSubTab={outputSubTab}
      onChangeSubTab={setOutputSubTab}
      selectedLanguage={selectedLanguage}
      pyodideProgress={pyodideProgress}
    />
  );

  const tutorPanelContent = (
    <TutorPanel
      lesson={lesson}
      packId={activeAdapter.packId}
      language={selectedLanguage}
      locale={locale}
      userCode={activeCode}
      lastExecution={execution}
      session={tutorSession}
      onUpdateSession={setTutorSession}
    />
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-bg-primary text-text-primary">
      {/* Skip link for WCAG AA keyboard navigation */}
      <a
        href="#workspace-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-accent-foreground"
      >
        {locale === "es"
          ? "Saltar al contenido principal"
          : "Skip to main content"}
      </a>

      {/* Top Workspace Header — guaranteed no clipped primary buttons at 360px */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border-subtle bg-bg-surface px-2.5 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Link
            href="/"
            aria-label={locale === "es" ? "Inicio CodeLearn" : "CodeLearn Home"}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <Code2 className="h-4 w-4" aria-hidden="true" />
          </Link>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="shrink-0 font-mono text-[11px] font-semibold text-accent">
                L{lesson.order}
              </span>
              <span className="truncate text-xs font-semibold text-text-primary sm:text-sm">
                {lesson.title[locale]}
              </span>
            </div>
          </div>
        </div>

        {/* Right controls — shrink-0 keeps primary Run CTA always visible at 360px */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Desktop quick links to the 4 main views */}
          <nav
            aria-label={
              locale === "es" ? "Secciones principales" : "Main sections"
            }
            className="hidden items-center gap-1 pr-1 xl:flex"
          >
            {DESKTOP_NAV_ITEMS.map(({ href, label }) => {
              const isRuta = href === "/";
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={isRuta ? "page" : undefined}
                  className={`rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                    isRuta
                      ? "bg-accent/12 font-semibold text-accent-text"
                      : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
                  }`}
                >
                  {label[locale]}
                </Link>
              );
            })}
          </nav>

          {/* Desktop inline controls */}
          <div className="hidden items-center gap-1.5 md:flex">
            <button
              type="button"
              onClick={cycleFontSize}
              aria-label={
                locale === "es"
                  ? `Tamaño de fuente: ${fontSize}`
                  : `Font size: ${fontSize}`
              }
              title={
                locale === "es" ? "Cambiar tamaño de fuente" : "Change font size"
              }
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-border-subtle bg-bg-elevated px-2.5 text-xs font-medium text-text-primary hover:border-accent"
            >
              <Type className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="uppercase">{fontSize}</span>
            </button>

            <button
              type="button"
              onClick={cycleTheme}
              aria-label={
                locale === "es"
                  ? `Tema visual: ${theme}`
                  : `Visual theme: ${theme}`
              }
              title={locale === "es" ? "Cambiar tema" : "Toggle theme"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated text-text-primary hover:border-accent"
            >
              {theme === "dark" ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : theme === "light" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Monitor className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleLocale}
              aria-label={
                locale === "es"
                  ? "Cambiar idioma a inglés"
                  : "Switch language to Spanish"
              }
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-border-subtle bg-bg-elevated px-2.5 text-xs font-semibold uppercase text-text-primary hover:border-accent"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{locale}</span>
            </button>
          </div>

          {/* Mobile compact settings toggle */}
          <button
            type="button"
            onClick={() => setShowSettings((prev) => !prev)}
            aria-expanded={showSettings}
            aria-label={
              locale === "es"
                ? "Ajustes de tema, fuente e idioma"
                : "Theme, font, and language settings"
            }
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated text-text-primary md:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>

          {/* Primary Run CTA — always visible & never clipped down to 360px */}
          <button
            type="button"
            onClick={() => void handleRunTests()}
            disabled={isRunning}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-accent-foreground shadow-xs transition-opacity hover:opacity-95 disabled:opacity-60 sm:px-4"
          >
            {isRunning ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            )}
            <span>
              {isRunning
                ? selectedLanguage === "python" &&
                  pyodideProgress.stage === "downloading"
                  ? locale === "es"
                    ? "Descargando"
                    : "Downloading"
                  : selectedLanguage === "python" &&
                      pyodideProgress.stage === "initializing"
                    ? locale === "es"
                      ? "Cargando"
                      : "Loading"
                    : locale === "es"
                      ? "Ejecutando"
                      : "Running"
                : locale === "es"
                  ? "Ejecutar"
                  : "Run"}
            </span>
          </button>
        </div>
      </header>

      {/* Discreet real browser offline status banner */}
      <OfflineBanner />

      {/* Mobile collapsible settings strip (font size, theme, ES/EN) */}
      {showSettings && (
        <div
          role="region"
          aria-label={locale === "es" ? "Preferencias visuales" : "Display settings"}
          className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-elevated px-3 py-2 md:hidden"
        >
          <div className="flex items-center gap-1">
            <span className="text-[11px] font-medium text-text-secondary">
              {locale === "es" ? "Fuente:" : "Font:"}
            </span>
            {FONT_SIZES.map((size) => (
              <button
                key={size}
                type="button"
                aria-pressed={fontSize === size}
                onClick={() => void updatePreferences({ fontSize: size })}
                className={`rounded px-2 py-1 text-[11px] font-semibold uppercase ${
                  fontSize === size
                    ? "bg-accent text-accent-foreground"
                    : "bg-bg-surface text-text-primary"
                }`}
              >
                {size}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={cycleTheme}
              className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-bg-surface px-2 py-1 text-[11px] font-medium text-text-primary"
            >
              {theme === "dark" ? (
                <Moon className="h-3 w-3" aria-hidden="true" />
              ) : theme === "light" ? (
                <Sun className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Monitor className="h-3 w-3" aria-hidden="true" />
              )}
              <span className="capitalize">{theme}</span>
            </button>

            <button
              type="button"
              onClick={toggleLocale}
              className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-bg-surface px-2 py-1 text-[11px] font-semibold uppercase text-text-primary"
            >
              <Globe className="h-3 w-3" aria-hidden="true" />
              <span>{locale}</span>
            </button>
          </div>
        </div>
      )}

      {/* Mobile clean top tabs: Aprender | Código | Salida | Tutor (< lg, fits from 360px) */}
      <div
        role="tablist"
        aria-label={
          locale === "es"
            ? "Secciones del espacio de práctica"
            : "Workspace sections"
        }
        className="grid shrink-0 grid-cols-4 border-b border-border-subtle bg-bg-surface lg:hidden"
      >
        {(
          [
            {
              id: "learn" as const,
              label: locale === "es" ? "Aprender" : "Learn",
              Icon: BookOpen,
            },
            {
              id: "code" as const,
              label: locale === "es" ? "Código" : "Code",
              Icon: Code2,
            },
            {
              id: "output" as const,
              label: locale === "es" ? "Salida" : "Output",
              Icon: Terminal,
            },
            {
              id: "tutor" as const,
              label: "Tutor",
              Icon: Bot,
            },
          ] as const
        ).map(({ id, label, Icon }) => {
          const selected = mobileTab === id;
          return (
            <button
              key={id}
              id={`mobile-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`mobile-panel-${id}`}
              onClick={() => {
                setMobileTab(id);
              }}
              className={`inline-flex h-11 min-w-0 items-center justify-center gap-1 border-b-2 px-1 text-[11px] font-semibold transition-colors sm:gap-1.5 sm:px-2 sm:text-xs ${
                selected
                  ? "border-accent text-accent"
                  : "border-transparent text-text-secondary hover:text-text-primary"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{label}</span>
              {id === "output" && execution && (
                <span
                  className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[10px] font-bold ${
                    execution.status === "passed"
                      ? "bg-status-success/15 text-status-success"
                      : "bg-status-error/15 text-status-error"
                  }`}
                >
                  {execution.status === "passed" ? (
                    <Check className="h-2.5 w-2.5" aria-hidden="true" />
                  ) : (
                    `${execution.passedTests}/${execution.totalTests}`
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main adaptive workspace area */}
      <main id="workspace-main" className="min-h-0 flex-1 overflow-hidden">
        {isDesktop === null ? (
          <div className="grid h-full grid-cols-1 gap-4 p-4 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <InteractiveWidgetSkeleton />
            </div>
            <div className="flex flex-col gap-4 lg:col-span-7">
              <div className="flex-1 overflow-hidden rounded-xl border border-border-subtle bg-bg-surface">
                <CodeEditorSkeleton />
              </div>
              <div className="h-44 overflow-hidden rounded-xl border border-border-subtle bg-bg-surface">
                <OutputPanelSkeleton />
              </div>
            </div>
          </div>
        ) : isDesktop ? (
          /* DESKTOP / LANDSCAPE TABLET: Resizable split-pane (>= lg) */
          <div
            ref={desktopContainerRef}
            className="flex h-full min-h-0"
          >
            {/* Left pane: Lesson or Socratic Tutor tabs */}
            <div
              style={{ width: `${leftPanePercent}%` }}
              className="flex h-full min-w-[280px] flex-col overflow-hidden"
            >
              <div
                role="tablist"
                aria-label={
                  locale === "es"
                    ? "Panel izquierdo: lección o tutor socrático"
                    : "Left pane: lesson or Socratic tutor"
                }
                className="grid shrink-0 grid-cols-2 border-b border-border-subtle bg-bg-surface"
              >
                <button
                  id="desktop-tab-lesson"
                  type="button"
                  role="tab"
                  aria-selected={desktopLeftTab === "lesson"}
                  aria-controls="desktop-panel-lesson"
                  onClick={() => setDesktopLeftTab("lesson")}
                  className={`inline-flex h-10 items-center justify-center gap-1.5 border-b-2 px-3 text-xs font-semibold transition-colors ${
                    desktopLeftTab === "lesson"
                      ? "border-accent text-accent"
                      : "border-transparent text-text-secondary hover:text-text-primary"
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{locale === "es" ? "Lección" : "Lesson"}</span>
                </button>
                <button
                  id="desktop-tab-tutor"
                  type="button"
                  role="tab"
                  aria-selected={desktopLeftTab === "tutor"}
                  aria-controls="desktop-panel-tutor"
                  onClick={() => setDesktopLeftTab("tutor")}
                  className={`inline-flex h-10 items-center justify-center gap-1.5 border-b-2 px-3 text-xs font-semibold transition-colors ${
                    desktopLeftTab === "tutor"
                      ? "border-accent text-accent"
                      : "border-transparent text-text-secondary hover:text-text-primary"
                  }`}
                >
                  <Bot className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {locale === "es" ? "Tutor socrático" : "Socratic tutor"}
                  </span>
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-hidden">
                {desktopLeftTab === "lesson" ? (
                  <div
                    id="desktop-panel-lesson"
                    role="tabpanel"
                    aria-labelledby="desktop-tab-lesson"
                    className="h-full overflow-hidden"
                  >
                    <LessonPanel
                      lesson={lesson}
                      locale={locale}
                      isCompleted={isLessonCompleted}
                      previousLesson={previousLesson}
                      nextLesson={nextLesson}
                    />
                  </div>
                ) : (
                  <div
                    id="desktop-panel-tutor"
                    role="tabpanel"
                    aria-labelledby="desktop-tab-tutor"
                    className="h-full overflow-hidden"
                  >
                    {tutorPanelContent}
                  </div>
                )}
              </div>
            </div>

            {/* Resizable horizontal separator */}
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label={
                locale === "es"
                  ? "Redimensionar panel de lección y editor"
                  : "Resize lesson and editor panes"
              }
              aria-valuemin={28}
              aria-valuemax={65}
              aria-valuenow={Math.round(leftPanePercent)}
              tabIndex={0}
              onPointerDown={startHorizontalResize}
              onKeyDown={handleHorizontalSeparatorKey}
              className="group flex w-2 shrink-0 cursor-col-resize items-center justify-center border-x border-border-subtle bg-bg-elevated/60 transition-colors hover:bg-accent/20"
            >
              <span className="h-8 w-0.5 rounded-full bg-text-secondary/40 group-hover:bg-accent" />
            </div>

            {/* Right pane: Top CodeMirror 6 + Bottom Output/Tests/Preview */}
            <div
              ref={rightPaneContainerRef}
              style={{ width: `${100 - leftPanePercent}%` }}
              className="flex h-full min-w-[320px] flex-1 flex-col overflow-hidden"
            >
              <div
                style={{ height: `${editorPanePercent}%` }}
                className="min-h-[160px] overflow-hidden"
              >
                {editorPanelContent}
              </div>

              {/* Resizable vertical separator */}
              <div
                role="separator"
                aria-orientation="horizontal"
                aria-label={
                  locale === "es"
                    ? "Redimensionar editor y panel de salida"
                    : "Resize editor and output panes"
                }
                aria-valuemin={30}
                aria-valuemax={75}
                aria-valuenow={Math.round(editorPanePercent)}
                tabIndex={0}
                onPointerDown={startVerticalResize}
                onKeyDown={handleVerticalSeparatorKey}
                className="group flex h-2 shrink-0 cursor-row-resize items-center justify-center border-y border-border-subtle bg-bg-elevated/60 transition-colors hover:bg-accent/20"
              >
                <span className="h-0.5 w-10 rounded-full bg-text-secondary/40 group-hover:bg-accent" />
              </div>

              <div
                style={{ height: `${100 - editorPanePercent}%` }}
                className="min-h-[140px] flex-1 overflow-hidden"
              >
                {outputPanelContent}
              </div>
            </div>
          </div>
        ) : (
          /* MOBILE (< lg, verified from 360px) */
          <div
            className={`flex h-full min-h-0 flex-col ${
              mobileTab === "code" ? "pb-[108px]" : "pb-14"
            }`}
          >
            {mobileTab === "learn" && (
              <div
                id="mobile-panel-learn"
                role="tabpanel"
                aria-labelledby="mobile-tab-learn"
                className="min-h-0 flex-1 overflow-hidden"
              >
                <LessonPanel
                  lesson={lesson}
                  locale={locale}
                  isCompleted={isLessonCompleted}
                  previousLesson={previousLesson}
                  nextLesson={nextLesson}
                />
              </div>
            )}

            {mobileTab === "code" && (
              <div
                id="mobile-panel-code"
                role="tabpanel"
                aria-labelledby="mobile-tab-code"
                className="min-h-0 flex-1 overflow-hidden"
              >
                {editorPanelContent}
              </div>
            )}

            {mobileTab === "output" && (
              <div
                id="mobile-panel-output"
                role="tabpanel"
                aria-labelledby="mobile-tab-output"
                className="min-h-0 flex-1 overflow-hidden"
              >
                {outputPanelContent}
              </div>
            )}

            {mobileTab === "tutor" && (
              <div
                id="mobile-panel-tutor"
                role="tabpanel"
                aria-labelledby="mobile-tab-tutor"
                className="min-h-0 flex-1 overflow-hidden"
              >
                {tutorPanelContent}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile fixed quick-symbol bar above keyboard/nav when in Code tab */}
      {mobileTab === "code" && (
        <MobileSymbolBar
          locale={locale}
          disabled={comparingReference}
          keyboardOffsetPx={keyboardOffsetPx}
          onInsertPair={(open, close) =>
            editorRef.current?.insertPair(open, close)
          }
          onInsertText={(text) => editorRef.current?.insertText(text)}
          onInsertIndent={() => editorRef.current?.insertIndent()}
          onUndo={() => editorRef.current?.undoChange()}
        />
      )}

      {/* Mobile fixed bottom navigation: Ruta, Práctica, Explorar, Progreso */}
      <MobileBottomNav activeSection="ruta" locale={locale} />
    </div>
  );
}
