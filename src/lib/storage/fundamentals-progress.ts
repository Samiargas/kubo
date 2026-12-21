import type { LessonProgress } from "@/lib/contracts";
import type { ProgressRepository } from "./repository";

export const FUNDAMENTALS_PROGRESS_PREFIX = "fundamentals::";
export const FUNDAMENTALS_PACK_ID = "fundamentals-guide";

export function makeFundamentalsProgressKey(moduleId: string): string {
  return `${FUNDAMENTALS_PROGRESS_PREFIX}${moduleId}`;
}

export function isFundamentalsProgressKey(lessonId: string): boolean {
  return lessonId.startsWith(FUNDAMENTALS_PROGRESS_PREFIX);
}

export function extractFundamentalsModuleId(lessonId: string): string | null {
  if (!isFundamentalsProgressKey(lessonId)) {
    return null;
  }
  const moduleId = lessonId.slice(FUNDAMENTALS_PROGRESS_PREFIX.length);
  return moduleId.length > 0 ? moduleId : null;
}

export function getCompletedFundamentalsIds(
  progressList: readonly LessonProgress[],
  validModuleIds?: ReadonlySet<string>,
): Set<string> {
  const completed = new Set<string>();
  for (const record of progressList) {
    if (record.status !== "completed") {
      continue;
    }
    const moduleId = extractFundamentalsModuleId(record.lessonId);
    if (!moduleId) {
      continue;
    }
    if (validModuleIds && !validModuleIds.has(moduleId)) {
      continue;
    }
    completed.add(moduleId);
  }
  return completed;
}

export async function listCompletedFundamentalsIds(
  repo: ProgressRepository,
  validModuleIds?: ReadonlySet<string>,
): Promise<Set<string>> {
  const records = await repo.listProgress(FUNDAMENTALS_PACK_ID);
  return getCompletedFundamentalsIds(records, validModuleIds);
}

export async function setFundamentalsModuleCompleted(
  repo: ProgressRepository,
  moduleId: string,
  completed: boolean,
  nowIso: string = new Date().toISOString(),
): Promise<boolean> {
  const key = makeFundamentalsProgressKey(moduleId);
  if (completed) {
    await repo.saveProgress({
      lessonId: key,
      packId: FUNDAMENTALS_PACK_ID,
      status: "completed",
      attempts: 0,
      passedTests: 0,
      totalTests: 0,
      completedAt: nowIso,
      updatedAt: nowIso,
    });
    return true;
  }

  await repo.deleteProgress(key);
  return false;
}

export async function toggleFundamentalsModuleCompleted(
  repo: ProgressRepository,
  moduleId: string,
  nowIso: string = new Date().toISOString(),
): Promise<boolean> {
  const existing = await repo.getProgress(makeFundamentalsProgressKey(moduleId));
  const nextCompleted = existing?.status !== "completed";
  return setFundamentalsModuleCompleted(repo, moduleId, nextCompleted, nowIso);
}

export interface FundamentalsProgressStats {
  completedCount: number;
  totalModules: number;
  completionPercent: number;
  completedIds: Set<string>;
}

export function calculateFundamentalsStats(
  moduleIds: readonly string[],
  progressList: readonly LessonProgress[],
): FundamentalsProgressStats {
  const validSet = new Set(moduleIds);
  const completedIds = getCompletedFundamentalsIds(progressList, validSet);
  const totalModules = moduleIds.length;
  const completedCount = completedIds.size;
  const completionPercent =
    totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0;

  return {
    completedCount,
    totalModules,
    completionPercent,
    completedIds,
  };
}
