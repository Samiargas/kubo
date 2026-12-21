import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getSupabaseBrowserClient,
  getSupabaseConfigStatus,
  getSupabasePublicConfig,
  isSupabaseConfigured,
  resetSupabaseBrowserClientForTests,
} from "@/lib/auth";
import type {
  LessonDraft,
  LessonProgress,
  UserPreferences,
} from "@/lib/contracts";
import {
  type CloudSyncRemoteAdapter,
  createDefaultUserPreferences,
  EPOCH_ISO,
  FUNDAMENTALS_PACK_ID,
  InMemoryProgressRepository,
  makeFundamentalsProgressKey,
  makeSandboxDraftKey,
  mergeLearningDataset,
  mergeLessonDraft,
  mergeLessonProgress,
  mergeUserPreferences,
  migrateGuestDataToAccount,
  normalizeIsoTimestamp,
  type SyncDatasetSnapshot,
  syncRepositoryWithCloud,
} from "@/lib/storage";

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
    code: "console.log('local');",
    updatedAt: "2026-12-20T12:00:00.000Z",
    ...overrides,
  };
}

function makePrefs(
  overrides: Partial<UserPreferences> = {},
): UserPreferences {
  return {
    locale: "es",
    theme: "system",
    fontSize: "md",
    updatedAt: "2026-12-20T12:00:00.000Z",
    ...overrides,
  };
}

class FakeRemoteAdapter implements CloudSyncRemoteAdapter {
  snapshot: SyncDatasetSnapshot;
  shouldFailWith: Error | null = null;
  fetchCalls = 0;
  upsertProfileCalls = 0;
  upsertProgressCalls = 0;
  upsertDraftsCalls = 0;
  deletedDraftIds: string[] = [];

  constructor(initial?: Partial<SyncDatasetSnapshot>) {
    this.snapshot = {
      preferences: initial?.preferences ?? makePrefs({ updatedAt: EPOCH_ISO }),
      progress: initial?.progress ? [...initial.progress] : [],
      drafts: initial?.drafts ? [...initial.drafts] : [],
    };
  }

  async fetchSnapshot(): Promise<SyncDatasetSnapshot> {
    this.fetchCalls += 1;
    if (this.shouldFailWith) throw this.shouldFailWith;
    return {
      preferences: { ...this.snapshot.preferences },
      progress: this.snapshot.progress.map((item) => ({ ...item })),
      drafts: this.snapshot.drafts.map((item) => ({ ...item })),
    };
  }

  async upsertProfilePreferences(
    _userId: string,
    preferences: UserPreferences,
  ): Promise<void> {
    this.upsertProfileCalls += 1;
    if (this.shouldFailWith) throw this.shouldFailWith;
    this.snapshot.preferences = { ...preferences };
  }

  async upsertProgress(
    _userId: string,
    items: LessonProgress[],
  ): Promise<void> {
    this.upsertProgressCalls += 1;
    if (this.shouldFailWith) throw this.shouldFailWith;
    const map = new Map(this.snapshot.progress.map((i) => [i.lessonId, i]));
    for (const item of items) {
      map.set(item.lessonId, { ...item });
    }
    this.snapshot.progress = Array.from(map.values());
  }

  async upsertDrafts(_userId: string, items: LessonDraft[]): Promise<void> {
    this.upsertDraftsCalls += 1;
    if (this.shouldFailWith) throw this.shouldFailWith;
    const map = new Map(this.snapshot.drafts.map((i) => [i.lessonId, i]));
    for (const item of items) {
      map.set(item.lessonId, { ...item });
    }
    this.snapshot.drafts = Array.from(map.values());
  }

  async deleteDrafts(_userId: string, lessonIds: string[]): Promise<void> {
    if (this.shouldFailWith) throw this.shouldFailWith;
    this.deletedDraftIds.push(...lessonIds);
    const deleteSet = new Set(lessonIds);
    this.snapshot.drafts = this.snapshot.drafts.filter(
      (draft) => !deleteSet.has(draft.lessonId),
    );
  }
}

describe("Supabase optional configuration without credentials", () => {
  it("reports missing_env cleanly when URL or anon key are absent", () => {
    const empty = getSupabaseConfigStatus({});
    assert.equal(empty.configured, false);
    assert.equal(empty.config, null);
    assert.equal(empty.reason, "missing_env");
    assert.equal(isSupabaseConfigured({}), false);
    assert.equal(getSupabasePublicConfig({}), null);

    const partial = getSupabaseConfigStatus({
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "   ",
    });
    assert.equal(partial.configured, false);
    assert.equal(partial.reason, "missing_env");
  });

  it("rejects non-http(s) or malformed URLs safely", () => {
    const invalid = getSupabaseConfigStatus({
      NEXT_PUBLIC_SUPABASE_URL: "not-a-valid-url",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-123",
    });
    assert.equal(invalid.configured, false);
    assert.equal(invalid.reason, "invalid_url");

    const ftp = getSupabaseConfigStatus({
      NEXT_PUBLIC_SUPABASE_URL: "ftp://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-123",
    });
    assert.equal(ftp.configured, false);
    assert.equal(ftp.reason, "invalid_url");
  });

  it("normalizes trailing slashes for valid Supabase config", () => {
    const valid = getSupabaseConfigStatus({
      NEXT_PUBLIC_SUPABASE_URL: "https://demo.supabase.co///",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "  anon-key-xyz  ",
    });
    assert.equal(valid.configured, true);
    assert.equal(valid.reason, "ok");
    assert.deepEqual(valid.config, {
      url: "https://demo.supabase.co",
      anonKey: "anon-key-xyz",
    });
  });

  it("returns null from getSupabaseBrowserClient without throwing when unconfigured", () => {
    resetSupabaseBrowserClientForTests();
    const client = getSupabaseBrowserClient();
    assert.equal(client, null);
  });
});

describe("pure merge functions", () => {
  it("normalizes PostgreSQL offset timestamps to strict UTC ISO strings", () => {
    assert.equal(
      normalizeIsoTimestamp("2026-12-20T12:00:00+00:00"),
      "2026-12-20T12:00:00.000Z",
    );
    assert.equal(
      normalizeIsoTimestamp("2026-12-20T14:00:00+02:00"),
      "2026-12-20T12:00:00.000Z",
    );
    assert.equal(normalizeIsoTimestamp("invalid"), null);
    assert.equal(normalizeIsoTimestamp(null), null);
  });

  it("never regresses completed status back to in_progress or not_started", () => {
    const localCompleted = makeProgress({
      lessonId: "universal-01-text-encoding",
      status: "completed",
      attempts: 4,
      passedTests: 5,
      totalTests: 5,
      completedAt: "2026-12-19T10:00:00.000Z",
      updatedAt: "2026-12-19T10:00:00.000Z",
    });
    const remoteOlderInProgress = makeProgress({
      lessonId: "universal-01-text-encoding",
      status: "in_progress",
      attempts: 2,
      passedTests: 2,
      totalTests: 5,
      completedAt: null,
      updatedAt: "2026-12-20T18:00:00.000Z",
    });

    const mergedLocalFirst = mergeLessonProgress(
      localCompleted,
      remoteOlderInProgress,
    );
    assert.equal(mergedLocalFirst.status, "completed");
    assert.equal(mergedLocalFirst.attempts, 4);
    assert.equal(mergedLocalFirst.passedTests, 5);
    assert.equal(mergedLocalFirst.totalTests, 5);
    assert.equal(mergedLocalFirst.completedAt, "2026-12-19T10:00:00.000Z");
    assert.equal(mergedLocalFirst.updatedAt, "2026-12-20T18:00:00.000Z");

    const mergedRemoteFirst = mergeLessonProgress(
      remoteOlderInProgress,
      localCompleted,
    );
    assert.equal(mergedRemoteFirst.status, "completed");
    assert.equal(mergedRemoteFirst.attempts, 4);
    assert.equal(mergedRemoteFirst.completedAt, "2026-12-19T10:00:00.000Z");

    const localNotStarted = makeProgress({
      lessonId: "universal-01-text-encoding",
      status: "not_started",
      attempts: 0,
      passedTests: 0,
      totalTests: 5,
      updatedAt: "2026-12-21T00:00:00.000Z",
    });
    assert.equal(
      mergeLessonProgress(localNotStarted, localCompleted).status,
      "completed",
    );
  });

  it("never regresses in_progress back to not_started and preserves earliest completedAt", () => {
    const a = makeProgress({
      lessonId: "universal-02-variables-types",
      status: "in_progress",
      attempts: 2,
      updatedAt: "2026-12-20T10:00:00.000Z",
    });
    const b = makeProgress({
      lessonId: "universal-02-variables-types",
      status: "not_started",
      attempts: 0,
      updatedAt: "2026-12-20T12:00:00.000Z",
    });
    assert.equal(mergeLessonProgress(a, b).status, "in_progress");
    assert.equal(mergeLessonProgress(a, b).attempts, 2);

    const earlyComplete = makeProgress({
      lessonId: "universal-02-variables-types",
      status: "completed",
      completedAt: "2026-12-18T08:00:00.000Z",
      updatedAt: "2026-12-18T08:00:00.000Z",
    });
    const laterComplete = makeProgress({
      lessonId: "universal-02-variables-types",
      status: "completed",
      completedAt: "2026-12-20T09:00:00.000Z",
      updatedAt: "2026-12-20T09:00:00.000Z",
    });
    assert.equal(
      mergeLessonProgress(earlyComplete, laterComplete).completedAt,
      "2026-12-18T08:00:00.000Z",
    );
  });

  it("supports fundamentals::* modules and combines attempts cleanly", () => {
    const key = makeFundamentalsProgressKey("symbols-map");
    const localMod = makeProgress({
      lessonId: key,
      packId: FUNDAMENTALS_PACK_ID,
      status: "completed",
      attempts: 1,
      passedTests: 0,
      totalTests: 0,
      completedAt: "2026-12-19T12:00:00.000Z",
      updatedAt: "2026-12-19T12:00:00.000Z",
    });
    const remoteMod = makeProgress({
      lessonId: key,
      packId: "pack-legacy",
      status: "in_progress",
      attempts: 3,
      passedTests: 0,
      totalTests: 0,
      updatedAt: "2026-12-20T12:00:00.000Z",
    });

    const regular = mergeLessonProgress(localMod, remoteMod);
    assert.equal(regular.packId, FUNDAMENTALS_PACK_ID);
    assert.equal(regular.status, "completed");
    assert.equal(regular.attempts, 3);

    const additive = mergeLessonProgress(localMod, remoteMod, {
      additiveAttempts: true,
    });
    assert.equal(additive.status, "completed");
    assert.equal(additive.attempts, 4);
  });

  it("resolves code drafts (lesson and sandbox::*) by newest updatedAt and prefers local on tie", () => {
    const older = makeDraft({
      lessonId: "universal-01-text-encoding::javascript",
      code: "console.log('old');",
      updatedAt: "2026-12-20T10:00:00.000Z",
    });
    const newer = makeDraft({
      lessonId: "universal-01-text-encoding::javascript",
      code: "console.log('new');",
      cursorOffset: 12,
      updatedAt: "2026-12-20T15:00:00.000Z",
    });

    assert.equal(mergeLessonDraft(older, newer).code, "console.log('new');");
    assert.equal(mergeLessonDraft(newer, older).code, "console.log('new');");

    const sandboxLocal = makeDraft({
      lessonId: makeSandboxDraftKey("python"),
      packId: "pack-python",
      code: "print('local tie')",
      updatedAt: "2026-12-20T15:00:00.000Z",
    });
    const sandboxRemote = makeDraft({
      lessonId: makeSandboxDraftKey("python"),
      packId: "pack-python",
      code: "print('remote tie')",
      updatedAt: "2026-12-20T15:00:00.000Z",
    });
    assert.equal(
      mergeLessonDraft(sandboxLocal, sandboxRemote).code,
      "print('local tie')",
    );
  });

  it("resolves preferences by newest updatedAt so fresh defaults never overwrite cloud preferences", () => {
    const defaultLocal = createDefaultUserPreferences();
    assert.equal(defaultLocal.updatedAt, EPOCH_ISO);

    const cloudPrefs = makePrefs({
      locale: "en",
      theme: "dark",
      fontSize: "lg",
      updatedAt: "2026-12-20T09:00:00.000Z",
    });

    const winner = mergeUserPreferences(defaultLocal, cloudPrefs);
    assert.equal(winner.locale, "en");
    assert.equal(winner.theme, "dark");
    assert.equal(winner.fontSize, "lg");

    const newerLocal = makePrefs({
      locale: "es",
      theme: "light",
      fontSize: "xl",
      updatedAt: "2026-12-20T18:00:00.000Z",
    });
    assert.equal(mergeUserPreferences(newerLocal, cloudPrefs).theme, "light");
  });

  it("computes minimal local/remote diffs in mergeLearningDataset", () => {
    const plan = mergeLearningDataset(
      {
        preferences: makePrefs({ updatedAt: "2026-12-20T10:00:00.000Z" }),
        progress: [
          makeProgress({
            lessonId: "universal-01-text-encoding",
            status: "completed",
            attempts: 2,
            passedTests: 5,
            totalTests: 5,
            completedAt: "2026-12-20T10:00:00.000Z",
          }),
        ],
        drafts: [
          makeDraft({
            lessonId: "universal-01-text-encoding::javascript",
            code: "console.log('local newer');",
            updatedAt: "2026-12-20T12:00:00.000Z",
          }),
        ],
      },
      {
        preferences: makePrefs({
          theme: "dark",
          updatedAt: "2026-12-20T11:00:00.000Z",
        }),
        progress: [
          makeProgress({
            lessonId: makeFundamentalsProgressKey("variables-types"),
            packId: FUNDAMENTALS_PACK_ID,
            status: "completed",
            attempts: 0,
            passedTests: 0,
            totalTests: 0,
            completedAt: "2026-12-20T09:00:00.000Z",
            updatedAt: "2026-12-20T09:00:00.000Z",
          }),
        ],
        drafts: [
          makeDraft({
            lessonId: "universal-01-text-encoding::javascript",
            code: "console.log('remote older');",
            updatedAt: "2026-12-20T08:00:00.000Z",
          }),
        ],
      },
    );

    assert.equal(plan.localWrites.preferences?.theme, "dark");
    assert.equal(plan.remoteWrites.preferences, null);
    assert.equal(plan.localWrites.progress.length, 1);
    assert.equal(
      plan.localWrites.progress[0]?.lessonId,
      makeFundamentalsProgressKey("variables-types"),
    );
    assert.equal(plan.remoteWrites.progress.length, 1);
    assert.equal(
      plan.remoteWrites.progress[0]?.lessonId,
      "universal-01-text-encoding",
    );
    assert.equal(plan.localWrites.drafts.length, 0);
    assert.equal(plan.remoteWrites.drafts.length, 1);
    assert.equal(
      plan.remoteWrites.drafts[0]?.code,
      "console.log('local newer');",
    );
  });
});

describe("guest migration, offline queue, and online retry", () => {
  it("migrates guest IndexedDB data into an existing account without losing progress or attempts", async () => {
    const repo = new InMemoryProgressRepository();
    await repo.savePreferences({
      locale: "en",
      theme: "dark",
      fontSize: "lg",
      updatedAt: "2026-12-20T14:00:00.000Z",
    });
    await repo.saveProgress(
      makeProgress({
        lessonId: "universal-01-text-encoding",
        status: "in_progress",
        attempts: 3,
        passedTests: 2,
        totalTests: 5,
        updatedAt: "2026-12-20T14:00:00.000Z",
      }),
    );
    await repo.saveProgress(
      makeProgress({
        lessonId: makeFundamentalsProgressKey("symbols-map"),
        packId: FUNDAMENTALS_PACK_ID,
        status: "completed",
        attempts: 1,
        passedTests: 0,
        totalTests: 0,
        completedAt: "2026-12-20T13:00:00.000Z",
        updatedAt: "2026-12-20T13:00:00.000Z",
      }),
    );
    await repo.saveDraft(
      makeDraft({
        lessonId: makeSandboxDraftKey("javascript"),
        code: "console.log('guest sandbox');",
        updatedAt: "2026-12-20T14:30:00.000Z",
      }),
    );

    const remote = new FakeRemoteAdapter({
      preferences: makePrefs({
        locale: "es",
        theme: "light",
        updatedAt: "2026-12-19T10:00:00.000Z",
      }),
      progress: [
        makeProgress({
          lessonId: "universal-01-text-encoding",
          status: "completed",
          attempts: 2,
          passedTests: 5,
          totalTests: 5,
          completedAt: "2026-12-19T10:00:00.000Z",
          updatedAt: "2026-12-19T10:00:00.000Z",
        }),
      ],
      drafts: [
        makeDraft({
          lessonId: "universal-02-variables-types::python",
          packId: "pack-python",
          code: "x = 42",
          updatedAt: "2026-12-19T11:00:00.000Z",
        }),
      ],
    });

    const migrated = await migrateGuestDataToAccount({
      repo,
      remote,
      userId: "user-123",
      isOnline: true,
    });

    assert.equal(migrated.status, "synced");
    assert.equal(migrated.migratedProgress, 2);
    assert.equal(migrated.migratedDrafts, 1);
    assert.equal(migrated.migratedPreferences, true);
    assert.equal(migrated.pendingCount, 0);

    const localLesson1 = await repo.getProgress("universal-01-text-encoding");
    assert.equal(localLesson1?.status, "completed");
    assert.equal(localLesson1?.attempts, 5); // 3 guest + 2 remote
    assert.equal(localLesson1?.passedTests, 5);
    assert.equal(
      (await repo.getDraft("universal-02-variables-types::python"))?.code,
      "x = 42",
    );
    assert.equal(
      remote.snapshot.drafts.find(
        (d) => d.lessonId === makeSandboxDraftKey("javascript"),
      )?.code,
      "console.log('guest sandbox');",
    );

    // Subsequent regular sync must be idempotent (attempts stay at 5, not 10)
    const secondSync = await syncRepositoryWithCloud({
      repo,
      remote,
      userId: "user-123",
      isOnline: true,
    });
    assert.equal(secondSync.status, "synced");
    assert.equal(secondSync.appliedLocalCount, 0);
    assert.equal(secondSync.pushedRemoteCount, 0);
    assert.equal(
      (await repo.getProgress("universal-01-text-encoding"))?.attempts,
      5,
    );
  });

  it("queues local edits when offline and syncs cleanly once back online", async () => {
    const repo = new InMemoryProgressRepository();
    const remote = new FakeRemoteAdapter();

    await repo.saveDraft(
      makeDraft({
        lessonId: "universal-03-conditionals-boolean::javascript",
        code: "console.log('offline edit');",
        updatedAt: "2026-12-20T16:00:00.000Z",
      }),
    );

    const offlineResult = await syncRepositoryWithCloud({
      repo,
      remote,
      userId: "user-abc",
      isOnline: false,
    });
    assert.equal(offlineResult.status, "pending_connection");
    assert.equal(offlineResult.pendingCount, 1);
    assert.equal(remote.fetchCalls, 0);

    // Back online
    const onlineResult = await syncRepositoryWithCloud({
      repo,
      remote,
      userId: "user-abc",
      isOnline: true,
    });
    assert.equal(onlineResult.status, "synced");
    assert.equal(onlineResult.pendingCount, 0);
    assert.equal(remote.snapshot.drafts.length, 1);
    assert.equal(
      remote.snapshot.drafts[0]?.code,
      "console.log('offline edit');",
    );
  });

  it("preserves local data and records queue attempt errors on transient network failures", async () => {
    const repo = new InMemoryProgressRepository();
    const remote = new FakeRemoteAdapter();
    remote.shouldFailWith = new Error("Failed to fetch");

    await repo.saveProgress(
      makeProgress({
        lessonId: "universal-04-loops-iteration",
        status: "completed",
        completedAt: "2026-12-20T17:00:00.000Z",
      }),
    );

    const failed = await syncRepositoryWithCloud({
      repo,
      remote,
      userId: "user-xyz",
      isOnline: true,
    });
    assert.equal(failed.status, "pending_connection");
    assert.equal(failed.pendingCount, 1);

    const queue = await repo.listSyncQueue();
    assert.equal(queue.length, 1);
    assert.equal(queue[0]?.attempts, 1);
    assert.equal(queue[0]?.lastError, "Failed to fetch");
    assert.equal(
      (await repo.getProgress("universal-04-loops-iteration"))?.status,
      "completed",
    );
  });
});
