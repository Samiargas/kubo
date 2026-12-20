import { type DBSchema, type IDBPDatabase, openDB } from "idb";
import type {
  LessonDraft,
  LessonProgress,
  SyncQueueItem,
  UserPreferences,
} from "@/lib/contracts";

export const CODELEARN_DB_NAME = "codelearn-pwa";
export const CODELEARN_DB_VERSION = 1;
export const PREFERENCES_RECORD_KEY = "user";

export interface StoredPreferencesRecord extends UserPreferences {
  key: typeof PREFERENCES_RECORD_KEY;
}

export interface CodeLearnDBSchema extends DBSchema {
  drafts: {
    key: string;
    value: LessonDraft;
    indexes: {
      "by-pack": string;
      "by-updated": string;
    };
  };
  progress: {
    key: string;
    value: LessonProgress;
    indexes: {
      "by-pack": string;
      "by-status": LessonProgress["status"];
    };
  };
  syncQueue: {
    key: string;
    value: SyncQueueItem;
    indexes: {
      "by-created": string;
    };
  };
  preferences: {
    key: typeof PREFERENCES_RECORD_KEY;
    value: StoredPreferencesRecord;
  };
}

export class StorageUnavailableError extends Error {
  constructor(message = "IndexedDB is not available in this environment.") {
    super(message);
    this.name = "StorageUnavailableError";
  }
}

export function isIndexedDBSupported(): boolean {
  return typeof globalThis !== "undefined" && "indexedDB" in globalThis && globalThis.indexedDB !== undefined;
}

export function openCodeLearnDB(
  dbName = CODELEARN_DB_NAME,
): Promise<IDBPDatabase<CodeLearnDBSchema>> {
  if (!isIndexedDBSupported()) {
    return Promise.reject(new StorageUnavailableError());
  }

  return openDB<CodeLearnDBSchema>(dbName, CODELEARN_DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains("drafts")) {
        const draftsStore = db.createObjectStore("drafts", {
          keyPath: "lessonId",
        });
        draftsStore.createIndex("by-pack", "packId");
        draftsStore.createIndex("by-updated", "updatedAt");
      }

      if (!db.objectStoreNames.contains("progress")) {
        const progressStore = db.createObjectStore("progress", {
          keyPath: "lessonId",
        });
        progressStore.createIndex("by-pack", "packId");
        progressStore.createIndex("by-status", "status");
      }

      if (!db.objectStoreNames.contains("syncQueue")) {
        const syncStore = db.createObjectStore("syncQueue", {
          keyPath: "id",
        });
        syncStore.createIndex("by-created", "createdAt");
      }

      if (!db.objectStoreNames.contains("preferences")) {
        db.createObjectStore("preferences", {
          keyPath: "key",
        });
      }
    },
  });
}
