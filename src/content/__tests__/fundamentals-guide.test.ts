import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FUNDAMENTALS_GUIDE,
  FundamentalsGuideSchema,
  getAllFundamentalsModules,
  getFundamentalsModuleById,
  getFundamentalsSandboxPreset,
} from "@/content/fundamentals-guide";
import { getAllUniversalLessons } from "@/lib/content/universal-lessons";
import {
  calculateFundamentalsStats,
  calculateLocalActivityStats,
  exportRepositoryBackup,
  FUNDAMENTALS_PACK_ID,
  getLessonDisplayStatus,
  importRepositoryBackup,
  InMemoryProgressRepository,
  listCompletedFundamentalsIds,
  makeFundamentalsProgressKey,
  resetLearningProgress,
  resolveContinueLesson,
  setFundamentalsModuleCompleted,
  toggleFundamentalsModuleCompleted,
} from "@/lib/storage";

const universalLessons = getAllUniversalLessons();

describe("FUNDAMENTALS_GUIDE schema and content", () => {
  it("validates all 12 ordered bilingual modules against FundamentalsGuideSchema", () => {
    const parsed = FundamentalsGuideSchema.safeParse(FUNDAMENTALS_GUIDE);
    assert.equal(parsed.success, true);
    assert.equal(FUNDAMENTALS_GUIDE.length, 12);

    const allModules = getAllFundamentalsModules();
    assert.equal(allModules.length, 12);

    const seenIds = new Set<string>();
    allModules.forEach((mod, index) => {
      assert.equal(mod.order, index + 1);
      assert.equal(seenIds.has(mod.id), false);
      seenIds.add(mod.id);

      assert.ok(mod.title.es.trim().length > 0);
      assert.ok(mod.title.en.trim().length > 0);
      assert.ok(mod.subtitle.es.trim().length > 0);
      assert.ok(mod.subtitle.en.trim().length > 0);
      assert.ok(mod.plainExplanation.es.length >= 2);
      assert.ok(mod.plainExplanation.en.length >= 2);
      assert.ok(mod.keyTakeaways.es.length >= 2);
      assert.ok(mod.keyTakeaways.en.length >= 2);
      assert.ok(mod.anatomyTokens.length >= 3);

      if (mod.order <= 10) {
        assert.equal(mod.comparator.kind, "languages");
        assert.ok(mod.comparator.python.code.trim().length > 0);
        assert.ok(mod.comparator.javascript.code.trim().length > 0);
        assert.ok(mod.comparator.rust.code.trim().length > 0);
        assert.ok(mod.sandboxPresets);
        assert.ok(mod.sandboxPresets.python.code.trim().length > 0);
        assert.ok(mod.sandboxPresets.javascript.code.trim().length > 0);
      } else {
        assert.equal(mod.comparator.kind, "command_response");
        assert.ok(mod.comparator.items.length >= 2);
      }

      // Every tokenId referenced inside interactiveSnippet must exist
      const tokenIds = new Set(mod.anatomyTokens.map((t) => t.id));
      for (const line of mod.interactiveSnippet.lines) {
        for (const part of line) {
          if (part.tokenId) {
            assert.ok(
              tokenIds.has(part.tokenId),
              `Unknown tokenId "${part.tokenId}" in module "${mod.id}"`,
            );
          }
        }
      }
    });
  });

  it("covers all required topics in Module 1, 10, 11, and 12", () => {
    const mod1 = getFundamentalsModuleById("symbols-map");
    assert.ok(mod1);
    assert.equal(mod1.order, 1);
    const mod1Tokens = new Set(mod1.anatomyTokens.map((t) => t.id));
    for (const id of [
      "parens",
      "brackets",
      "braces",
      "colon",
      "semicolon",
      "quotes",
      "assign_vs_eq",
      "comments",
      "indentation",
    ]) {
      assert.ok(mod1Tokens.has(id), `Module 1 missing required token "${id}"`);
    }

    const mod10 = getFundamentalsModuleById("classes-objects");
    assert.ok(mod10);
    assert.equal(mod10.order, 10);
    const mod10Tokens = new Set(mod10.anatomyTokens.map((t) => t.id));
    assert.ok(mod10Tokens.has("class_kw"));
    assert.ok(mod10Tokens.has("self_this"));

    const mod11 = getFundamentalsModuleById("terminal-and-git");
    assert.ok(mod11);
    assert.equal(mod11.order, 11);
    const mod11Tokens = new Set(mod11.anatomyTokens.map((t) => t.id));
    for (const id of [
      "nav_cmds",
      "run_script",
      "git_status",
      "git_add",
      "git_commit",
      "git_branch",
      "git_merge",
    ]) {
      assert.ok(mod11Tokens.has(id), `Module 11 missing required token "${id}"`);
    }

    const mod12 = getFundamentalsModuleById("frontend-backend-api-db");
    assert.ok(mod12);
    assert.equal(mod12.order, 12);
    const mod12Tokens = new Set(mod12.anatomyTokens.map((t) => t.id));
    for (const id of [
      "http_get",
      "http_post",
      "json_body",
      "status_200",
      "status_404",
      "status_500",
      "env_vars",
    ]) {
      assert.ok(mod12Tokens.has(id), `Module 12 missing required token "${id}"`);
    }
  });

  it("rejects invalid guide payloads via Zod", () => {
    // Fewer than 12 modules
    assert.equal(
      FundamentalsGuideSchema.safeParse(FUNDAMENTALS_GUIDE.slice(0, 11)).success,
      false,
    );

    // Missing English translation
    const missingEn = structuredClone(FUNDAMENTALS_GUIDE);
    const first = missingEn[0];
    assert.ok(first);
    first.title.en = "";
    assert.equal(FundamentalsGuideSchema.safeParse(missingEn).success, false);

    // Dangling tokenId inside interactiveSnippet
    const danglingToken = structuredClone(FUNDAMENTALS_GUIDE);
    const dtFirst = danglingToken[0];
    assert.ok(dtFirst);
    const firstLine = dtFirst.interactiveSnippet.lines[0];
    assert.ok(firstLine);
    firstLine.push({ text: "?", tokenId: "non-existent-token" });
    assert.equal(
      FundamentalsGuideSchema.safeParse(danglingToken).success,
      false,
    );

    // Duplicate order
    const dupOrder = structuredClone(FUNDAMENTALS_GUIDE);
    assert.ok(dupOrder[1]);
    dupOrder[1].order = 1;
    assert.equal(FundamentalsGuideSchema.safeParse(dupOrder).success, false);

    // Non-contiguous order (gap)
    const gapOrder = structuredClone(FUNDAMENTALS_GUIDE);
    assert.ok(gapOrder[11]);
    gapOrder[11].order = 15;
    assert.equal(FundamentalsGuideSchema.safeParse(gapOrder).success, false);

    // Code module missing sandboxPresets
    const missingPreset = structuredClone(FUNDAMENTALS_GUIDE);
    assert.ok(missingPreset[9]);
    delete missingPreset[9].sandboxPresets;
    assert.equal(
      FundamentalsGuideSchema.safeParse(missingPreset).success,
      false,
    );
  });

  it("resolves sandbox presets safely for code modules (1-10) and returns null for non-code modules (11-12)", () => {
    const pyPreset = getFundamentalsSandboxPreset("symbols-map", "python");
    assert.ok(pyPreset);
    assert.equal(pyPreset.language, "python");
    assert.equal(pyPreset.module.id, "symbols-map");
    assert.ok(pyPreset.code.includes("print("));

    const classPy = getFundamentalsSandboxPreset("classes-objects", "python");
    assert.ok(classPy);
    assert.ok(classPy.code.includes("class Usuario"));

    const classJs = getFundamentalsSandboxPreset(
      "classes-objects",
      "javascript",
    );
    assert.ok(classJs);
    assert.ok(classJs.code.includes("class Usuario"));

    const jsPreset = getFundamentalsSandboxPreset(
      "how-languages-work",
      "javascript",
    );
    assert.ok(jsPreset);
    assert.equal(jsPreset.language, "javascript");
    assert.ok(jsPreset.stdin.length > 0);
    assert.ok(jsPreset.code.includes("readInput()"));

    // Non-code modules return null
    assert.equal(getFundamentalsSandboxPreset("terminal-and-git", "python"), null);
    assert.equal(
      getFundamentalsSandboxPreset("frontend-backend-api-db", "javascript"),
      null,
    );

    // Unsupported language / unknown module return null
    assert.equal(getFundamentalsSandboxPreset("symbols-map", "rust"), null);
    assert.equal(
      getFundamentalsSandboxPreset("unknown-module", "python"),
      null,
    );
  });
});

describe("fundamentals IndexedDB progress helpers", () => {
  it("sets, toggles, lists, and calculates stats for completed modules", async () => {
    const repo = new InMemoryProgressRepository();
    const validIds = new Set(FUNDAMENTALS_GUIDE.map((m) => m.id));

    await setFundamentalsModuleCompleted(
      repo,
      "symbols-map",
      true,
      "2026-12-20T10:00:00.000Z",
    );
    await setFundamentalsModuleCompleted(
      repo,
      "variables-types",
      true,
      "2026-12-20T11:00:00.000Z",
    );
    const completed = await listCompletedFundamentalsIds(repo, validIds);
    assert.equal(completed.size, 2);
    assert.ok(completed.has("symbols-map"));
    assert.ok(completed.has("variables-types"));

    const saved = await repo.getProgress(
      makeFundamentalsProgressKey("symbols-map"),
    );
    assert.ok(saved);
    assert.equal(saved.packId, FUNDAMENTALS_PACK_ID);
    assert.equal(saved.status, "completed");
    assert.equal(saved.attempts, 0);
    assert.equal(saved.passedTests, 0);

    const toggledOff = await toggleFundamentalsModuleCompleted(
      repo,
      "symbols-map",
    );
    assert.equal(toggledOff, false);

    const progressList = await repo.listProgress();
    const stats = calculateFundamentalsStats(
      FUNDAMENTALS_GUIDE.map((m) => m.id),
      progressList,
    );
    assert.equal(stats.completedCount, 1);
    assert.equal(stats.totalModules, 12);
    assert.equal(stats.completionPercent, 8);
    assert.equal(stats.completedIds.has("variables-types"), true);
    assert.equal(stats.completedIds.has("symbols-map"), false);
  });

  it("does not distort universal lesson stats or continue target", async () => {
    const repo = new InMemoryProgressRepository();
    await setFundamentalsModuleCompleted(
      repo,
      "symbols-map",
      true,
      "2026-12-20T12:00:00.000Z",
    );
    await setFundamentalsModuleCompleted(
      repo,
      "frontend-backend-api-db",
      true,
      "2026-12-20T13:00:00.000Z",
    );

    const progressList = await repo.listProgress();
    const continueTarget = resolveContinueLesson(
      universalLessons,
      progressList,
      [],
    );
    assert.ok(continueTarget);
    assert.equal(continueTarget.lesson.order, 1);
    assert.equal(continueTarget.reason, "start_first");
    assert.equal(continueTarget.hasPriorActivity, false);

    assert.equal(
      getLessonDisplayStatus("universal-01-text-encoding", progressList, []),
      "not_started",
    );

    const activity = calculateLocalActivityStats(
      universalLessons,
      progressList,
      [],
      new Date(2026, 11, 20, 18, 0, 0),
    );
    assert.equal(activity.completedCount, 0);
    assert.equal(activity.totalAttempts, 0);
    assert.equal(activity.totalPassedTests, 0);
  });

  it("round-trips fundamentals progress through backup export/import and clears on safe reset", async () => {
    const repo = new InMemoryProgressRepository();
    await repo.savePreferences({ locale: "en", theme: "dark", fontSize: "lg" });
    await setFundamentalsModuleCompleted(
      repo,
      "terminal-and-git",
      true,
      "2026-12-20T10:00:00.000Z",
    );
    await repo.saveProgress({
      lessonId: "universal-01-text-encoding",
      packId: "pack-javascript",
      status: "completed",
      attempts: 1,
      passedTests: 4,
      totalTests: 4,
      completedAt: "2026-12-20T10:05:00.000Z",
      updatedAt: "2026-12-20T10:05:00.000Z",
    });

    const backup = await exportRepositoryBackup(repo);
    await repo.clearAll();
    assert.equal((await listCompletedFundamentalsIds(repo)).size, 0);

    const imported = await importRepositoryBackup(repo, backup);
    assert.equal(imported.importedProgress, 2);
    const restoredFundamentals = await listCompletedFundamentalsIds(repo);
    assert.equal(restoredFundamentals.size, 1);
    assert.ok(restoredFundamentals.has("terminal-and-git"));

    await resetLearningProgress(repo, { keepPreferences: true });
    assert.equal((await listCompletedFundamentalsIds(repo)).size, 0);
    assert.equal((await repo.listProgress()).length, 0);
    const prefs = await repo.getPreferences();
    assert.equal(prefs.locale, "en");
    assert.equal(prefs.theme, "dark");
    assert.equal(prefs.fontSize, "lg");
  });
});
