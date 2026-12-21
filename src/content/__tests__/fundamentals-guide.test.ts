import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FUNDAMENTALS_BLOCKS,
  FUNDAMENTALS_GUIDE,
  FundamentalsGuideSchema,
  getAllFundamentalsModules,
  getFundamentalsModuleById,
  getFundamentalsModulesByBlock,
  getFundamentalsSandboxPreset,
  SURVIVAL_TECH_GLOSSARY,
  TechGlossarySchema,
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

const ORIGINAL_12_IDS = [
  "symbols-map",
  "variables-types",
  "operators-logic",
  "decisions-conditionals",
  "loops-iteration",
  "collections-indexing",
  "functions-scope",
  "reading-errors-tracebacks",
  "how-languages-work",
  "classes-objects",
  "terminal-and-git",
  "frontend-backend-api-db",
] as const;

const NEW_BLOCK_0_IDS = [
  "computer-inside-files-paths",
  "internet-domains-ports-cache",
  "terminal-without-fear",
  "survival-tech-english-unblock",
] as const;

const NEW_BLOCK_7_IDS = [
  "data-traps-before-coding",
  "basic-security-backups",
  "design-for-real-people-pwa",
  "project-folder-map",
] as const;

const NEW_BLOCK_8_IDS = [
  "think-before-coding-pseudocode",
  "reading-code-and-clear-naming",
  "tricky-comparisons-type-coercion",
  "empty-values-null-undefined-none",
  "real-world-strings-clean-search-format",
  "nested-data-and-real-json",
  "handling-errors-try-catch-except",
  "events-forms-and-screen-state",
  "async-await-loading-network-errors",
] as const;

const NEW_BLOCK_9_IDS = [
  "packages-npm-package-json-pip",
  "git-branches-undo-worktrees-conflicts",
  "private-keys-env-local-apis-ai",
  "relational-databases-tables-rows-ids",
  "basic-sql-select-insert-update-delete",
  "accounts-sessions-cookies-and-rls",
  "localhost-to-internet-github-vercel-build",
  "browser-debugging-devtools-network-pwa-cache",
  "test-ai-workflow-and-launch-mvp",
] as const;

describe("FUNDAMENTALS_GUIDE schema and content", () => {
  it("validates all ordered bilingual modules across Blocks 0..9", () => {
    const parsed = FundamentalsGuideSchema.safeParse(FUNDAMENTALS_GUIDE);
    assert.equal(parsed.success, true);
    assert.equal(FUNDAMENTALS_GUIDE.length, 38);
    assert.equal(FUNDAMENTALS_BLOCKS.length, 10);

    const allModules = getAllFundamentalsModules();
    assert.equal(allModules.length, FUNDAMENTALS_GUIDE.length);

    const seenIds = new Set<string>();
    allModules.forEach((mod, index) => {
      assert.equal(mod.order, index + 1);
      assert.equal(seenIds.has(mod.id), false);
      seenIds.add(mod.id);

      assert.ok(mod.block >= 0 && mod.block <= 9);
      assert.ok(mod.title.es.trim().length > 0);
      assert.ok(mod.title.en.trim().length > 0);
      assert.ok(mod.subtitle.es.trim().length > 0);
      assert.ok(mod.subtitle.en.trim().length > 0);
      assert.ok(mod.plainExplanation.es.length >= 2);
      assert.ok(mod.plainExplanation.en.length >= 2);
      assert.ok(mod.keyTakeaways.es.length >= 2);
      assert.ok(mod.keyTakeaways.en.length >= 2);
      assert.ok(mod.anatomyTokens.length >= 3);

      if (mod.comparator.kind === "languages") {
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

  it("preserves all 12 original module IDs and their core tokens", () => {
    for (const id of ORIGINAL_12_IDS) {
      const mod = getFundamentalsModuleById(id);
      assert.ok(mod, `Missing preserved module "${id}"`);
      assert.ok(
        mod.block >= 1 && mod.block <= 6,
        `Original module "${id}" should sit in Blocks 1..6`,
      );
    }

    const mod1 = getFundamentalsModuleById("symbols-map");
    assert.ok(mod1);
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
      assert.ok(mod1Tokens.has(id), `symbols-map missing token "${id}"`);
    }

    const mod10 = getFundamentalsModuleById("classes-objects");
    assert.ok(mod10);
    const mod10Tokens = new Set(mod10.anatomyTokens.map((t) => t.id));
    assert.ok(mod10Tokens.has("class_kw"));
    assert.ok(mod10Tokens.has("self_this"));

    const mod11 = getFundamentalsModuleById("terminal-and-git");
    assert.ok(mod11);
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
      assert.ok(mod11Tokens.has(id), `terminal-and-git missing token "${id}"`);
    }

    const mod12 = getFundamentalsModuleById("frontend-backend-api-db");
    assert.ok(mod12);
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
      assert.ok(
        mod12Tokens.has(id),
        `frontend-backend-api-db missing token "${id}"`,
      );
    }
  });

  it("includes the 4 new Block 0 and 4 new Block 7 modules with labs and quick checks", () => {
    const block0 = getFundamentalsModulesByBlock(0);
    const block7 = getFundamentalsModulesByBlock(7);
    assert.equal(block0.length, 4);
    assert.equal(block7.length, 4);

    for (const id of NEW_BLOCK_0_IDS) {
      const mod = getFundamentalsModuleById(id);
      assert.ok(mod, `Missing Block 0 module "${id}"`);
      assert.equal(mod.block, 0);
      assert.equal(mod.level, "basic");
      assert.ok(mod.interactiveLab);
      assert.ok(mod.quickCheck);
    }

    for (const id of NEW_BLOCK_7_IDS) {
      const mod = getFundamentalsModuleById(id);
      assert.ok(mod, `Missing Block 7 module "${id}"`);
      assert.equal(mod.block, 7);
      assert.equal(mod.level, "practical");
      assert.ok(mod.interactiveLab);
      assert.ok(mod.quickCheck);
    }
  });

  it("includes the 9 new Block 8 modules (orders 21..29) with quick checks and interactive labs", () => {
    const block8 = getFundamentalsModulesByBlock(8);
    assert.equal(block8.length, 9);

    NEW_BLOCK_8_IDS.forEach((id, idx) => {
      const mod = getFundamentalsModuleById(id);
      assert.ok(mod, `Missing Block 8 module "${id}"`);
      assert.equal(mod.order, 21 + idx);
      assert.equal(mod.block, 8);
      assert.equal(mod.level, "practical");
      assert.ok(mod.quickCheck);
    });

    for (const id of NEW_BLOCK_8_IDS.slice(0, 7)) {
      const mod = getFundamentalsModuleById(id);
      assert.ok(mod?.sandboxPresets);
    }

    for (const id of NEW_BLOCK_8_IDS.slice(7)) {
      const mod = getFundamentalsModuleById(id);
      assert.equal(mod?.comparator.kind, "command_response");
    }

    assert.equal(
      getFundamentalsModuleById("tricky-comparisons-type-coercion")?.interactiveLab,
      "coercion_lab",
    );
    assert.equal(
      getFundamentalsModuleById("events-forms-and-screen-state")?.interactiveLab,
      "events_state_lab",
    );
    assert.equal(
      getFundamentalsModuleById("async-await-loading-network-errors")?.interactiveLab,
      "async_network_lab",
    );
  });

  it("includes the 9 new Block 9 modules (orders 30..38) with quick checks and interactive labs", () => {
    const block9 = getFundamentalsModulesByBlock(9);
    assert.equal(block9.length, 9);

    NEW_BLOCK_9_IDS.forEach((id, idx) => {
      const mod = getFundamentalsModuleById(id);
      assert.ok(mod, `Missing Block 9 module "${id}"`);
      assert.equal(mod.order, 30 + idx);
      assert.equal(mod.block, 9);
      assert.equal(mod.level, "practical");
      assert.equal(mod.comparator.kind, "command_response");
      assert.ok(mod.quickCheck);
    });

    assert.equal(
      getFundamentalsModuleById("basic-sql-select-insert-update-delete")?.interactiveLab,
      "sql_crud_lab",
    );
    assert.equal(
      getFundamentalsModuleById("localhost-to-internet-github-vercel-build")?.interactiveLab,
      "deploy_pipeline_lab",
    );
    assert.equal(
      getFundamentalsModuleById("test-ai-workflow-and-launch-mvp")?.interactiveLab,
      "mvp_launch_lab",
    );
  });

  it("validates the survival tech English glossary (including Blocks 8 and 9 terms)", () => {
    const parsed = TechGlossarySchema.safeParse(SURVIVAL_TECH_GLOSSARY);
    assert.equal(parsed.success, true);
    assert.ok(
      SURVIVAL_TECH_GLOSSARY.length >= 55 &&
        SURVIVAL_TECH_GLOSSARY.length <= 80,
    );

    const ids = new Set(SURVIVAL_TECH_GLOSSARY.map((e) => e.id));
    for (const required of [
      "string",
      "array",
      "object",
      "return",
      "branch",
      "commit",
      "merge",
      "timeout",
      "refused",
      "undefined",
      "null",
      "build",
      "deploy",
      "env",
      "cache",
      "localhost",
      "bug",
      "parse",
      "render",
      "pseudocode",
      "coercion",
      "none",
      "json",
      "try-catch",
      "event",
      "state",
      "async-await",
      "promise",
      "fallback",
      "lockfile",
      "worktree",
      "conflict",
      "primary-key",
      "foreign-key",
      "sql",
      "rls",
      "cookie",
      "devtools",
      "mvp",
    ]) {
      assert.ok(ids.has(required), `Glossary missing required word "${required}"`);
    }
  });

  it("rejects invalid guide payloads via Zod", () => {
    // Fewer than 38 modules
    assert.equal(
      FundamentalsGuideSchema.safeParse(FUNDAMENTALS_GUIDE.slice(0, 37))
        .success,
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
    const last = gapOrder[gapOrder.length - 1];
    assert.ok(last);
    last.order = 99;
    assert.equal(FundamentalsGuideSchema.safeParse(gapOrder).success, false);

    // Code module missing sandboxPresets
    const missingPreset = structuredClone(FUNDAMENTALS_GUIDE);
    const trapsMod = missingPreset.find(
      (m) => m.id === "data-traps-before-coding",
    );
    assert.ok(trapsMod);
    delete trapsMod.sandboxPresets;
    assert.equal(
      FundamentalsGuideSchema.safeParse(missingPreset).success,
      false,
    );

    // Decreasing block order
    const badBlock = structuredClone(FUNDAMENTALS_GUIDE);
    assert.ok(badBlock[0]);
    badBlock[0].block = 7;
    assert.equal(FundamentalsGuideSchema.safeParse(badBlock).success, false);
  });

  it("resolves sandbox presets safely for code modules and returns null for non-code modules", () => {
    const pyPreset = getFundamentalsSandboxPreset("symbols-map", "python");
    assert.ok(pyPreset);
    assert.equal(pyPreset.language, "python");
    assert.equal(pyPreset.module.id, "symbols-map");
    assert.ok(pyPreset.code.includes("print("));

    const trapsPy = getFundamentalsSandboxPreset(
      "data-traps-before-coding",
      "python",
    );
    assert.ok(trapsPy);
    assert.ok(trapsPy.code.includes("frutas[0]"));

    const trapsJs = getFundamentalsSandboxPreset(
      "data-traps-before-coding",
      "javascript",
    );
    assert.ok(trapsJs);
    assert.ok(trapsJs.code.includes("Number("));

    const jsPreset = getFundamentalsSandboxPreset(
      "how-languages-work",
      "javascript",
    );
    assert.ok(jsPreset);
    assert.equal(jsPreset.language, "javascript");
    assert.ok(jsPreset.stdin.length > 0);
    assert.ok(jsPreset.code.includes("readInput()"));

    // Non-code modules return null
    assert.equal(
      getFundamentalsSandboxPreset("terminal-and-git", "python"),
      null,
    );
    assert.equal(
      getFundamentalsSandboxPreset("computer-inside-files-paths", "javascript"),
      null,
    );
    assert.equal(
      getFundamentalsSandboxPreset("basic-security-backups", "python"),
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
  it("sets, toggles, lists, and calculates dynamic stats for completed modules", async () => {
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
      "computer-inside-files-paths",
      true,
      "2026-12-20T11:00:00.000Z",
    );
    const completed = await listCompletedFundamentalsIds(repo, validIds);
    assert.equal(completed.size, 2);
    assert.ok(completed.has("symbols-map"));
    assert.ok(completed.has("computer-inside-files-paths"));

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
    const total = FUNDAMENTALS_GUIDE.length;
    const stats = calculateFundamentalsStats(
      FUNDAMENTALS_GUIDE.map((m) => m.id),
      progressList,
    );
    assert.equal(stats.completedCount, 1);
    assert.equal(stats.totalModules, total);
    assert.equal(stats.completionPercent, Math.round((1 / total) * 100));
    assert.equal(stats.completedIds.has("computer-inside-files-paths"), true);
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
