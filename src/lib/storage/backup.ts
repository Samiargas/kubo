import { z } from "zod";
import {
  LessonDraftSchema,
  LessonProgressSchema,
  type UserPreferences,
  UserPreferencesSchema,
} from "@/lib/contracts";
import type { ProgressRepository } from "./repository";

export const LOCAL_BACKUP_SCHEMA_VERSION = 1 as const;
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024; // 5 MB

export const LocalBackupPayloadSchema = z.object({
  schemaVersion: z.literal(LOCAL_BACKUP_SCHEMA_VERSION),
  app: z.literal("codelearn-pwa"),
  exportedAt: z.iso.datetime(),
  preferences: UserPreferencesSchema,
  progress: z.array(LessonProgressSchema).max(500),
  drafts: z.array(LessonDraftSchema).max(500),
});

export type LocalBackupPayload = z.infer<typeof LocalBackupPayloadSchema>;

/**
 * Exports all local preferences, lesson progress, and saved drafts (including
 * sandbox drafts) into a Zod-validated JSON-serializable backup payload.
 */
export async function exportRepositoryBackup(
  repo: ProgressRepository,
): Promise<LocalBackupPayload> {
  const [preferences, progress, drafts] = await Promise.all([
    repo.getPreferences(),
    repo.listProgress(),
    repo.listDrafts(),
  ]);

  return LocalBackupPayloadSchema.parse({
    schemaVersion: LOCAL_BACKUP_SCHEMA_VERSION,
    app: "codelearn-pwa",
    exportedAt: new Date().toISOString(),
    preferences,
    progress,
    drafts,
  });
}

/**
 * Validates an imported backup payload BEFORE mutating storage. If validation
 * fails, throws an Error and leaves existing IndexedDB records untouched.
 */
export async function importRepositoryBackup(
  repo: ProgressRepository,
  rawInput: unknown,
): Promise<{
  importedProgress: number;
  importedDrafts: number;
  preferences: UserPreferences;
}> {
  const parsed = LocalBackupPayloadSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const issueLocation = firstIssue?.path.length
      ? `${firstIssue.path.map(String).join(".")}: `
      : "";
    throw new Error(
      `Invalid backup format (${issueLocation}${firstIssue?.message ?? "schema mismatch"})`,
    );
  }

  const payload = parsed.data;
  await repo.clearAll();

  const savedPreferences = await repo.savePreferences(
    {
      locale: payload.preferences.locale,
      theme: payload.preferences.theme,
      fontSize: payload.preferences.fontSize,
    },
    { enqueueSync: false },
  );

  for (const item of payload.progress) {
    await repo.saveProgress(item, { enqueueSync: false });
  }

  for (const draft of payload.drafts) {
    await repo.saveDraft(draft, { enqueueSync: false });
  }

  return {
    importedProgress: payload.progress.length,
    importedDrafts: payload.drafts.length,
    preferences: savedPreferences,
  };
}

/**
 * Clears local learning progress, drafts, and sync queue. By default, user UI
 * preferences (locale, theme, fontSize) are preserved safely.
 */
export async function resetLearningProgress(
  repo: ProgressRepository,
  options: { keepPreferences?: boolean } = {},
): Promise<void> {
  const keepPreferences = options.keepPreferences ?? true;
  if (!keepPreferences) {
    await repo.clearAll();
    return;
  }

  const currentPreferences = await repo.getPreferences();
  await repo.clearAll();
  await repo.savePreferences(
    {
      locale: currentPreferences.locale,
      theme: currentPreferences.theme,
      fontSize: currentPreferences.fontSize,
    },
    { enqueueSync: false },
  );
}
