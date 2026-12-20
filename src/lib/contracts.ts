import { z } from "zod";

// ---------------------------------------------------------------------------
// Shared Primitives & Localization
// ---------------------------------------------------------------------------

export const LocaleSchema = z.enum(["es", "en"]);
export type Locale = z.infer<typeof LocaleSchema>;

export const LocalizedTextSchema = z.object({
  es: z.string().min(1),
  en: z.string().min(1),
});
export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

const SlugSchema = z
  .string()
  .min(1)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Must be lowercase kebab-case (a-z, 0-9, hyphens)",
  );

const SemverSchema = z
  .string()
  .regex(
    /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/,
    "Must follow semantic versioning (e.g. 1.0.0)",
  );

// ---------------------------------------------------------------------------
// Core Domain Contracts
// ---------------------------------------------------------------------------

export const ExecutionLimitsSchema = z.object({
  timeoutMs: z.number().int().positive().max(30_000).default(3_000),
  maxMemoryMb: z.number().int().positive().max(512).default(64),
  maxOutputBytes: z.number().int().positive().max(1_048_576).default(65_536),
  maxOperations: z.number().int().positive().max(10_000_000).optional(),
  allowNetwork: z.literal(false).default(false),
});
export type ExecutionLimits = z.infer<typeof ExecutionLimitsSchema>;
export type ExecutionLimitsInput = z.input<typeof ExecutionLimitsSchema>;

export const TestCaseSchema = z.object({
  id: z.string().min(1),
  name: LocalizedTextSchema,
  input: z.string().default(""),
  expectedOutput: z.string(),
  comparison: z.enum(["exact", "trimmed", "regex", "json"]).default("trimmed"),
  hidden: z.boolean().default(false),
  weight: z.number().positive().default(1),
  hint: LocalizedTextSchema.optional(),
});
export type TestCase = z.infer<typeof TestCaseSchema>;
export type TestCaseInput = z.input<typeof TestCaseSchema>;

export const LessonSchema = z.object({
  id: z.string().min(1),
  slug: SlugSchema,
  packId: z.string().min(1),
  order: z.number().int().nonnegative(),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  estimatedMinutes: z.number().int().positive().max(240),
  title: LocalizedTextSchema,
  summary: LocalizedTextSchema,
  instructions: LocalizedTextSchema,
  starterCode: z.string(),
  solutionCode: z.string().optional(),
  hints: z.array(LocalizedTextSchema).default([]),
  tags: z.array(z.string().min(1)).default([]),
  testCases: z.array(TestCaseSchema).min(1),
  executionLimits: ExecutionLimitsSchema.optional(),
});
export type Lesson = z.infer<typeof LessonSchema>;
export type LessonInput = z.input<typeof LessonSchema>;

export const LanguagePackSchema = z.object({
  id: z.string().min(1),
  slug: SlugSchema,
  version: SemverSchema,
  language: z.string().min(1),
  runtime: z.enum([
    "browser-worker",
    "pyodide-wasm",
    "wasm-sandbox",
    "remote-sandbox",
  ]),
  fileExtension: z
    .string()
    .regex(/^\.[a-z0-9]+$/i, "Must start with '.' followed by alphanumeric chars"),
  name: LocalizedTextSchema,
  description: LocalizedTextSchema,
  defaultLimits: ExecutionLimitsSchema,
  lessonIds: z.array(z.string().min(1)).default([]),
  offlineCapable: z.boolean().default(true),
});
export type LanguagePack = z.infer<typeof LanguagePackSchema>;
export type LanguagePackInput = z.input<typeof LanguagePackSchema>;

export const TestCaseResultSchema = z.object({
  testCaseId: z.string().min(1),
  passed: z.boolean(),
  actualOutput: z.string(),
  expectedOutput: z.string().optional(),
  error: z.string().optional(),
  durationMs: z.number().nonnegative(),
});
export type TestCaseResult = z.infer<typeof TestCaseResultSchema>;

export const ExecutionStatusSchema = z.enum([
  "passed",
  "failed",
  "compile_error",
  "runtime_error",
  "timeout",
  "memory_limit",
  "output_limit",
]);
export type ExecutionStatus = z.infer<typeof ExecutionStatusSchema>;

export const ExecutionResultSchema = z.object({
  status: ExecutionStatusSchema,
  stdout: z.string(),
  stderr: z.string(),
  exitCode: z.number().int().nullable(),
  durationMs: z.number().nonnegative(),
  memoryUsedMb: z.number().nonnegative().optional(),
  truncated: z.boolean().default(false),
  testResults: z.array(TestCaseResultSchema).default([]),
  passedTests: z.number().int().nonnegative(),
  totalTests: z.number().int().nonnegative(),
  executedAt: z.iso.datetime(),
});
export type ExecutionResult = z.infer<typeof ExecutionResultSchema>;
export type ExecutionResultInput = z.input<typeof ExecutionResultSchema>;

export const TutorConversationMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(4_000),
});
export type TutorConversationMessage = z.infer<
  typeof TutorConversationMessageSchema
>;

export const TutorRequestSchema = z.object({
  lessonId: z.string().min(1),
  packId: z.string().min(1),
  locale: LocaleSchema,
  mode: z.enum(["hint", "explain_error", "review_code", "concept_question"]),
  userCode: z.string().max(50_000),
  userMessage: z.string().min(1).max(2_000),
  lastExecution: ExecutionResultSchema.optional(),
  hintLevel: z.number().int().min(1).max(3).default(1),
  conversationHistory: z
    .array(TutorConversationMessageSchema)
    .max(20)
    .default([]),
});
export type TutorRequest = z.infer<typeof TutorRequestSchema>;
export type TutorRequestInput = z.input<typeof TutorRequestSchema>;

// ---------------------------------------------------------------------------
// Storage & User Preferences Contracts
// ---------------------------------------------------------------------------

export const ThemePreferenceSchema = z.enum(["light", "dark", "system"]);
export type ThemePreference = z.infer<typeof ThemePreferenceSchema>;

export const FontSizePreferenceSchema = z.enum(["sm", "md", "lg", "xl"]);
export type FontSizePreference = z.infer<typeof FontSizePreferenceSchema>;

export const UserPreferencesSchema = z.object({
  locale: LocaleSchema.default("es"),
  theme: ThemePreferenceSchema.default("system"),
  fontSize: FontSizePreferenceSchema.default("md"),
  updatedAt: z.iso.datetime(),
});
export type UserPreferences = z.infer<typeof UserPreferencesSchema>;

export const LessonDraftSchema = z.object({
  lessonId: z.string().min(1),
  packId: z.string().min(1),
  code: z.string(),
  cursorOffset: z.number().int().nonnegative().optional(),
  updatedAt: z.iso.datetime(),
});
export type LessonDraft = z.infer<typeof LessonDraftSchema>;

export const LessonProgressStatusSchema = z.enum([
  "not_started",
  "in_progress",
  "completed",
]);
export type LessonProgressStatus = z.infer<typeof LessonProgressStatusSchema>;

export const LessonProgressSchema = z.object({
  lessonId: z.string().min(1),
  packId: z.string().min(1),
  status: LessonProgressStatusSchema,
  attempts: z.number().int().nonnegative(),
  passedTests: z.number().int().nonnegative(),
  totalTests: z.number().int().nonnegative(),
  completedAt: z.iso.datetime().nullable(),
  updatedAt: z.iso.datetime(),
});
export type LessonProgress = z.infer<typeof LessonProgressSchema>;

export const SyncQueueItemSchema = z.object({
  id: z.string().min(1),
  entityType: z.enum(["draft", "progress", "preferences"]),
  entityId: z.string().min(1),
  operation: z.enum(["upsert", "delete"]),
  payload: z.record(z.string(), z.unknown()),
  attempts: z.number().int().nonnegative().default(0),
  lastError: z.string().nullable().default(null),
  createdAt: z.iso.datetime(),
});
export type SyncQueueItem = z.infer<typeof SyncQueueItemSchema>;
