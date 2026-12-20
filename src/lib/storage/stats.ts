import type {
  LessonDraft,
  LessonProgress,
  LessonProgressStatus,
  UniversalLesson,
} from "@/lib/contracts";

export const SANDBOX_DRAFT_PREFIX = "sandbox::";

export function makeSandboxDraftKey(languageId: string): string {
  return `${SANDBOX_DRAFT_PREFIX}${languageId}`;
}

export function isSandboxDraftKey(draftLessonId: string): boolean {
  return draftLessonId.startsWith(SANDBOX_DRAFT_PREFIX);
}

/**
 * Extracts the base universal lesson ID from a lesson draft key.
 * `LessonWorkspace` persists drafts as `${lessonId}::${language}`.
 * Returns `null` for free-sandbox drafts (`sandbox::*`).
 */
export function extractBaseLessonIdFromDraft(
  draftLessonId: string,
): string | null {
  if (isSandboxDraftKey(draftLessonId)) {
    return null;
  }
  const [baseId] = draftLessonId.split("::");
  return baseId && baseId.length > 0 ? baseId : null;
}

export function getLessonDisplayStatus(
  lessonId: string,
  progressList: readonly LessonProgress[],
  drafts: readonly LessonDraft[],
): LessonProgressStatus {
  const progress = progressList.find((item) => item.lessonId === lessonId);
  if (progress?.status === "completed") {
    return "completed";
  }
  if (progress?.status === "in_progress") {
    return "in_progress";
  }
  const hasDraft = drafts.some(
    (draft) => extractBaseLessonIdFromDraft(draft.lessonId) === lessonId,
  );
  return hasDraft ? "in_progress" : "not_started";
}

export interface ContinueLessonTarget {
  lesson: UniversalLesson;
  reason:
    | "resume_in_progress"
    | "resume_draft"
    | "next_lesson"
    | "start_first"
    | "review_completed";
  hasPriorActivity: boolean;
  lastActivityAt: string | null;
}

function parseTimestamp(iso: string | null | undefined): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Determines which lesson should be surfaced by the "Continue where you left off"
 * CTA based on real IndexedDB progress and non-sandbox lesson drafts.
 */
export function resolveContinueLesson(
  lessons: readonly UniversalLesson[],
  progressList: readonly LessonProgress[],
  drafts: readonly LessonDraft[],
): ContinueLessonTarget | null {
  if (lessons.length === 0) {
    return null;
  }

  const ordered = [...lessons].sort((a, b) => a.order - b.order);
  const progressByLesson = new Map<string, LessonProgress>();
  for (const item of progressList) {
    progressByLesson.set(item.lessonId, item);
  }

  const latestDraftByLesson = new Map<string, LessonDraft>();
  for (const draft of drafts) {
    const baseId = extractBaseLessonIdFromDraft(draft.lessonId);
    if (!baseId) continue;
    const existing = latestDraftByLesson.get(baseId);
    if (
      !existing ||
      parseTimestamp(draft.updatedAt) > parseTimestamp(existing.updatedAt)
    ) {
      latestDraftByLesson.set(baseId, draft);
    }
  }

  const activeCandidates: Array<{
    lesson: UniversalLesson;
    progress: LessonProgress | undefined;
    draft: LessonDraft | undefined;
    lastActivityMs: number;
    lastActivityAt: string;
  }> = [];

  for (const lesson of ordered) {
    const progress = progressByLesson.get(lesson.id);
    const draft = latestDraftByLesson.get(lesson.id);
    if (!progress && !draft) continue;

    const progressMs = parseTimestamp(progress?.updatedAt);
    const draftMs = parseTimestamp(draft?.updatedAt);
    const lastActivityMs = Math.max(progressMs, draftMs);
    const lastActivityAt =
      progressMs >= draftMs
        ? (progress?.updatedAt ?? draft?.updatedAt ?? "")
        : (draft?.updatedAt ?? progress?.updatedAt ?? "");

    activeCandidates.push({
      lesson,
      progress,
      draft,
      lastActivityMs,
      lastActivityAt,
    });
  }

  const firstLesson = ordered[0];
  if (!firstLesson) {
    return null;
  }

  if (activeCandidates.length === 0) {
    return {
      lesson: firstLesson,
      reason: "start_first",
      hasPriorActivity: false,
      lastActivityAt: null,
    };
  }

  activeCandidates.sort((a, b) => b.lastActivityMs - a.lastActivityMs);
  const mostRecent = activeCandidates[0];
  if (!mostRecent) {
    return {
      lesson: firstLesson,
      reason: "start_first",
      hasPriorActivity: false,
      lastActivityAt: null,
    };
  }

  const mostRecentStatus = getLessonDisplayStatus(
    mostRecent.lesson.id,
    progressList,
    drafts,
  );

  if (mostRecentStatus === "in_progress") {
    return {
      lesson: mostRecent.lesson,
      reason: mostRecent.progress ? "resume_in_progress" : "resume_draft",
      hasPriorActivity: true,
      lastActivityAt: mostRecent.lastActivityAt || null,
    };
  }

  const nextUncompleted = ordered.find(
    (lesson) =>
      getLessonDisplayStatus(lesson.id, progressList, drafts) !== "completed",
  );

  if (nextUncompleted) {
    return {
      lesson: nextUncompleted,
      reason: "next_lesson",
      hasPriorActivity: true,
      lastActivityAt: mostRecent.lastActivityAt || null,
    };
  }

  return {
    lesson: mostRecent.lesson,
    reason: "review_completed",
    hasPriorActivity: true,
    lastActivityAt: mostRecent.lastActivityAt || null,
  };
}

export interface LocalActivityDayBucket {
  dateKey: string;
  active: boolean;
  events: number;
}

export interface LocalActivityStats {
  completedCount: number;
  inProgressCount: number;
  notStartedCount: number;
  totalLessons: number;
  completionPercent: number;
  totalAttempts: number;
  totalPassedTests: number;
  lessonDraftCount: number;
  sandboxDraftCount: number;
  activeDaysCount: number;
  currentStreakDays: number;
  longestStreakDays: number;
  lastActivityAt: string | null;
  last7Days: LocalActivityDayBucket[];
}

export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, delta: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + delta);
  return next;
}

function dateKeyToEpochDay(dateKey: string): number {
  const parts = dateKey.split("-");
  const year = Number.parseInt(parts[0] ?? "0", 10);
  const month = Number.parseInt(parts[1] ?? "1", 10) - 1;
  const day = Number.parseInt(parts[2] ?? "1", 10);
  return Math.floor(Date.UTC(year, month, day) / 86_400_000);
}

/**
 * Calculates local learning progress, streak, and 7-day activity metrics from
 * records stored in `ProgressRepository` (no remote calls required).
 */
export function calculateLocalActivityStats(
  lessons: readonly UniversalLesson[],
  progressList: readonly LessonProgress[],
  drafts: readonly LessonDraft[],
  referenceDate: Date = new Date(),
): LocalActivityStats {
  let completedCount = 0;
  let inProgressCount = 0;
  let notStartedCount = 0;

  for (const lesson of lessons) {
    const status = getLessonDisplayStatus(lesson.id, progressList, drafts);
    if (status === "completed") completedCount += 1;
    else if (status === "in_progress") inProgressCount += 1;
    else notStartedCount += 1;
  }

  const totalLessons = lessons.length;
  const completionPercent =
    totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  let totalAttempts = 0;
  let totalPassedTests = 0;
  const eventsByDay = new Map<string, number>();
  let latestMs = 0;
  let lastActivityAt: string | null = null;

  const recordTimestamp = (iso: string | null | undefined) => {
    if (!iso) return;
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms)) return;
    const key = toLocalDateKey(new Date(ms));
    eventsByDay.set(key, (eventsByDay.get(key) ?? 0) + 1);
    if (ms > latestMs) {
      latestMs = ms;
      lastActivityAt = iso;
    }
  };

  for (const item of progressList) {
    totalAttempts += item.attempts;
    totalPassedTests += item.passedTests;
    recordTimestamp(item.updatedAt);
    recordTimestamp(item.completedAt);
  }

  let lessonDraftCount = 0;
  let sandboxDraftCount = 0;
  for (const draft of drafts) {
    if (isSandboxDraftKey(draft.lessonId)) {
      sandboxDraftCount += 1;
    } else {
      lessonDraftCount += 1;
    }
    recordTimestamp(draft.updatedAt);
  }

  const sortedDayKeys = Array.from(eventsByDay.keys()).sort();
  const activeDaysCount = sortedDayKeys.length;

  let longestStreakDays = 0;
  let runningStreak = 0;
  let previousEpochDay: number | null = null;

  for (const dayKey of sortedDayKeys) {
    const epochDay = dateKeyToEpochDay(dayKey);
    if (previousEpochDay !== null && epochDay === previousEpochDay + 1) {
      runningStreak += 1;
    } else {
      runningStreak = 1;
    }
    if (runningStreak > longestStreakDays) {
      longestStreakDays = runningStreak;
    }
    previousEpochDay = epochDay;
  }

  const todayStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const todayKey = toLocalDateKey(todayStart);
  const yesterdayKey = toLocalDateKey(addDays(todayStart, -1));

  let currentStreakDays = 0;
  let cursorOffset: number | null = null;
  if (eventsByDay.has(todayKey)) {
    cursorOffset = 0;
  } else if (eventsByDay.has(yesterdayKey)) {
    cursorOffset = -1;
  }

  if (cursorOffset !== null) {
    let offset = cursorOffset;
    while (eventsByDay.has(toLocalDateKey(addDays(todayStart, offset)))) {
      currentStreakDays += 1;
      offset -= 1;
    }
  }

  const last7Days: LocalActivityDayBucket[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const key = toLocalDateKey(addDays(todayStart, offset));
    const events = eventsByDay.get(key) ?? 0;
    last7Days.push({
      dateKey: key,
      active: events > 0,
      events,
    });
  }

  return {
    completedCount,
    inProgressCount,
    notStartedCount,
    totalLessons,
    completionPercent,
    totalAttempts,
    totalPassedTests,
    lessonDraftCount,
    sandboxDraftCount,
    activeDaysCount,
    currentStreakDays,
    longestStreakDays,
    lastActivityAt,
    last7Days,
  };
}
