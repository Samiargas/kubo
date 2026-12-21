import type {
  FontSizePreference,
  LessonDraft,
  LessonProgress,
  Locale,
  SyncQueueItem,
  ThemePreference,
  UserPreferences,
} from "@/lib/contracts";

export interface SaveOptions {
  /**
   * When true (default), appends a corresponding mutation entry to the offline sync queue.
   */
  enqueueSync?: boolean;
}

export interface UserPreferencesPatch {
  locale?: Locale;
  theme?: ThemePreference;
  fontSize?: FontSizePreference;
  updatedAt?: string;
}

export function createDefaultUserPreferences(): UserPreferences {
  return {
    locale: "es",
    theme: "system",
    fontSize: "md",
    updatedAt: "1970-01-01T00:00:00.000Z",
  };
}

/**
 * Storage-agnostic contract for local persistence of drafts, learning progress,
 * offline sync queue entries, and UI/language preferences.
 */
export interface ProgressRepository {
  // Drafts per lesson
  getDraft(lessonId: string): Promise<LessonDraft | null>;
  listDrafts(packId?: string): Promise<LessonDraft[]>;
  saveDraft(draft: LessonDraft, options?: SaveOptions): Promise<LessonDraft>;
  deleteDraft(lessonId: string, options?: SaveOptions): Promise<void>;

  // Lesson progress
  getProgress(lessonId: string): Promise<LessonProgress | null>;
  listProgress(packId?: string): Promise<LessonProgress[]>;
  saveProgress(
    progress: LessonProgress,
    options?: SaveOptions,
  ): Promise<LessonProgress>;
  deleteProgress(lessonId: string, options?: SaveOptions): Promise<void>;

  // Offline sync queue
  enqueueSync(
    item: Omit<SyncQueueItem, "id" | "attempts" | "lastError" | "createdAt"> & {
      id?: string;
      createdAt?: string;
    },
  ): Promise<SyncQueueItem>;
  listSyncQueue(limit?: number): Promise<SyncQueueItem[]>;
  markSyncAttempt(id: string, error: string | null): Promise<SyncQueueItem | null>;
  removeSyncItem(id: string): Promise<void>;
  clearSyncQueue(): Promise<void>;

  // User preferences (ES/EN, theme, font size)
  getPreferences(): Promise<UserPreferences>;
  savePreferences(
    patch: UserPreferencesPatch,
    options?: SaveOptions,
  ): Promise<UserPreferences>;

  // Reset all stored data
  clearAll(): Promise<void>;
}
