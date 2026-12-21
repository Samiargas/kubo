import { isIndexedDBSupported } from "./db";
import { IndexedDBProgressRepository } from "./indexeddb-progress-repository";
import { InMemoryProgressRepository } from "./memory-progress-repository";
import type { ProgressRepository } from "./repository";

export {
  exportRepositoryBackup,
  importRepositoryBackup,
  LOCAL_BACKUP_SCHEMA_VERSION,
  LocalBackupPayloadSchema,
  MAX_BACKUP_BYTES,
  resetLearningProgress,
  type LocalBackupPayload,
} from "./backup";
export {
  createSupabaseCloudSyncAdapter,
  EPOCH_ISO,
  GUEST_MIGRATION_STORAGE_PREFIX,
  hasCompletedGuestMigration,
  isLikelyNetworkError,
  markGuestMigrationCompleted,
  mergeLearningDataset,
  mergeLessonDraft,
  mergeLessonProgress,
  mergeUserPreferences,
  migrateGuestDataToAccount,
  normalizeIsoTimestamp,
  syncRepositoryWithCloud,
  type CloudSyncRemoteAdapter,
  type CloudSyncStatus,
  type GuestMigrationResult,
  type MergedSyncPlan,
  type MergeOptions,
  type SyncDatasetSnapshot,
  type SyncOperationResult,
  type SyncUserMeta,
  type SyncWithCloudOptions,
} from "./cloud-sync";
export {
  CODELEARN_DB_NAME,
  CODELEARN_DB_VERSION,
  isIndexedDBSupported,
  openCodeLearnDB,
  StorageUnavailableError,
} from "./db";
export {
  notifyLocalStorageMutation,
  subscribeLocalStorageMutations,
  type LocalMutationEntityType,
  type LocalMutationOperation,
  type LocalStorageMutationEvent,
} from "./events";
export { IndexedDBProgressRepository } from "./indexeddb-progress-repository";
export { InMemoryProgressRepository } from "./memory-progress-repository";
export {
  createDefaultUserPreferences,
  type ProgressRepository,
  type SaveOptions,
  type UserPreferencesPatch,
} from "./repository";
export {
  calculateFundamentalsStats,
  extractFundamentalsModuleId,
  FUNDAMENTALS_PACK_ID,
  FUNDAMENTALS_PROGRESS_PREFIX,
  getCompletedFundamentalsIds,
  isFundamentalsProgressKey,
  listCompletedFundamentalsIds,
  makeFundamentalsProgressKey,
  setFundamentalsModuleCompleted,
  toggleFundamentalsModuleCompleted,
  type FundamentalsProgressStats,
} from "./fundamentals-progress";
export {
  calculateLocalActivityStats,
  extractBaseLessonIdFromDraft,
  getLessonDisplayStatus,
  isSandboxDraftKey,
  makeSandboxDraftKey,
  resolveContinueLesson,
  SANDBOX_DRAFT_PREFIX,
  toLocalDateKey,
  type ContinueLessonTarget,
  type LocalActivityDayBucket,
  type LocalActivityStats,
} from "./stats";

let defaultRepository: ProgressRepository | null = null;

export function createProgressRepository(): ProgressRepository {
  return isIndexedDBSupported()
    ? new IndexedDBProgressRepository()
    : new InMemoryProgressRepository();
}

export function getProgressRepository(): ProgressRepository {
  if (!defaultRepository) {
    defaultRepository = createProgressRepository();
  }
  return defaultRepository;
}
