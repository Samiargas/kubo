import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getLanguageCatalogEntry, LANGUAGE_CATALOG } from "@/lib/content/language-catalog";
import { getAllUniversalLessons } from "@/lib/content/universal-lessons";
import type { LessonDraft, LessonProgress } from "@/lib/contracts";
import { getDefaultLanguagePackRegistry } from "@/lib/execution";
import {
  calculateLocalActivityStats,
  exportRepositoryBackup,
  getLessonDisplayStatus,
  importRepositoryBackup,
  InMemoryProgressRepository,
  makeSandboxDraftKey,
  resetLearningProgress,
  resolveContinueLesson,
} from "@/lib/storage";

const lessons = getAllUniversalLessons();

function makeProgress(
  overrides: Partial<LessonProgress> & { lessonId: string },
): LessonProgress {
  return {
    packId: "pack-javascript",
    status: "in_progress",
    attempts: 1,
    passedTests: 1,
    totalTests: 4,
    completedAt: null,
    updatedAt: "2026-12-20T12:00:00.000Z",
    ...overrides,
  };
}

function makeDraft(
  overrides: Partial<LessonDraft> & { lessonId: string },
): LessonDraft {
  return {
    packId: "pack-javascript",
    code: "console.log('hi');",
    updatedAt: "2026-12-20T12:00:00.000Z",
    ...overrides,
  };
}

describe("resolveContinueLesson", () => {
  it("returns Lesson 1 with start_first when there is no prior activity", () => {
    const target = resolveContinueLesson(lessons, [], []);
    assert.ok(target);
    assert.equal(target.lesson.order, 1);
    assert.equal(target.reason, "start_first");
    assert.equal(target.hasPriorActivity, false);
    assert.equal(target.lastActivityAt, null);
  });

  it("resumes an in-progress lesson when it has the latest activity", () => {
    const target = resolveContinueLesson(
      lessons,
      [
        makeProgress({
          lessonId: "universal-02-variables-types",
          status: "in_progress",
          updatedAt: "2026-12-20T15:00:00.000Z",
        }),
      ],
      [],
    );
    assert.ok(target);
    assert.equal(target.lesson.id, "universal-02-variables-types");
    assert.equal(target.reason, "resume_in_progress");
    assert.equal(target.hasPriorActivity, true);
  });

  it("resumes the lesson with the newest non-sandbox draft and ignores sandbox drafts", () => {
    const target = resolveContinueLesson(
      lessons,
      [],
      [
        makeDraft({
          lessonId: "universal-03-conditionals-boolean::javascript",
          updatedAt: "2026-12-20T16:00:00.000Z",
        }),
        makeDraft({
          lessonId: makeSandboxDraftKey("javascript"),
          updatedAt: "2026-12-20T22:00:00.000Z",
        }),
      ],
    );
    assert.ok(target);
    assert.equal(target.lesson.id, "universal-03-conditionals-boolean");
    assert.equal(target.reason, "resume_draft");
  });

  it("points to the next uncompleted lesson after the latest completed lesson", () => {
    const target = resolveContinueLesson(
      lessons,
      [
        makeProgress({
          lessonId: "universal-01-text-encoding",
          status: "completed",
          completedAt: "2026-12-20T12:00:00.000Z",
          updatedAt: "2026-12-20T12:00:00.000Z",
        }),
      ],
      [],
    );
    assert.ok(target);
    assert.equal(target.lesson.order, 2);
    assert.equal(target.reason, "next_lesson");
  });

  it("returns review_completed when all 5 seed lessons are completed", () => {
    const allCompleted = lessons.map((lesson, idx) =>
      makeProgress({
        lessonId: lesson.id,
        status: "completed",
        completedAt: `2026-12-20T1${idx}:00:00.000Z`,
        updatedAt: `2026-12-20T1${idx}:00:00.000Z`,
      }),
    );
    const target = resolveContinueLesson(lessons, allCompleted, []);
    assert.ok(target);
    assert.equal(target.reason, "review_completed");
    assert.equal(target.hasPriorActivity, true);
  });
});

describe("getLessonDisplayStatus", () => {
  it("distinguishes not_started, in_progress via draft or progress, and completed", () => {
    const progress = [
      makeProgress({
        lessonId: "universal-01-text-encoding",
        status: "completed",
      }),
      makeProgress({
        lessonId: "universal-02-variables-types",
        status: "in_progress",
      }),
    ];
    const drafts = [
      makeDraft({
        lessonId: "universal-03-conditionals-boolean::python",
      }),
      makeDraft({
        lessonId: makeSandboxDraftKey("python"),
      }),
    ];

    assert.equal(
      getLessonDisplayStatus("universal-01-text-encoding", progress, drafts),
      "completed",
    );
    assert.equal(
      getLessonDisplayStatus("universal-02-variables-types", progress, drafts),
      "in_progress",
    );
    assert.equal(
      getLessonDisplayStatus(
        "universal-03-conditionals-boolean",
        progress,
        drafts,
      ),
      "in_progress",
    );
    assert.equal(
      getLessonDisplayStatus("universal-04-loops-iteration", progress, drafts),
      "not_started",
    );
  });
});

describe("calculateLocalActivityStats", () => {
  it("calculates completion, attempts, draft breakdown, streaks, and 7-day buckets", () => {
    const refDate = new Date(2026, 11, 20, 18, 0, 0);
    const progress = [
      makeProgress({
        lessonId: "universal-01-text-encoding",
        status: "completed",
        attempts: 3,
        passedTests: 5,
        totalTests: 5,
        completedAt: new Date(2026, 11, 18, 12, 0, 0).toISOString(),
        updatedAt: new Date(2026, 11, 18, 12, 0, 0).toISOString(),
      }),
      makeProgress({
        lessonId: "universal-02-variables-types",
        status: "in_progress",
        attempts: 2,
        passedTests: 1,
        totalTests: 4,
        updatedAt: new Date(2026, 11, 19, 10, 0, 0).toISOString(),
      }),
    ];
    const drafts = [
      makeDraft({
        lessonId: "universal-02-variables-types::javascript",
        updatedAt: new Date(2026, 11, 20, 9, 0, 0).toISOString(),
      }),
      makeDraft({
        lessonId: makeSandboxDraftKey("html_css"),
        packId: "pack-html-css",
        updatedAt: new Date(2026, 11, 20, 11, 0, 0).toISOString(),
      }),
    ];

    const stats = calculateLocalActivityStats(lessons, progress, drafts, refDate);
    assert.equal(stats.completedCount, 1);
    assert.equal(stats.inProgressCount, 1);
    assert.equal(stats.notStartedCount, 3);
    assert.equal(stats.completionPercent, 20);
    assert.equal(stats.totalAttempts, 5);
    assert.equal(stats.lessonDraftCount, 1);
    assert.equal(stats.sandboxDraftCount, 1);
    assert.equal(stats.activeDaysCount, 3);
    assert.equal(stats.currentStreakDays, 3);
    assert.equal(stats.longestStreakDays, 3);
    assert.equal(stats.last7Days.length, 7);
    assert.equal(stats.last7Days[6]?.active, true);
    assert.equal(stats.last7Days[0]?.active, false);
  });
});

describe("backup export, import, and safe reset", () => {
  it("round-trips preferences, progress, and drafts through export/clear/import", async () => {
    const repo = new InMemoryProgressRepository();
    await repo.savePreferences({ locale: "en", theme: "dark", fontSize: "lg" });
    await repo.saveProgress(
      makeProgress({
        lessonId: "universal-01-text-encoding",
        status: "completed",
        attempts: 2,
        passedTests: 5,
        totalTests: 5,
        completedAt: "2026-12-20T12:00:00.000Z",
      }),
    );
    await repo.saveDraft(
      makeDraft({
        lessonId: makeSandboxDraftKey("javascript"),
        code: "console.log(42);",
      }),
    );

    const backup = await exportRepositoryBackup(repo);
    await repo.clearAll();
    assert.equal((await repo.listProgress()).length, 0);
    assert.equal((await repo.listDrafts()).length, 0);

    const imported = await importRepositoryBackup(repo, backup);
    assert.equal(imported.importedProgress, 1);
    assert.equal(imported.importedDrafts, 1);
    assert.equal(imported.preferences.locale, "en");
    assert.equal(imported.preferences.theme, "dark");
    assert.equal(imported.preferences.fontSize, "lg");
    assert.equal((await repo.listProgress()).length, 1);
    assert.equal(
      (await repo.getDraft(makeSandboxDraftKey("javascript")))?.code,
      "console.log(42);",
    );
  });

  it("rejects invalid backup payloads without erasing existing data", async () => {
    const repo = new InMemoryProgressRepository();
    await repo.saveProgress(
      makeProgress({
        lessonId: "universal-01-text-encoding",
        status: "in_progress",
      }),
    );

    await assert.rejects(
      () => importRepositoryBackup(repo, { schemaVersion: 999, bogus: true }),
      /Invalid backup format/,
    );

    assert.equal((await repo.listProgress()).length, 1);
  });

  it("resets learning progress and drafts while preserving user preferences", async () => {
    const repo = new InMemoryProgressRepository();
    await repo.savePreferences({ locale: "en", theme: "dark", fontSize: "xl" });
    await repo.saveProgress(
      makeProgress({ lessonId: "universal-01-text-encoding" }),
    );
    await repo.saveDraft(
      makeDraft({ lessonId: "universal-01-text-encoding::javascript" }),
    );

    await resetLearningProgress(repo, { keepPreferences: true });

    assert.equal((await repo.listProgress()).length, 0);
    assert.equal((await repo.listDrafts()).length, 0);
    assert.equal((await repo.listSyncQueue()).length, 0);
    const prefs = await repo.getPreferences();
    assert.equal(prefs.locale, "en");
    assert.equal(prefs.theme, "dark");
    assert.equal(prefs.fontSize, "xl");
  });
});

describe("LANGUAGE_CATALOG completeness", () => {
  it("provides plain-language bilingual metadata and sandbox starters for all 15 packs", () => {
    const registry = getDefaultLanguagePackRegistry();
    const packs = registry.listAll();
    assert.equal(packs.length, 15);

    for (const pack of packs) {
      assert.ok(
        pack.language_id in LANGUAGE_CATALOG,
        `Missing catalog entry for "${pack.language_id}"`,
      );
      const entry = getLanguageCatalogEntry(pack.language_id);
      assert.ok(entry.whatItIsFor.es.trim().length > 10);
      assert.ok(entry.whatItIsFor.en.trim().length > 10);
      assert.ok(entry.idealFor.es.length >= 2);
      assert.ok(entry.idealFor.en.length >= 2);
      assert.ok(entry.sandboxStarter.trim().length > 5);
    }
  });
});
