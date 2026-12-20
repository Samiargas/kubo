import { isIndexedDBSupported } from "./db";
import { IndexedDBProgressRepository } from "./indexeddb-progress-repository";
import { InMemoryProgressRepository } from "./memory-progress-repository";
import type { ProgressRepository } from "./repository";

export {
  CODELEARN_DB_NAME,
  CODELEARN_DB_VERSION,
  isIndexedDBSupported,
  openCodeLearnDB,
  StorageUnavailableError,
} from "./db";
export { IndexedDBProgressRepository } from "./indexeddb-progress-repository";
export { InMemoryProgressRepository } from "./memory-progress-repository";
export {
  createDefaultUserPreferences,
  type ProgressRepository,
  type SaveOptions,
  type UserPreferencesPatch,
} from "./repository";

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
