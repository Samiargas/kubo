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
import { PREFERENCES_RECORD_KEY } from "./db";
import { notifyLocalStorageMutation } from "./events";
import {
  createDefaultUserPreferences,
  type ProgressRepository,
  type SaveOptions,
  type UserPreferencesPatch,
} from "./repository";

/**
 * In-memory implementation of ProgressRepository for tests, SSR fallbacks,
 * or environments where IndexedDB is unavailable.
 */
export class InMemoryProgressRepository implements ProgressRepository {
  private readonly drafts = new Map<string, LessonDraft>();
  private readonly progress = new Map<string, LessonProgress>();
  private readonly syncQueue = new Map<string, SyncQueueItem>();
  private preferences: UserPreferences = createDefaultUserPreferences();

  async getDraft(lessonId: string): Promise<LessonDraft | null> {
    return this.drafts.get(lessonId) ?? null;
  }

  async listDrafts(packId?: string): Promise<LessonDraft[]> {
    const items = Array.from(this.drafts.values());
    return packId ? items.filter((d) => d.packId === packId) : items;
  }

  async saveDraft(
    draft: LessonDraft,
    options: SaveOptions = {},
  ): Promise<LessonDraft> {
    const validated = LessonDraftSchema.parse(draft);
    this.drafts.set(validated.lessonId, validated);
    if (options.enqueueSync ?? true) {
      await this.enqueueSync({
        entityType: "draft",
        entityId: validated.lessonId,
        operation: "upsert",
        payload: validated,
      });
      notifyLocalStorageMutation({
        entityType: "draft",
        entityId: validated.lessonId,
        operation: "upsert",
      });
    }
    return validated;
  }

  async deleteDraft(lessonId: string, options: SaveOptions = {}): Promise<void> {
    this.drafts.delete(lessonId);
    if (options.enqueueSync ?? true) {
      await this.enqueueSync({
        entityType: "draft",
        entityId: lessonId,
        operation: "delete",
        payload: { lessonId },
      });
      notifyLocalStorageMutation({
        entityType: "draft",
        entityId: lessonId,
        operation: "delete",
      });
    }
  }

  async getProgress(lessonId: string): Promise<LessonProgress | null> {
    return this.progress.get(lessonId) ?? null;
  }

  async listProgress(packId?: string): Promise<LessonProgress[]> {
    const items = Array.from(this.progress.values());
    return packId ? items.filter((p) => p.packId === packId) : items;
  }

  async saveProgress(
    progress: LessonProgress,
    options: SaveOptions = {},
  ): Promise<LessonProgress> {
    const validated = LessonProgressSchema.parse(progress);
    this.progress.set(validated.lessonId, validated);
    if (options.enqueueSync ?? true) {
      await this.enqueueSync({
        entityType: "progress",
        entityId: validated.lessonId,
        operation: "upsert",
        payload: validated,
      });
      notifyLocalStorageMutation({
        entityType: "progress",
        entityId: validated.lessonId,
        operation: "upsert",
      });
    }
    return validated;
  }

  async deleteProgress(
    lessonId: string,
    options: SaveOptions = {},
  ): Promise<void> {
    this.progress.delete(lessonId);
    if (options.enqueueSync ?? true) {
      await this.enqueueSync({
        entityType: "progress",
        entityId: lessonId,
        operation: "delete",
        payload: { lessonId },
      });
      notifyLocalStorageMutation({
        entityType: "progress",
        entityId: lessonId,
        operation: "delete",
      });
    }
  }

  async enqueueSync(
    item: Omit<SyncQueueItem, "id" | "attempts" | "lastError" | "createdAt"> & {
      id?: string;
      createdAt?: string;
    },
  ): Promise<SyncQueueItem> {
    const validated = SyncQueueItemSchema.parse({
      ...item,
      id:
        item.id ??
        `sync_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
      attempts: 0,
      lastError: null,
      createdAt: item.createdAt ?? new Date().toISOString(),
    });
    this.syncQueue.set(validated.id, validated);
    return validated;
  }

  async listSyncQueue(limit?: number): Promise<SyncQueueItem[]> {
    const sorted = Array.from(this.syncQueue.values()).sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt),
    );
    return typeof limit === "number" ? sorted.slice(0, limit) : sorted;
  }

  async markSyncAttempt(
    id: string,
    error: string | null,
  ): Promise<SyncQueueItem | null> {
    const existing = this.syncQueue.get(id);
    if (!existing) {
      return null;
    }
    const updated = SyncQueueItemSchema.parse({
      ...existing,
      attempts: existing.attempts + 1,
      lastError: error,
    });
    this.syncQueue.set(id, updated);
    return updated;
  }

  async removeSyncItem(id: string): Promise<void> {
    this.syncQueue.delete(id);
  }

  async clearSyncQueue(): Promise<void> {
    this.syncQueue.clear();
  }

  async getPreferences(): Promise<UserPreferences> {
    return this.preferences;
  }

  async savePreferences(
    patch: UserPreferencesPatch,
    options: SaveOptions = {},
  ): Promise<UserPreferences> {
    const next = UserPreferencesSchema.parse({
      ...this.preferences,
      ...patch,
      updatedAt: patch.updatedAt ?? new Date().toISOString(),
    });
    this.preferences = next;
    if (options.enqueueSync ?? true) {
      await this.enqueueSync({
        entityType: "preferences",
        entityId: PREFERENCES_RECORD_KEY,
        operation: "upsert",
        payload: next,
      });
      notifyLocalStorageMutation({
        entityType: "preferences",
        entityId: PREFERENCES_RECORD_KEY,
        operation: "upsert",
      });
    }
    return next;
  }

  async clearAll(): Promise<void> {
    this.drafts.clear();
    this.progress.clear();
    this.syncQueue.clear();
    this.preferences = createDefaultUserPreferences();
  }
}
