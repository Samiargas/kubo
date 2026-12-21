import type { IDBPDatabase } from "idb";
import {
  type LessonDraft,
  LessonDraftSchema,
  type LessonProgress,
  LessonProgressSchema,
  type SyncQueueItem,
  SyncQueueItemSchema,
  type UserPreferences,
  UserPreferencesSchema,
} from "@/lib/contracts";
import {
  CODELEARN_DB_NAME,
  type CodeLearnDBSchema,
  openCodeLearnDB,
  PREFERENCES_RECORD_KEY,
} from "./db";
import { notifyLocalStorageMutation } from "./events";
import {
  createDefaultUserPreferences,
  type ProgressRepository,
  type SaveOptions,
  type UserPreferencesPatch,
} from "./repository";

function generateSyncId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `sync_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function buildSyncItem(
  entityType: SyncQueueItem["entityType"],
  entityId: string,
  operation: SyncQueueItem["operation"],
  payload: Record<string, unknown>,
  overrides?: { id?: string; createdAt?: string },
): SyncQueueItem {
  return SyncQueueItemSchema.parse({
    id: overrides?.id ?? generateSyncId(),
    entityType,
    entityId,
    operation,
    payload,
    attempts: 0,
    lastError: null,
    createdAt: overrides?.createdAt ?? new Date().toISOString(),
  });
}

export class IndexedDBProgressRepository implements ProgressRepository {
  private dbPromise: Promise<IDBPDatabase<CodeLearnDBSchema>> | null = null;
  private readonly dbName: string;

  constructor(dbName = CODELEARN_DB_NAME) {
    this.dbName = dbName;
  }

  private getDB(): Promise<IDBPDatabase<CodeLearnDBSchema>> {
    if (!this.dbPromise) {
      this.dbPromise = openCodeLearnDB(this.dbName);
    }
    return this.dbPromise;
  }

  // -------------------------------------------------------------------------
  // Drafts
  // -------------------------------------------------------------------------

  async getDraft(lessonId: string): Promise<LessonDraft | null> {
    const db = await this.getDB();
    const record = await db.get("drafts", lessonId);
    return record ? LessonDraftSchema.parse(record) : null;
  }

  async listDrafts(packId?: string): Promise<LessonDraft[]> {
    const db = await this.getDB();
    const records = packId
      ? await db.getAllFromIndex("drafts", "by-pack", packId)
      : await db.getAll("drafts");
    return records.map((item) => LessonDraftSchema.parse(item));
  }

  async saveDraft(
    draft: LessonDraft,
    options: SaveOptions = {},
  ): Promise<LessonDraft> {
    const validated = LessonDraftSchema.parse(draft);
    const shouldQueue = options.enqueueSync ?? true;
    const db = await this.getDB();

    if (shouldQueue) {
      const tx = db.transaction(["drafts", "syncQueue"], "readwrite");
      const syncItem = buildSyncItem(
        "draft",
        validated.lessonId,
        "upsert",
        validated,
      );
      await Promise.all([
        tx.objectStore("drafts").put(validated),
        tx.objectStore("syncQueue").put(syncItem),
        tx.done,
      ]);
      notifyLocalStorageMutation({
        entityType: "draft",
        entityId: validated.lessonId,
        operation: "upsert",
      });
    } else {
      await db.put("drafts", validated);
    }

    return validated;
  }

  async deleteDraft(lessonId: string, options: SaveOptions = {}): Promise<void> {
    const shouldQueue = options.enqueueSync ?? true;
    const db = await this.getDB();

    if (shouldQueue) {
      const tx = db.transaction(["drafts", "syncQueue"], "readwrite");
      const syncItem = buildSyncItem("draft", lessonId, "delete", { lessonId });
      await Promise.all([
        tx.objectStore("drafts").delete(lessonId),
        tx.objectStore("syncQueue").put(syncItem),
        tx.done,
      ]);
      notifyLocalStorageMutation({
        entityType: "draft",
        entityId: lessonId,
        operation: "delete",
      });
    } else {
      await db.delete("drafts", lessonId);
    }
  }

  // -------------------------------------------------------------------------
  // Progress
  // -------------------------------------------------------------------------

  async getProgress(lessonId: string): Promise<LessonProgress | null> {
    const db = await this.getDB();
    const record = await db.get("progress", lessonId);
    return record ? LessonProgressSchema.parse(record) : null;
  }

  async listProgress(packId?: string): Promise<LessonProgress[]> {
    const db = await this.getDB();
    const records = packId
      ? await db.getAllFromIndex("progress", "by-pack", packId)
      : await db.getAll("progress");
    return records.map((item) => LessonProgressSchema.parse(item));
  }

  async saveProgress(
    progress: LessonProgress,
    options: SaveOptions = {},
  ): Promise<LessonProgress> {
    const validated = LessonProgressSchema.parse(progress);
    const shouldQueue = options.enqueueSync ?? true;
    const db = await this.getDB();

    if (shouldQueue) {
      const tx = db.transaction(["progress", "syncQueue"], "readwrite");
      const syncItem = buildSyncItem(
        "progress",
        validated.lessonId,
        "upsert",
        validated,
      );
      await Promise.all([
        tx.objectStore("progress").put(validated),
        tx.objectStore("syncQueue").put(syncItem),
        tx.done,
      ]);
      notifyLocalStorageMutation({
        entityType: "progress",
        entityId: validated.lessonId,
        operation: "upsert",
      });
    } else {
      await db.put("progress", validated);
    }

    return validated;
  }

  async deleteProgress(
    lessonId: string,
    options: SaveOptions = {},
  ): Promise<void> {
    const shouldQueue = options.enqueueSync ?? true;
    const db = await this.getDB();

    if (shouldQueue) {
      const tx = db.transaction(["progress", "syncQueue"], "readwrite");
      const syncItem = buildSyncItem("progress", lessonId, "delete", {
        lessonId,
      });
      await Promise.all([
        tx.objectStore("progress").delete(lessonId),
        tx.objectStore("syncQueue").put(syncItem),
        tx.done,
      ]);
      notifyLocalStorageMutation({
        entityType: "progress",
        entityId: lessonId,
        operation: "delete",
      });
    } else {
      await db.delete("progress", lessonId);
    }
  }

  // -------------------------------------------------------------------------
  // Sync Queue
  // -------------------------------------------------------------------------

  async enqueueSync(
    item: Omit<SyncQueueItem, "id" | "attempts" | "lastError" | "createdAt"> & {
      id?: string;
      createdAt?: string;
    },
  ): Promise<SyncQueueItem> {
    const validated = buildSyncItem(
      item.entityType,
      item.entityId,
      item.operation,
      item.payload,
      { id: item.id, createdAt: item.createdAt },
    );
    const db = await this.getDB();
    await db.put("syncQueue", validated);
    return validated;
  }

  async listSyncQueue(limit?: number): Promise<SyncQueueItem[]> {
    const db = await this.getDB();
    const records = await db.getAllFromIndex(
      "syncQueue",
      "by-created",
      undefined,
      limit,
    );
    return records.map((item) => SyncQueueItemSchema.parse(item));
  }

  async markSyncAttempt(
    id: string,
    error: string | null,
  ): Promise<SyncQueueItem | null> {
    const db = await this.getDB();
    const existing = await db.get("syncQueue", id);
    if (!existing) {
      return null;
    }

    const updated = SyncQueueItemSchema.parse({
      ...existing,
      attempts: existing.attempts + 1,
      lastError: error,
    });
    await db.put("syncQueue", updated);
    return updated;
  }

  async removeSyncItem(id: string): Promise<void> {
    const db = await this.getDB();
    await db.delete("syncQueue", id);
  }

  async clearSyncQueue(): Promise<void> {
    const db = await this.getDB();
    await db.clear("syncQueue");
  }

  // -------------------------------------------------------------------------
  // Preferences
  // -------------------------------------------------------------------------

  async getPreferences(): Promise<UserPreferences> {
    const db = await this.getDB();
    const record = await db.get("preferences", PREFERENCES_RECORD_KEY);
    if (!record) {
      return createDefaultUserPreferences();
    }
    return UserPreferencesSchema.parse({
      locale: record.locale,
      theme: record.theme,
      fontSize: record.fontSize,
      updatedAt: record.updatedAt,
    });
  }

  async savePreferences(
    patch: UserPreferencesPatch,
    options: SaveOptions = {},
  ): Promise<UserPreferences> {
    const current = await this.getPreferences();
    const next = UserPreferencesSchema.parse({
      ...current,
      ...patch,
      updatedAt: patch.updatedAt ?? new Date().toISOString(),
    });

    const shouldQueue = options.enqueueSync ?? true;
    const db = await this.getDB();

    if (shouldQueue) {
      const tx = db.transaction(["preferences", "syncQueue"], "readwrite");
      const syncItem = buildSyncItem(
        "preferences",
        PREFERENCES_RECORD_KEY,
        "upsert",
        next,
      );
      await Promise.all([
        tx
          .objectStore("preferences")
          .put({ ...next, key: PREFERENCES_RECORD_KEY }),
        tx.objectStore("syncQueue").put(syncItem),
        tx.done,
      ]);
      notifyLocalStorageMutation({
        entityType: "preferences",
        entityId: PREFERENCES_RECORD_KEY,
        operation: "upsert",
      });
    } else {
      await db.put("preferences", { ...next, key: PREFERENCES_RECORD_KEY });
    }

    return next;
  }

  // -------------------------------------------------------------------------
  // Maintenance
  // -------------------------------------------------------------------------

  async clearAll(): Promise<void> {
    const db = await this.getDB();
    const tx = db.transaction(
      ["drafts", "progress", "syncQueue", "preferences"],
      "readwrite",
    );
    await Promise.all([
      tx.objectStore("drafts").clear(),
      tx.objectStore("progress").clear(),
      tx.objectStore("syncQueue").clear(),
      tx.objectStore("preferences").clear(),
      tx.done,
    ]);
  }
}
