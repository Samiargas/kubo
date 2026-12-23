"use client";

import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Database,
  Download,
  Flame,
  Globe,
  Loader2,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Type,
  Upload,
  Volume2,
  VolumeX,
} from "lucide-react";
import Link from "next/link";
import {
  type ChangeEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppShell, useAppPreferences, useAuthSync } from "@/components/shell";
import { AccountSyncCard } from "./AccountSyncCard";
import {
  FUNDAMENTALS_BLOCKS,
  type FundamentalsModule,
  getAllFundamentalsModules,
} from "@/content/fundamentals-guide";
import type {
  FontSizePreference,
  LessonDraft,
  LessonProgress,
  Locale,
  ThemePreference,
  UniversalLesson,
} from "@/lib/contracts";
import {
  calculateFundamentalsStats,
  calculateLocalActivityStats,
  exportRepositoryBackup,
  getLessonDisplayStatus,
  getProgressRepository,
  importRepositoryBackup,
  MAX_BACKUP_BYTES,
  resetLearningProgress,
  toLocalDateKey,
} from "@/lib/storage";
import { THEME_COLORS } from "@/lib/theme";
import {
  KUBO_VOICE_CATALOG,
  useSpeechSynthesis,
  useVoicePreferences,
  VOICE_ACCENTS,
  VOICE_RATES,
  type VoiceAccent,
  type VoiceGender,
  type VoiceRate,
} from "@/lib/ai/use-speech";

interface ProgressSettingsViewProps {
  lessons: readonly UniversalLesson[];
  fundamentalsModules?: readonly FundamentalsModule[];
}

const FONT_SIZE_OPTIONS: ReadonlyArray<{
  value: FontSizePreference;
  label: { es: string; en: string };
  px: string;
}> = [
  { value: "sm", label: { es: "Pequeño", en: "Small" }, px: "14px / 13px" },
  { value: "md", label: { es: "Mediano", en: "Medium" }, px: "16px / 14px" },
  { value: "lg", label: { es: "Grande", en: "Large" }, px: "18px / 16px" },
  { value: "xl", label: { es: "Muy grande", en: "Extra large" }, px: "20px / 18px" },
];

const THEME_OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  label: { es: string; en: string };
  Icon: typeof Sun;
}> = [
  { value: "light", label: { es: "Claro", en: "Light" }, Icon: Sun },
  { value: "dark", label: { es: "Oscuro", en: "Dark" }, Icon: Moon },
  { value: "system", label: { es: "Sistema", en: "System" }, Icon: Monitor },
];

function formatShortDayLabel(dateKey: string, locale: Locale): string {
  const parts = dateKey.split("-");
  const year = Number.parseInt(parts[0] ?? "2026", 10);
  const month = Number.parseInt(parts[1] ?? "1", 10) - 1;
  const day = Number.parseInt(parts[2] ?? "1", 10);
  const date = new Date(year, month, day);
  return new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-US", {
    weekday: "short",
  }).format(date);
}

export function ProgressSettingsView({
  lessons,
  fundamentalsModules = getAllFundamentalsModules(),
}: ProgressSettingsViewProps) {
  const {
    preferences,
    resolvedTheme,
    updatePreferences,
    refreshPreferences,
  } = useAppPreferences();
  const { syncVersion } = useAuthSync();
  const locale = preferences.locale;
  const { voicePrefs, updateVoicePrefs } = useVoicePreferences();
  const voicePreviewTts = useSpeechSynthesis({ locale });
  const voicePreviewId = "kubo-settings-voice-preview";
  const isPreviewLoading = voicePreviewTts.loadingId === voicePreviewId;
  const isPreviewSpeaking = voicePreviewTts.speakingId === voicePreviewId;
  const activeVoiceInfo = KUBO_VOICE_CATALOG[voicePrefs.accent];

  const [progressList, setProgressList] = useState<LessonProgress[]>([]);
  const [drafts, setDrafts] = useState<LessonDraft[]>([]);
  const [syncQueueCount, setSyncQueueCount] = useState<number>(0);
  const [referenceDate, setReferenceDate] = useState<Date | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [confirmingReset, setConfirmingReset] = useState<boolean>(false);
  const [busyAction, setBusyAction] = useState<
    "export" | "import" | "reset" | null
  >(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadSnapshot = useCallback(async () => {
    try {
      const repo = getProgressRepository();
      const [storedProgress, storedDrafts, queue] = await Promise.all([
        repo.listProgress(),
        repo.listDrafts(),
        repo.listSyncQueue(),
      ]);
      setProgressList(storedProgress);
      setDrafts(storedDrafts);
      setSyncQueueCount(queue.length);
      setReferenceDate(new Date());
    } catch {
      setReferenceDate(new Date());
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const repo = getProgressRepository();
        const [storedProgress, storedDrafts, queue] = await Promise.all([
          repo.listProgress(),
          repo.listDrafts(),
          repo.listSyncQueue(),
        ]);
        if (!active) return;
        setProgressList(storedProgress);
        setDrafts(storedDrafts);
        setSyncQueueCount(queue.length);
        setReferenceDate(new Date());
      } catch {
        if (active) {
          setReferenceDate(new Date());
        }
      }
    }

    void hydrate();

    return () => {
      active = false;
    };
  }, [syncVersion]);

  const stats = useMemo(
    () =>
      calculateLocalActivityStats(
        lessons,
        progressList,
        drafts,
        referenceDate ?? new Date(2026, 0, 1),
      ),
    [lessons, progressList, drafts, referenceDate],
  );

  const progressByLesson = useMemo(
    () => new Map(progressList.map((item) => [item.lessonId, item])),
    [progressList],
  );

  const fundamentalsStats = useMemo(
    () =>
      calculateFundamentalsStats(
        fundamentalsModules.map((mod) => mod.id),
        progressList,
      ),
    [fundamentalsModules, progressList],
  );

  const handleExport = async () => {
    setBusyAction("export");
    setFeedback(null);
    try {
      const repo = getProgressRepository();
      const backup = await exportRepositoryBackup(repo);
      const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `codelearn-backup-${toLocalDateKey(new Date())}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setFeedback({
        tone: "success",
        text:
          locale === "es"
            ? `Respaldo exportado (${backup.progress.length} registros de progreso y ${backup.drafts.length} borradores).`
            : `Backup exported (${backup.progress.length} progress records and ${backup.drafts.length} drafts).`,
      });
    } catch {
      setFeedback({
        tone: "error",
        text:
          locale === "es"
            ? "No se pudo exportar el respaldo local."
            : "Could not export local backup.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleImportFileChange = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (file.size > MAX_BACKUP_BYTES) {
      setFeedback({
        tone: "error",
        text:
          locale === "es"
            ? "El archivo supera el tamaño máximo permitido (5 MB)."
            : "The file exceeds the maximum allowed size (5 MB).",
      });
      return;
    }

    setBusyAction("import");
    setFeedback(null);
    try {
      const text = await file.text();
      const parsedJson = JSON.parse(text) as unknown;
      const repo = getProgressRepository();
      const result = await importRepositoryBackup(repo, parsedJson);
      await Promise.all([loadSnapshot(), refreshPreferences()]);

      setFeedback({
        tone: "success",
        text:
          locale === "es"
            ? `Respaldo importado: ${result.importedProgress} registros de progreso y ${result.importedDrafts} borradores restaurados.`
            : `Backup imported: ${result.importedProgress} progress records and ${result.importedDrafts} drafts restored.`,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Invalid JSON backup";
      setFeedback({
        tone: "error",
        text:
          locale === "es"
            ? `No se importó el archivo (${message}). Tus datos actuales siguen intactos.`
            : `Import failed (${message}). Your current data remains untouched.`,
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleConfirmReset = async () => {
    setBusyAction("reset");
    setFeedback(null);
    try {
      const repo = getProgressRepository();
      await resetLearningProgress(repo, { keepPreferences: true });
      await loadSnapshot();
      setConfirmingReset(false);
      setFeedback({
        tone: "success",
        text:
          locale === "es"
            ? "Progreso y borradores reiniciados. Se conservaron tus preferencias de idioma, tema y fuente."
            : "Progress and drafts reset. Your language, theme, and font size preferences were kept.",
      });
    } catch {
      setFeedback({
        tone: "error",
        text:
          locale === "es"
            ? "No se pudo reiniciar el almacenamiento local."
            : "Could not reset local storage.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <AppShell>
      <div className="space-y-8">
        <header className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            {locale === "es"
              ? "Progreso y ajustes"
              : "Progress & settings"}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-text-secondary sm:text-base">
            {locale === "es"
              ? "Todo tu avance y tus preferencias viven localmente en IndexedDB. No necesitas cuenta ni conexión para conservarlos."
              : "All of your learning progress and preferences live locally in IndexedDB. No account or internet connection required."}
          </p>
        </header>

        {/* Section 0: Optional Account & Cloud Sync */}
        <AccountSyncCard onSyncApplied={loadSnapshot} />

        {/* Section 1: Progress & Local Activity Summary */}
        <section aria-labelledby="stats-heading" className="space-y-4">
          <h2
            id="stats-heading"
            className="text-lg font-bold tracking-tight text-text-primary"
          >
            {locale === "es"
              ? "Resumen de actividad local"
              : "Local activity summary"}
          </h2>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-border-subtle bg-bg-surface p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-status-success-text"
                  aria-hidden="true"
                />
                <span>{locale === "es" ? "Completadas" : "Completed"}</span>
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-text-primary">
                {stats.completedCount}/{stats.totalLessons}
              </p>
              <p className="mt-0.5 text-[11px] text-text-secondary">
                {stats.completionPercent}%{" "}
                {locale === "es" ? "de la ruta" : "of path"}
              </p>
            </div>

            <div className="rounded-2xl border border-border-subtle bg-bg-surface p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                <Flame
                  className="h-4 w-4 shrink-0 text-status-warning-text"
                  aria-hidden="true"
                />
                <span>{locale === "es" ? "Racha local" : "Local streak"}</span>
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-text-primary">
                {referenceDate ? stats.currentStreakDays : 0}{" "}
                <span className="text-sm font-medium text-text-secondary">
                  {locale === "es" ? "días" : "days"}
                </span>
              </p>
              <p className="mt-0.5 text-[11px] text-text-secondary">
                {locale === "es"
                  ? `Mejor: ${stats.longestStreakDays} días`
                  : `Best: ${stats.longestStreakDays} days`}
              </p>
            </div>

            <div className="rounded-2xl border border-border-subtle bg-bg-surface p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                <CalendarDays
                  className="h-4 w-4 shrink-0 text-accent-text"
                  aria-hidden="true"
                />
                <span>
                  {locale === "es" ? "Días activos" : "Active days"}
                </span>
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-text-primary">
                {stats.activeDaysCount}
              </p>
              <p className="mt-0.5 text-[11px] text-text-secondary">
                {locale === "es"
                  ? `${stats.totalAttempts} ejecuciones totales`
                  : `${stats.totalAttempts} total runs`}
              </p>
            </div>

            <div className="rounded-2xl border border-border-subtle bg-bg-surface p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                <Database
                  className="h-4 w-4 shrink-0 text-accent-text"
                  aria-hidden="true"
                />
                <span>{locale === "es" ? "Borradores" : "Drafts"}</span>
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-text-primary">
                {stats.lessonDraftCount + stats.sandboxDraftCount}
              </p>
              <p className="mt-0.5 text-[11px] text-text-secondary">
                {locale === "es"
                  ? `${stats.lessonDraftCount} lecc. · ${stats.sandboxDraftCount} sandbox · ${syncQueueCount} cola`
                  : `${stats.lessonDraftCount} lesson · ${stats.sandboxDraftCount} sandbox · ${syncQueueCount} queued`}
              </p>
            </div>
          </div>

          {/* 7-day activity calendar */}
          <div className="rounded-2xl border border-border-subtle bg-bg-surface p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-text-primary">
                {locale === "es"
                  ? "Actividad de los últimos 7 días"
                  : "Last 7 days activity"}
              </h3>
              <span className="text-[11px] text-text-secondary">
                {locale === "es"
                  ? "Calculado en este navegador"
                  : "Computed locally in this browser"}
              </span>
            </div>

            <ul className="mt-3 grid grid-cols-7 gap-2">
              {stats.last7Days.map((day) => {
                const label = referenceDate
                  ? formatShortDayLabel(day.dateKey, locale)
                  : "—";
                return (
                  <li
                    key={day.dateKey}
                    aria-label={
                      referenceDate
                        ? locale === "es"
                          ? `${day.dateKey}: ${day.events} eventos`
                          : `${day.dateKey}: ${day.events} events`
                        : undefined
                    }
                    className={`flex flex-col items-center justify-center rounded-xl border px-1 py-2.5 text-center ${
                      day.active && referenceDate
                        ? "border-badge-success-border bg-badge-success-bg text-badge-success-text"
                        : "border-border-subtle bg-bg-primary text-text-secondary"
                    }`}
                  >
                    <span className="text-[11px] font-semibold capitalize">
                      {label}
                    </span>
                    <span className="mt-1 font-mono text-xs font-bold">
                      {referenceDate ? (day.active ? day.events : "0") : "·"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Per-lesson breakdown */}
          <div className="rounded-2xl border border-border-subtle bg-bg-surface p-4 sm:p-5">
            <h3 className="text-sm font-bold text-text-primary">
              {locale === "es"
                ? "Detalle por lección"
                : "Breakdown by lesson"}
            </h3>
            <ul className="mt-3 divide-y divide-border-subtle">
              {lessons.map((lesson) => {
                const status = getLessonDisplayStatus(
                  lesson.id,
                  progressList,
                  drafts,
                );
                const prog = progressByLesson.get(lesson.id);
                return (
                  <li
                    key={lesson.id}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/learn/${lesson.id}`}
                        className="text-sm font-semibold text-text-primary hover:text-accent-text hover:underline"
                      >
                        {lesson.order}. {lesson.title[locale]}
                      </Link>
                      <p className="mt-0.5 font-mono text-[11px] text-text-secondary">
                        {locale === "es"
                          ? `Pruebas: ${prog?.passedTests ?? 0}/${prog?.totalTests ?? lesson.testCases.length} · Intentos: ${prog?.attempts ?? 0}`
                          : `Tests: ${prog?.passedTests ?? 0}/${prog?.totalTests ?? lesson.testCases.length} · Attempts: ${prog?.attempts ?? 0}`}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          status === "completed"
                            ? "border border-badge-success-border bg-badge-success-bg text-badge-success-text"
                            : status === "in_progress"
                              ? "border border-badge-warning-border bg-badge-warning-bg text-badge-warning-text"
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

                      <Link
                        href={`/learn/${lesson.id}`}
                        aria-label={
                          locale === "es"
                            ? `Abrir lección ${lesson.order}`
                            : `Open lesson ${lesson.order}`
                        }
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated text-text-primary hover:border-accent hover:text-accent-text"
                      >
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          {/* Fundamentals breakdown with per-block independent progress bars */}
          <div className="studio-card-3d rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen
                  className="h-4 w-4 shrink-0 text-accent-text"
                  aria-hidden="true"
                />
                <h3 className="text-sm font-bold text-text-primary">
                  {locale === "es"
                    ? "Fundamentos del lenguaje"
                    : "Language fundamentals"}
                </h3>
              </div>
              <span className="font-mono text-xs font-bold text-text-primary">
                {fundamentalsStats.completedCount}/
                {fundamentalsStats.totalModules} (
                {fundamentalsStats.completionPercent}%)
              </span>
            </div>

            <div
              role="progressbar"
              aria-valuenow={fundamentalsStats.completionPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={
                locale === "es"
                  ? "Porcentaje de módulos de fundamentos completados"
                  : "Percentage of fundamentals modules completed"
              }
              className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-bg-elevated"
            >
              <div
                style={{ width: `${fundamentalsStats.completionPercent}%` }}
                className="h-full rounded-full bg-status-success transition-all duration-300"
              />
            </div>

            {/* Per-block independent progress summary */}
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {FUNDAMENTALS_BLOCKS.map((block) => {
                const blockMods = fundamentalsModules.filter(
                  (m) => m.block === block.id,
                );
                if (blockMods.length === 0) return null;
                const blockDone = blockMods.filter((m) =>
                  fundamentalsStats.completedIds.has(m.id),
                ).length;
                const blockPct = Math.round(
                  (blockDone / blockMods.length) * 100,
                );
                return (
                  <div
                    key={block.id}
                    className="rounded-xl border border-border-subtle bg-bg-primary p-2.5"
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                      <span className="text-accent-text">
                        {block.shortLabel[locale]}
                      </span>
                      <span className="font-mono text-text-primary">
                        {blockDone}/{blockMods.length}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] font-semibold text-text-primary">
                      {block.title[locale]}
                    </p>
                    <div
                      role="progressbar"
                      aria-valuenow={blockPct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${block.shortLabel[locale]}: ${blockPct}%`}
                      className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-bg-elevated"
                    >
                      <div
                        style={{ width: `${blockPct}%` }}
                        className="h-full rounded-full bg-status-success transition-all duration-300"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <ul className="mt-4 divide-y divide-border-subtle">
              {fundamentalsModules.map((mod) => {
                const isDone = fundamentalsStats.completedIds.has(mod.id);
                return (
                  <li
                    key={mod.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                  >
                    <Link
                      href={`/fundamentals?module=${mod.id}`}
                      className="min-w-0 flex-1 text-xs font-semibold text-text-primary hover:text-accent-text hover:underline sm:text-sm"
                    >
                      <span className="mr-1.5 rounded bg-bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-accent-text">
                        B{mod.block}
                      </span>
                      {mod.order}. {mod.title[locale]}
                    </Link>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isDone
                            ? "border border-badge-success-border bg-badge-success-bg text-badge-success-text"
                            : "bg-bg-elevated text-text-secondary"
                        }`}
                      >
                        {isDone
                          ? locale === "es"
                            ? "Completado"
                            : "Completed"
                          : locale === "es"
                            ? "Pendiente"
                            : "Pending"}
                      </span>
                      <Link
                        href={`/fundamentals?module=${mod.id}`}
                        aria-label={
                          locale === "es"
                            ? `Abrir módulo ${mod.order}`
                            : `Open module ${mod.order}`
                        }
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated text-text-primary hover:border-accent hover:text-accent-text"
                      >
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Section 2: Live User Preferences (persisted in IndexedDB) */}
        <section
          aria-labelledby="preferences-heading"
          className="space-y-5 rounded-2xl border border-border-subtle bg-bg-surface p-4 sm:p-6"
        >
          <div>
            <h2
              id="preferences-heading"
              className="text-lg font-bold tracking-tight text-text-primary"
            >
              {locale === "es"
                ? "Preferencias de la aplicación"
                : "Application preferences"}
            </h2>
            <p className="mt-1 text-xs text-text-secondary">
              {locale === "es"
                ? "Los cambios se aplican al instante y se guardan en IndexedDB."
                : "Changes apply immediately and persist in IndexedDB."}
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Language ES / EN */}
            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-text-primary">
                <Globe className="h-4 w-4 text-accent-text" aria-hidden="true" />
                <span>
                  {locale === "es"
                    ? "Idioma de interfaz"
                    : "Interface language"}
                </span>
              </p>
              <div
                role="group"
                aria-label={
                  locale === "es" ? "Seleccionar idioma" : "Select language"
                }
                className="grid grid-cols-2 gap-2"
              >
                {(
                  [
                    { value: "es", label: "Español (ES)" },
                    { value: "en", label: "English (EN)" },
                  ] as const
                ).map((option) => {
                  const active = preferences.locale === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        void updatePreferences({ locale: option.value })
                      }
                      className={`min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                        active
                          ? "border-accent bg-accent-solid text-accent-foreground"
                          : "border-border-subtle bg-bg-primary text-text-primary hover:border-accent"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Theme Light / Dark / System */}
            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-text-primary">
                <Sun className="h-4 w-4 text-accent-text" aria-hidden="true" />
                <span>
                  {locale === "es" ? "Tema visual" : "Color theme"}
                </span>
              </p>
              <div
                role="group"
                aria-label={
                  locale === "es" ? "Seleccionar tema" : "Select theme"
                }
                className="grid grid-cols-3 gap-2"
              >
                {THEME_OPTIONS.map(({ value, label, Icon }) => {
                  const active = preferences.theme === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => void updatePreferences({ theme: value })}
                      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                        active
                          ? "border-accent bg-accent-solid text-accent-foreground"
                          : "border-border-subtle bg-bg-primary text-text-primary hover:border-accent"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{label[locale]}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-text-secondary">
                {locale === "es" ? "Sincronizado con " : "Synced with "}
                <code className="font-mono font-semibold text-text-primary">
                  theme_color: {THEME_COLORS[resolvedTheme]}
                </code>{" "}
                ({resolvedTheme === "dark"
                  ? locale === "es"
                    ? "oscuro"
                    : "dark"
                  : locale === "es"
                    ? "claro"
                    : "light"}
                )
              </p>
            </div>
          </div>

          {/* Font size */}
          <div className="space-y-3">
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-text-primary">
              <Type className="h-4 w-4 text-accent-text" aria-hidden="true" />
              <span>
                {locale === "es"
                  ? "Tamaño de fuente (lectura y editor)"
                  : "Font size (reading & editor)"}
              </span>
            </p>
            <div
              role="group"
              aria-label={
                locale === "es"
                  ? "Seleccionar tamaño de fuente"
                  : "Select font size"
              }
              className="grid grid-cols-2 gap-2 sm:grid-cols-4"
            >
              {FONT_SIZE_OPTIONS.map((option) => {
                const active = preferences.fontSize === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      void updatePreferences({ fontSize: option.value })
                    }
                    className={`flex min-h-12 flex-col items-center justify-center rounded-xl border px-3 py-2 transition-colors ${
                      active
                        ? "border-accent bg-accent-solid text-accent-foreground"
                        : "border-border-subtle bg-bg-primary text-text-primary hover:border-accent"
                    }`}
                  >
                    <span className="text-xs font-bold uppercase">
                      {option.value} · {option.label[locale]}
                    </span>
                    <span
                      className={`font-mono text-[10px] ${
                        active ? "text-accent-foreground/90" : "text-text-secondary"
                      }`}
                    >
                      {option.px}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Live font preview */}
            <div className="space-y-2 rounded-xl border border-border-subtle bg-bg-primary p-4">
              <p className="text-sm text-text-primary">
                {locale === "es"
                  ? "Vista previa de lectura: una buena configuración visual reduce la fatiga al estudiar código."
                  : "Reading preview: comfortable typography reduces fatigue when studying code."}
              </p>
              <pre
                style={{ fontSize: "var(--code-font-size)" }}
                className="overflow-x-auto rounded-lg border border-border-subtle bg-bg-surface px-3 py-2 font-mono text-text-primary"
              >
                <code>{`console.log("Hola Kubo");`}</code>
              </pre>
            </div>
          </div>

          {/* AI Tutor Neural Voice */}
          <div className="space-y-3 border-t border-border-subtle pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-text-primary">
                  <Volume2 className="h-4 w-4 text-accent-text" aria-hidden="true" />
                  <span>
                    {locale === "es"
                      ? "Voz del tutor IA (Neural)"
                      : "AI Tutor voice (Neural)"}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-text-secondary">
                  {locale === "es"
                    ? "Voz natural sin sonido robótico, con respaldo automático del navegador si estás sin conexión."
                    : "Natural neural voice with automatic browser fallback when offline."}
                </p>
              </div>
              {voicePreviewTts.supported && (
                <button
                  type="button"
                  onClick={() => {
                    const name =
                      locale === "en"
                        ? voicePrefs.gender === "male"
                          ? "Guy"
                          : "Jenny"
                        : activeVoiceInfo[voicePrefs.gender];
                    const sample =
                      locale === "en"
                        ? `Hi, I am ${name}, your Kubo AI tutor. This is how my voice sounds now.`
                        : `Hola, soy ${name}, tu tutor en Kubo. Así suena mi voz ahora.`;
                    voicePreviewTts.toggleSpeak(voicePreviewId, sample, voicePrefs);
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-accent bg-accent-solid px-3 py-1.5 text-xs font-semibold text-accent-foreground transition-opacity hover:opacity-95"
                >
                  {isPreviewLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span>{locale === "es" ? "Cargando…" : "Loading…"}</span>
                    </>
                  ) : isPreviewSpeaking ? (
                    <>
                      <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{locale === "es" ? "Parar" : "Stop"}</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{locale === "es" ? "Probar voz" : "Test voice"}</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-text-secondary">
                  {locale === "es" ? "Tipo de voz" : "Voice type"}
                </span>
                <div
                  role="group"
                  aria-label={
                    locale === "es" ? "Seleccionar género de voz" : "Select voice gender"
                  }
                  className="grid grid-cols-2 gap-2"
                >
                  {(["female", "male"] as VoiceGender[]).map((g) => {
                    const active = voicePrefs.gender === g;
                    const voiceName =
                      locale === "en"
                        ? g === "male"
                          ? "Guy · US"
                          : "Jenny · US"
                        : `${activeVoiceInfo[g]} · ${activeVoiceInfo.label[locale]}`;
                    return (
                      <button
                        key={g}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateVoicePrefs({ gender: g })}
                        className={`flex min-h-12 flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors ${
                          active
                            ? "border-accent bg-accent-solid text-accent-foreground"
                            : "border-border-subtle bg-bg-primary text-text-primary hover:border-accent"
                        }`}
                      >
                        <span className="text-xs font-bold">
                          {g === "female"
                            ? locale === "es"
                              ? "Femenina"
                              : "Female"
                            : locale === "es"
                              ? "Masculina"
                              : "Male"}
                        </span>
                        <span
                          className={`text-[11px] ${
                            active ? "text-accent-foreground/90" : "text-text-secondary"
                          }`}
                        >
                          {voiceName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="kubo-voice-accent"
                    className="block text-xs font-medium text-text-secondary"
                  >
                    {locale === "es" ? "Acento (Español)" : "Accent (Spanish)"}
                  </label>
                  <select
                    id="kubo-voice-accent"
                    value={voicePrefs.accent}
                    onChange={(e) =>
                      updateVoicePrefs({ accent: e.target.value as VoiceAccent })
                    }
                    className="min-h-12 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs font-semibold text-text-primary"
                  >
                    {VOICE_ACCENTS.map((acc) => (
                      <option key={acc} value={acc}>
                        {KUBO_VOICE_CATALOG[acc].label[locale]} ({acc})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="kubo-voice-rate"
                    className="block text-xs font-medium text-text-secondary"
                  >
                    {locale === "es" ? "Velocidad" : "Speed"}
                  </label>
                  <select
                    id="kubo-voice-rate"
                    value={voicePrefs.rate}
                    onChange={(e) =>
                      updateVoicePrefs({
                        rate: Number(e.target.value) as VoiceRate,
                      })
                    }
                    className="min-h-12 w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs font-semibold text-text-primary"
                  >
                    {VOICE_RATES.map((r) => (
                      <option key={r} value={r}>
                        {r === 1
                          ? locale === "es"
                            ? "1.0x (Normal)"
                            : "1.0x (Normal)"
                          : `${r}x`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Backup Export / Import & Safe Reset */}
        <section
          aria-labelledby="backup-heading"
          className="space-y-4 rounded-2xl border border-border-subtle bg-bg-surface p-4 sm:p-6"
        >
          <div>
            <h2
              id="backup-heading"
              className="text-lg font-bold tracking-tight text-text-primary"
            >
              {locale === "es"
                ? "Respaldo y datos en IndexedDB"
                : "IndexedDB backup & data"}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">
              {locale === "es"
                ? "Exporta un archivo JSON para llevar tu progreso a otro dispositivo o impórtalo cuando quieras. La validación Zod protege tus datos actuales ante archivos inválidos."
                : "Export a JSON file to move your progress to another device or restore it anytime. Zod validation keeps your current data safe from invalid files."}
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportFileChange(e)}
            className="hidden"
            aria-label={
              locale === "es"
                ? "Seleccionar archivo JSON de respaldo"
                : "Choose backup JSON file"
            }
          />

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleExport()}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent-solid px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-95 disabled:opacity-60 sm:w-auto"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {locale === "es"
                  ? "Exportar progreso (JSON)"
                  : "Export progress (JSON)"}
              </span>
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-subtle bg-bg-elevated px-4 py-2.5 text-sm font-semibold text-text-primary transition-colors hover:border-accent disabled:opacity-60 sm:w-auto"
            >
              <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {locale === "es"
                  ? "Importar respaldo (JSON)"
                  : "Import backup (JSON)"}
              </span>
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => {
                setConfirmingReset(true);
                setFeedback(null);
              }}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-status-error/40 bg-status-error/10 px-4 py-2.5 text-sm font-semibold text-status-error-text transition-colors hover:bg-status-error/15 disabled:opacity-60 sm:w-auto"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {locale === "es"
                  ? "Reiniciar progreso"
                  : "Reset progress"}
              </span>
            </button>
          </div>

          {/* 2-step safe reset confirmation */}
          {confirmingReset && (
            <div
              role="alertdialog"
              aria-labelledby="reset-confirm-title"
              aria-describedby="reset-confirm-desc"
              className="space-y-3 rounded-xl border border-status-error/40 bg-status-error/10 p-4"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-status-error-text"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <h3
                    id="reset-confirm-title"
                    className="text-sm font-bold text-status-error-text"
                  >
                    {locale === "es"
                      ? "¿Seguro que quieres reiniciar tu progreso?"
                      : "Are you sure you want to reset your progress?"}
                  </h3>
                  <p
                    id="reset-confirm-desc"
                    className="text-xs leading-relaxed text-text-primary"
                  >
                    {locale === "es"
                      ? "Se borrarán tus lecciones completadas, intentos y borradores (lecciones y sandbox). Te recomendamos exportar un respaldo antes. Se conservarán tu idioma, tema y tamaño de fuente."
                      : "Completed lessons, attempts, and all drafts (lessons and sandbox) will be cleared. Export a backup first if needed. Your language, theme, and font size will be kept."}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  disabled={busyAction === "reset"}
                  onClick={() => void handleConfirmReset()}
                  className="inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-status-error px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60 sm:w-auto"
                >
                  {locale === "es"
                    ? "Sí, reiniciar mi progreso"
                    : "Yes, reset my progress"}
                </button>
                <button
                  type="button"
                  disabled={busyAction === "reset"}
                  onClick={() => setConfirmingReset(false)}
                  className="inline-flex min-h-10 w-full items-center justify-center rounded-lg border border-border-subtle bg-bg-surface px-4 py-2 text-xs font-semibold text-text-primary hover:border-accent sm:w-auto"
                >
                  {locale === "es" ? "Cancelar" : "Cancel"}
                </button>
              </div>
            </div>
          )}

          {feedback && (
            <div
              role="status"
              aria-live="polite"
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                feedback.tone === "success"
                  ? "border-status-success/40 bg-status-success/10 text-status-success-text"
                  : "border-status-error/40 bg-status-error/10 text-status-error-text"
              }`}
            >
              {feedback.text}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
