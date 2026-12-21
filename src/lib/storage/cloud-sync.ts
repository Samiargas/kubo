import type { SupabaseClient } from "@supabase/supabase-js";
import {
  type LessonDraft,
  LessonDraftSchema,
  type LessonProgress,
  LessonProgressSchema,
  type LessonProgressStatus,
  type UserPreferences,
  UserPreferencesSchema,
} from "@/lib/contracts";
import {
  FUNDAMENTALS_PACK_ID,
  isFundamentalsProgressKey,
} from "./fundamentals-progress";
import type { ProgressRepository } from "./repository";

export const EPOCH_ISO = "1970-01-01T00:00:00.000Z";
export const GUEST_MIGRATION_STORAGE_PREFIX =
  "codelearn:supabase-guest-migrated:";

export type CloudSyncStatus =
  | "local_mode"
  | "syncing"
  | "synced"
  | "pending_connection"
  | "error";

export interface SyncDatasetSnapshot {
  preferences: UserPreferences;
  progress: LessonProgress[];
  drafts: LessonDraft[];
}

export interface MergeOptions {
  /**
   * When `true` (initial guest-to-account migration), combines `attempts`
   * additively so no prior run history from either side is lost.
   * During regular background syncs (`false`), uses `Math.max` for idempotency.
   */
  additiveAttempts?: boolean;
}

export interface MergedSyncPlan {
  merged: SyncDatasetSnapshot;
  localWrites: {
    preferences: UserPreferences | null;
    progress: LessonProgress[];
    drafts: LessonDraft[];
  };
  remoteWrites: {
    preferences: UserPreferences | null;
    progress: LessonProgress[];
    drafts: LessonDraft[];
  };
}

export interface SyncUserMeta {
  email?: string | null;
  displayName?: string | null;
}

export interface CloudSyncRemoteAdapter {
  fetchSnapshot(userId: string): Promise<SyncDatasetSnapshot>;
  upsertProfilePreferences(
    userId: string,
    preferences: UserPreferences,
    userMeta?: SyncUserMeta,
  ): Promise<void>;
  upsertProgress(userId: string, items: LessonProgress[]): Promise<void>;
  upsertDrafts(userId: string, items: LessonDraft[]): Promise<void>;
  deleteDrafts?(userId: string, lessonIds: string[]): Promise<void>;
}

export interface SyncOperationResult {
  status: Exclude<CloudSyncStatus, "local_mode" | "syncing">;
  syncedAt: string | null;
  pendingCount: number;
  appliedLocalCount: number;
  pushedRemoteCount: number;
  preferencesChanged: boolean;
  errorMessage: string | null;
}

export interface GuestMigrationResult extends SyncOperationResult {
  migratedProgress: number;
  migratedDrafts: number;
  migratedPreferences: boolean;
}

const STATUS_RANK: Readonly<Record<LessonProgressStatus, number>> = {
  not_started: 0,
  in_progress: 1,
  completed: 2,
};

/**
 * Normalizes any parseable date string (e.g. PostgreSQL `+00:00` timestamps)
 * into strict UTC ISO-8601 format ending in `Z`, compatible with Zod v4
 * `z.iso.datetime()`.
 */
export function normalizeIsoTimestamp(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return null;
  return new Date(ms).toISOString();
}

function parseTimestampMs(iso: string | null | undefined): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function pickLatestIso(a: string, b: string): string {
  const aMs = parseTimestampMs(a);
  const bMs = parseTimestampMs(b);
  if (aMs >= bMs) {
    return normalizeIsoTimestamp(a) ?? EPOCH_ISO;
  }
  return normalizeIsoTimestamp(b) ?? EPOCH_ISO;
}

function pickEarliestValidIso(
  a: string | null,
  b: string | null,
): string | null {
  const normA = normalizeIsoTimestamp(a);
  const normB = normalizeIsoTimestamp(b);
  if (normA && normB) {
    return parseTimestampMs(normA) <= parseTimestampMs(normB) ? normA : normB;
  }
  return normA ?? normB;
}

function arePreferencesEqual(a: UserPreferences, b: UserPreferences): boolean {
  return (
    a.locale === b.locale &&
    a.theme === b.theme &&
    a.fontSize === b.fontSize &&
    parseTimestampMs(a.updatedAt) === parseTimestampMs(b.updatedAt)
  );
}

function areProgressEqual(a: LessonProgress, b: LessonProgress): boolean {
  return (
    a.lessonId === b.lessonId &&
    a.packId === b.packId &&
    a.status === b.status &&
    a.attempts === b.attempts &&
    a.passedTests === b.passedTests &&
    a.totalTests === b.totalTests &&
    normalizeIsoTimestamp(a.completedAt) ===
      normalizeIsoTimestamp(b.completedAt) &&
    parseTimestampMs(a.updatedAt) === parseTimestampMs(b.updatedAt)
  );
}

function areDraftsEqual(a: LessonDraft, b: LessonDraft): boolean {
  return (
    a.lessonId === b.lessonId &&
    a.packId === b.packId &&
    a.code === b.code &&
    (a.cursorOffset ?? null) === (b.cursorOffset ?? null) &&
    parseTimestampMs(a.updatedAt) === parseTimestampMs(b.updatedAt)
  );
}

// ---------------------------------------------------------------------------
// Pure merge functions (deterministic, side-effect free)
// ---------------------------------------------------------------------------

/**
 * Pure merge for lesson progress and `/fundamentals` modules:
 * - `completed` NEVER regresses to `in_progress` or `not_started`.
 * - `in_progress` never regresses to `not_started`.
 * - `attempts` are preserved without losing history (`+` during initial guest
 *   migration, `Math.max` during regular idempotent sync).
 * - `passedTests` and `totalTests` keep the highest observed counts.
 * - `completedAt` retains the earliest completion timestamp once completed.
 * - `updatedAt` keeps the newest timestamp.
 */
export function mergeLessonProgress(
  local: LessonProgress,
  remote: LessonProgress,
  options: MergeOptions = {},
): LessonProgress {
  const localRank = STATUS_RANK[local.status];
  const remoteRank = STATUS_RANK[remote.status];
  const status: LessonProgressStatus =
    localRank >= remoteRank ? local.status : remote.status;

  const localUpdatedMs = parseTimestampMs(local.updatedAt);
  const remoteUpdatedMs = parseTimestampMs(remote.updatedAt);
  const newest = localUpdatedMs >= remoteUpdatedMs ? local : remote;
  const updatedAt = pickLatestIso(local.updatedAt, remote.updatedAt);

  const attempts = options.additiveAttempts
    ? local.attempts + remote.attempts
    : Math.max(local.attempts, remote.attempts);

  const passedTests = Math.max(local.passedTests, remote.passedTests);
  const totalTests = Math.max(local.totalTests, remote.totalTests);

  const completedAt =
    status === "completed"
      ? (pickEarliestValidIso(local.completedAt, remote.completedAt) ??
        updatedAt)
      : null;

  const packId = isFundamentalsProgressKey(local.lessonId)
    ? FUNDAMENTALS_PACK_ID
    : newest.packId;

  return LessonProgressSchema.parse({
    lessonId: local.lessonId,
    packId,
    status,
    attempts,
    passedTests,
    totalTests,
    completedAt,
    updatedAt,
  });
}

/**
 * Pure merge for code drafts (both lesson drafts and `sandbox::*` drafts):
 * resolves by newest `updatedAt`; ties keep `local` (local-first).
 */
export function mergeLessonDraft(
  local: LessonDraft,
  remote: LessonDraft,
): LessonDraft {
  const localMs = parseTimestampMs(local.updatedAt);
  const remoteMs = parseTimestampMs(remote.updatedAt);
  const winner = localMs >= remoteMs ? local : remote;
  return LessonDraftSchema.parse({
    ...winner,
    updatedAt: normalizeIsoTimestamp(winner.updatedAt) ?? EPOCH_ISO,
  });
}

/**
 * Pure merge for user preferences: resolves by newest `updatedAt`;
 * ties keep `local` (local-first).
 */
export function mergeUserPreferences(
  local: UserPreferences,
  remote: UserPreferences,
): UserPreferences {
  const localMs = parseTimestampMs(local.updatedAt);
  const remoteMs = parseTimestampMs(remote.updatedAt);
  const winner = localMs >= remoteMs ? local : remote;
  return UserPreferencesSchema.parse({
    ...winner,
    updatedAt: normalizeIsoTimestamp(winner.updatedAt) ?? EPOCH_ISO,
  });
}

/**
 * Pure dataset merge across preferences, progress (universal lessons +
 * fundamentals modules), and drafts (lesson + sandbox). Computes the exact
 * diff sets required to update local and remote stores.
 */
export function mergeLearningDataset(
  local: SyncDatasetSnapshot,
  remote: SyncDatasetSnapshot,
  options: MergeOptions = {},
): MergedSyncPlan {
  const mergedPreferences = mergeUserPreferences(
    local.preferences,
    remote.preferences,
  );
  const writeLocalPreferences = !arePreferencesEqual(
    local.preferences,
    mergedPreferences,
  )
    ? mergedPreferences
    : null;
  const writeRemotePreferences = !arePreferencesEqual(
    remote.preferences,
    mergedPreferences,
  )
    ? mergedPreferences
    : null;

  // Progress
  const localProgressMap = new Map(
    local.progress.map((item) => [item.lessonId, item]),
  );
  const remoteProgressMap = new Map(
    remote.progress.map((item) => [item.lessonId, item]),
  );
  const allProgressIds = new Set<string>([
    ...localProgressMap.keys(),
    ...remoteProgressMap.keys(),
  ]);

  const mergedProgress: LessonProgress[] = [];
  const localProgressWrites: LessonProgress[] = [];
  const remoteProgressWrites: LessonProgress[] = [];

  for (const lessonId of allProgressIds) {
    const localItem = localProgressMap.get(lessonId);
    const remoteItem = remoteProgressMap.get(lessonId);

    if (localItem && remoteItem) {
      const merged = mergeLessonProgress(localItem, remoteItem, options);
      mergedProgress.push(merged);
      if (!areProgressEqual(localItem, merged)) {
        localProgressWrites.push(merged);
      }
      if (!areProgressEqual(remoteItem, merged)) {
        remoteProgressWrites.push(merged);
      }
    } else if (localItem) {
      const normalized = LessonProgressSchema.parse({
        ...localItem,
        completedAt: normalizeIsoTimestamp(localItem.completedAt),
        updatedAt: normalizeIsoTimestamp(localItem.updatedAt) ?? EPOCH_ISO,
      });
      mergedProgress.push(normalized);
      remoteProgressWrites.push(normalized);
    } else if (remoteItem) {
      const normalized = LessonProgressSchema.parse({
        ...remoteItem,
        completedAt: normalizeIsoTimestamp(remoteItem.completedAt),
        updatedAt: normalizeIsoTimestamp(remoteItem.updatedAt) ?? EPOCH_ISO,
      });
      mergedProgress.push(normalized);
      localProgressWrites.push(normalized);
    }
  }

  // Drafts
  const localDraftMap = new Map(
    local.drafts.map((item) => [item.lessonId, item]),
  );
  const remoteDraftMap = new Map(
    remote.drafts.map((item) => [item.lessonId, item]),
  );
  const allDraftIds = new Set<string>([
    ...localDraftMap.keys(),
    ...remoteDraftMap.keys(),
  ]);

  const mergedDrafts: LessonDraft[] = [];
  const localDraftWrites: LessonDraft[] = [];
  const remoteDraftWrites: LessonDraft[] = [];

  for (const lessonId of allDraftIds) {
    const localItem = localDraftMap.get(lessonId);
    const remoteItem = remoteDraftMap.get(lessonId);

    if (localItem && remoteItem) {
      const merged = mergeLessonDraft(localItem, remoteItem);
      mergedDrafts.push(merged);
      if (!areDraftsEqual(localItem, merged)) {
        localDraftWrites.push(merged);
      }
      if (!areDraftsEqual(remoteItem, merged)) {
        remoteDraftWrites.push(merged);
      }
    } else if (localItem) {
      const normalized = LessonDraftSchema.parse({
        ...localItem,
        updatedAt: normalizeIsoTimestamp(localItem.updatedAt) ?? EPOCH_ISO,
      });
      mergedDrafts.push(normalized);
      remoteDraftWrites.push(normalized);
    } else if (remoteItem) {
      const normalized = LessonDraftSchema.parse({
        ...remoteItem,
        updatedAt: normalizeIsoTimestamp(remoteItem.updatedAt) ?? EPOCH_ISO,
      });
      mergedDrafts.push(normalized);
      localDraftWrites.push(normalized);
    }
  }

  return {
    merged: {
      preferences: mergedPreferences,
      progress: mergedProgress,
      drafts: mergedDrafts,
    },
    localWrites: {
      preferences: writeLocalPreferences,
      progress: localProgressWrites,
      drafts: localDraftWrites,
    },
    remoteWrites: {
      preferences: writeRemotePreferences,
      progress: remoteProgressWrites,
      drafts: remoteDraftWrites,
    },
  };
}

// ---------------------------------------------------------------------------
// Network error detection & guest migration markers
// ---------------------------------------------------------------------------

export function isLikelyNetworkError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return true;
  }
  const message =
    error instanceof Error
      ? error.message.toLowerCase()
      : typeof error === "string"
        ? error.toLowerCase()
        : "";
  return (
    message.includes("failed to fetch") ||
    message.includes("networkerror") ||
    message.includes("network request failed") ||
    message.includes("offline") ||
    message.includes("load failed") ||
    message.includes("timeout")
  );
}

export function hasCompletedGuestMigration(userId: string): boolean {
  if (typeof window === "undefined" || !userId) return false;
  try {
    return (
      window.localStorage.getItem(
        `${GUEST_MIGRATION_STORAGE_PREFIX}${userId}`,
      ) === "1"
    );
  } catch {
    return false;
  }
}

export function markGuestMigrationCompleted(userId: string): void {
  if (typeof window === "undefined" || !userId) return;
  try {
    window.localStorage.setItem(
      `${GUEST_MIGRATION_STORAGE_PREFIX}${userId}`,
      "1",
    );
  } catch {
    // Non-blocking in private browsing / restricted storage environments
  }
}

// ---------------------------------------------------------------------------
// Supabase Remote Adapter
// ---------------------------------------------------------------------------

interface ProfileRow {
  locale: string | null;
  theme: string | null;
  font_size: string | null;
  preferences_updated_at: string | null;
}

interface ProgressRow {
  lesson_id: string;
  pack_id: string;
  status: string;
  attempts: number;
  passed_tests: number;
  total_tests: number;
  completed_at: string | null;
  updated_at: string;
}

interface DraftRow {
  lesson_id: string;
  pack_id: string;
  code: string;
  cursor_offset: number | null;
  updated_at: string;
}

export function createSupabaseCloudSyncAdapter(
  client: SupabaseClient,
): CloudSyncRemoteAdapter {
  return {
    async fetchSnapshot(userId: string): Promise<SyncDatasetSnapshot> {
      const [profileRes, progressRes, draftsRes] = await Promise.all([
        client
          .from("profiles")
          .select("locale, theme, font_size, preferences_updated_at")
          .eq("user_id", userId)
          .maybeSingle(),
        client
          .from("learning_progress")
          .select(
            "lesson_id, pack_id, status, attempts, passed_tests, total_tests, completed_at, updated_at",
          )
          .eq("user_id", userId),
        client
          .from("code_drafts")
          .select("lesson_id, pack_id, code, cursor_offset, updated_at")
          .eq("user_id", userId),
      ]);

      if (profileRes.error) {
        throw new Error(profileRes.error.message);
      }
      if (progressRes.error) {
        throw new Error(progressRes.error.message);
      }
      if (draftsRes.error) {
        throw new Error(draftsRes.error.message);
      }

      const profileRow = profileRes.data as ProfileRow | null;
      const parsedPrefs = UserPreferencesSchema.safeParse({
        locale: profileRow?.locale ?? "es",
        theme: profileRow?.theme ?? "system",
        fontSize: profileRow?.font_size ?? "md",
        updatedAt:
          normalizeIsoTimestamp(profileRow?.preferences_updated_at) ??
          EPOCH_ISO,
      });

      const preferences: UserPreferences = parsedPrefs.success
        ? parsedPrefs.data
        : {
            locale: "es",
            theme: "system",
            fontSize: "md",
            updatedAt: EPOCH_ISO,
          };

      const progressRows = (progressRes.data ?? []) as ProgressRow[];
      const progress: LessonProgress[] = [];
      for (const row of progressRows) {
        const parsed = LessonProgressSchema.safeParse({
          lessonId: row.lesson_id,
          packId: row.pack_id,
          status: row.status,
          attempts: row.attempts,
          passedTests: row.passed_tests,
          totalTests: row.total_tests,
          completedAt: normalizeIsoTimestamp(row.completed_at),
          updatedAt: normalizeIsoTimestamp(row.updated_at) ?? EPOCH_ISO,
        });
        if (parsed.success) {
          progress.push(parsed.data);
        }
      }

      const draftRows = (draftsRes.data ?? []) as DraftRow[];
      const drafts: LessonDraft[] = [];
      for (const row of draftRows) {
        const parsed = LessonDraftSchema.safeParse({
          lessonId: row.lesson_id,
          packId: row.pack_id,
          code: row.code,
          cursorOffset:
            typeof row.cursor_offset === "number"
              ? row.cursor_offset
              : undefined,
          updatedAt: normalizeIsoTimestamp(row.updated_at) ?? EPOCH_ISO,
        });
        if (parsed.success) {
          drafts.push(parsed.data);
        }
      }

      return { preferences, progress, drafts };
    },

    async upsertProfilePreferences(
      userId: string,
      preferences: UserPreferences,
      userMeta?: SyncUserMeta,
    ): Promise<void> {
      const payload: Record<string, unknown> = {
        user_id: userId,
        locale: preferences.locale,
        theme: preferences.theme,
        font_size: preferences.fontSize,
        preferences_updated_at:
          normalizeIsoTimestamp(preferences.updatedAt) ?? EPOCH_ISO,
      };
      if (userMeta?.email !== undefined) {
        payload.email = userMeta.email;
      }
      if (userMeta?.displayName !== undefined) {
        payload.display_name = userMeta.displayName;
      }

      const { error } = await client
        .from("profiles")
        .upsert(payload, { onConflict: "user_id" });
      if (error) {
        throw new Error(error.message);
      }
    },

    async upsertProgress(
      userId: string,
      items: LessonProgress[],
    ): Promise<void> {
      if (items.length === 0) return;

      const rows = items.map((item) => ({
        user_id: userId,
        lesson_id: item.lessonId,
        pack_id: item.packId,
        item_kind: isFundamentalsProgressKey(item.lessonId)
          ? "fundamentals_module"
          : "lesson",
        status: item.status,
        attempts: item.attempts,
        passed_tests: item.passedTests,
        total_tests: item.totalTests,
        completed_at: normalizeIsoTimestamp(item.completedAt),
        updated_at: normalizeIsoTimestamp(item.updatedAt) ?? EPOCH_ISO,
      }));

      const { error } = await client
        .from("learning_progress")
        .upsert(rows, { onConflict: "user_id,lesson_id" });
      if (error) {
        throw new Error(error.message);
      }
    },

    async upsertDrafts(userId: string, items: LessonDraft[]): Promise<void> {
      if (items.length === 0) return;

      const rows = items.map((item) => ({
        user_id: userId,
        lesson_id: item.lessonId,
        pack_id: item.packId,
        code: item.code,
        cursor_offset:
          typeof item.cursorOffset === "number" ? item.cursorOffset : null,
        updated_at: normalizeIsoTimestamp(item.updatedAt) ?? EPOCH_ISO,
      }));

      const { error } = await client
        .from("code_drafts")
        .upsert(rows, { onConflict: "user_id,lesson_id" });
      if (error) {
        throw new Error(error.message);
      }
    },

    async deleteDrafts(userId: string, lessonIds: string[]): Promise<void> {
      if (lessonIds.length === 0) return;

      const { error } = await client
        .from("code_drafts")
        .delete()
        .eq("user_id", userId)
        .in("lesson_id", lessonIds);
      if (error) {
        throw new Error(error.message);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Orchestrated Local-First Sync & Guest Migration
// ---------------------------------------------------------------------------

export interface SyncWithCloudOptions {
  repo: ProgressRepository;
  remote: CloudSyncRemoteAdapter;
  userId: string;
  isOnline: boolean;
  userMeta?: SyncUserMeta;
  additiveAttempts?: boolean;
  now?: () => string;
}

/**
 * Synchronizes a local `ProgressRepository` with a remote adapter using
 * deterministic local-first merge rules.
 *
 * - When offline (`isOnline === false`), makes zero network calls and preserves
 *   pending mutations in `syncQueue`.
 * - Removes only the `syncQueue` IDs captured before the sync started so
 *   concurrent local edits made during the network round-trip are never lost.
 */
export async function syncRepositoryWithCloud(
  options: SyncWithCloudOptions,
): Promise<SyncOperationResult> {
  const {
    repo,
    remote,
    userId,
    isOnline,
    userMeta,
    additiveAttempts = false,
    now = () => new Date().toISOString(),
  } = options;

  const initialQueue = await repo.listSyncQueue();

  if (!isOnline) {
    return {
      status: "pending_connection",
      syncedAt: null,
      pendingCount: initialQueue.length,
      appliedLocalCount: 0,
      pushedRemoteCount: 0,
      preferencesChanged: false,
      errorMessage: null,
    };
  }

  try {
    const [localPreferences, localProgress, localDrafts] = await Promise.all([
      repo.getPreferences(),
      repo.listProgress(),
      repo.listDrafts(),
    ]);

    const localDraftIdSet = new Set(localDrafts.map((d) => d.lessonId));
    const draftDeleteIds = Array.from(
      new Set(
        initialQueue
          .filter(
            (item) =>
              item.entityType === "draft" &&
              item.operation === "delete" &&
              !localDraftIdSet.has(item.entityId),
          )
          .map((item) => item.entityId),
      ),
    );

    if (draftDeleteIds.length > 0 && remote.deleteDrafts) {
      await remote.deleteDrafts(userId, draftDeleteIds);
    }

    const remoteSnapshot = await remote.fetchSnapshot(userId);
    const deleteSet = new Set(draftDeleteIds);
    const filteredRemoteSnapshot: SyncDatasetSnapshot =
      deleteSet.size > 0
        ? {
            ...remoteSnapshot,
            drafts: remoteSnapshot.drafts.filter(
              (draft) => !deleteSet.has(draft.lessonId),
            ),
          }
        : remoteSnapshot;

    const plan = mergeLearningDataset(
      {
        preferences: localPreferences,
        progress: localProgress,
        drafts: localDrafts,
      },
      filteredRemoteSnapshot,
      { additiveAttempts },
    );

    // Apply merged changes locally without re-enqueueing sync mutations
    let preferencesChanged = false;
    if (plan.localWrites.preferences) {
      await repo.savePreferences(
        {
          locale: plan.localWrites.preferences.locale,
          theme: plan.localWrites.preferences.theme,
          fontSize: plan.localWrites.preferences.fontSize,
          updatedAt: plan.localWrites.preferences.updatedAt,
        },
        { enqueueSync: false },
      );
      preferencesChanged = true;
    }

    for (const item of plan.localWrites.progress) {
      await repo.saveProgress(item, { enqueueSync: false });
    }

    for (const draft of plan.localWrites.drafts) {
      await repo.saveDraft(draft, { enqueueSync: false });
    }

    // Push merged differences to remote
    if (plan.remoteWrites.preferences) {
      await remote.upsertProfilePreferences(
        userId,
        plan.remoteWrites.preferences,
        userMeta,
      );
    }

    if (plan.remoteWrites.progress.length > 0) {
      await remote.upsertProgress(userId, plan.remoteWrites.progress);
    }

    if (plan.remoteWrites.drafts.length > 0) {
      await remote.upsertDrafts(userId, plan.remoteWrites.drafts);
    }

    // Remove only the queue items that were captured prior to this sync run
    for (const item of initialQueue) {
      await repo.removeSyncItem(item.id);
    }

    const remainingQueue = await repo.listSyncQueue();
    const appliedLocalCount =
      (plan.localWrites.preferences ? 1 : 0) +
      plan.localWrites.progress.length +
      plan.localWrites.drafts.length;
    const pushedRemoteCount =
      (plan.remoteWrites.preferences ? 1 : 0) +
      plan.remoteWrites.progress.length +
      plan.remoteWrites.drafts.length;

    return {
      status: "synced",
      syncedAt: now(),
      pendingCount: remainingQueue.length,
      appliedLocalCount,
      pushedRemoteCount,
      preferencesChanged,
      errorMessage: null,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Cloud synchronization failed.";
    for (const item of initialQueue) {
      await repo.markSyncAttempt(item.id, message);
    }

    return {
      status: isLikelyNetworkError(error) ? "pending_connection" : "error",
      syncedAt: null,
      pendingCount: initialQueue.length,
      appliedLocalCount: 0,
      pushedRemoteCount: 0,
      preferencesChanged: false,
      errorMessage: message,
    };
  }
}

/**
 * First sign-in migration helper: merges guest IndexedDB records into the
 * authenticated user's cloud account with additive attempt combination.
 */
export async function migrateGuestDataToAccount(
  options: Omit<SyncWithCloudOptions, "additiveAttempts">,
): Promise<GuestMigrationResult> {
  const [localPrefs, localProgress, localDrafts] = await Promise.all([
    options.repo.getPreferences(),
    options.repo.listProgress(),
    options.repo.listDrafts(),
  ]);

  const result = await syncRepositoryWithCloud({
    ...options,
    additiveAttempts: true,
  });

  const hasLocalPrefs = parseTimestampMs(localPrefs.updatedAt) > 0;

  return {
    ...result,
    migratedProgress: localProgress.length,
    migratedDrafts: localDrafts.length,
    migratedPreferences: hasLocalPrefs,
  };
}
