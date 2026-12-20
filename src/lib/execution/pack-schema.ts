import { z } from "zod";
import {
  type LanguagePack,
  LanguagePackSchema,
  LocalizedTextSchema,
} from "@/lib/contracts";

export const LanguagePackStatusSchema = z.enum([
  "local_instant",
  "local_on_demand",
  "server_sandbox",
  "logic_only",
]);
export type LanguagePackStatus = z.infer<typeof LanguagePackStatusSchema>;

export const LanguagePackRunnerKindSchema = z.enum([
  "js_worker",
  "html_css_iframe",
  "pyodide_lazy",
  "sqlite_wasm",
  "remote_json_stdio_v1",
  "logic_only",
]);
export type LanguagePackRunnerKind = z.infer<
  typeof LanguagePackRunnerKindSchema
>;

export const PackResourceLimitsSchema = z.object({
  compile_timeout_ms: z.number().int().min(5_000).max(10_000),
  timeout_ms: z.number().int().min(2_000).max(5_000),
  memory_mb: z.number().int().min(128).max(512),
  cpu_quota: z.number().min(0.5).max(1),
  pids_limit: z.number().int().min(32).max(64),
  disk_tmp_mb: z.number().int().min(16).max(64),
  source_max_kb: z.number().int().min(16).max(64),
  stdout_max_kb: z.number().int().min(64).max(256),
  stderr_max_kb: z.number().int().min(64).max(256),
  network: z.literal("disabled"),
  rate_limit_per_min: z.number().int().min(10).max(20),
  daily_runs_free_tier: z.number().int().min(0).max(10_000),
});
export type PackResourceLimits = z.infer<typeof PackResourceLimitsSchema>;

export const HonestPackMetadataSchema = z.object({
  wave: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  ready_for_execution: z.boolean(),
  offline_capable: z.boolean(),
  requires_initial_download: z.boolean(),
  initial_download_mb: z.number().nonnegative().nullable(),
  status_label: LocalizedTextSchema,
  notice: LocalizedTextSchema,
});
export type HonestPackMetadata = z.infer<typeof HonestPackMetadataSchema>;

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

export const LanguagePackManifestSchema = z
  .object({
    $schema: z.string().min(1).optional(),
    id: z.string().min(1),
    slug: SlugSchema,
    version: SemverSchema,
    language_id: z
      .string()
      .min(1)
      .regex(/^[a-z0-9_]+$/, "Must be lowercase snake_case identifier"),
    runtime: z.enum([
      "browser-worker",
      "pyodide-wasm",
      "wasm-sandbox",
      "remote-sandbox",
    ]),
    runner: LanguagePackRunnerKindSchema,
    status: LanguagePackStatusSchema,
    file_extension: z
      .string()
      .regex(/^\.[a-z0-9]+$/i, "Must start with '.' followed by alphanumerics"),
    heavy_toolchain: z.boolean(),
    name: LocalizedTextSchema,
    description: LocalizedTextSchema,
    honest_metadata: HonestPackMetadataSchema,
    limits: PackResourceLimitsSchema,
    lesson_ids: z.array(z.string().min(1)).default([]),
  })
  .superRefine((pack, ctx) => {
    if (!pack.heavy_toolchain && pack.limits.memory_mb > 256) {
      ctx.addIssue({
        code: "custom",
        path: ["limits", "memory_mb"],
        message:
          "memory_mb above 256 MB (up to 512 MB) is only allowed when heavy_toolchain is true",
      });
    }
  });

export type LanguagePackManifest = z.infer<typeof LanguagePackManifestSchema>;
export type LanguagePackManifestInput = z.input<
  typeof LanguagePackManifestSchema
>;

/**
 * Converts a declarative LanguagePackManifest into the core LanguagePack
 * contract defined in src/lib/contracts.ts.
 */
export function toContractLanguagePack(
  manifest: LanguagePackManifest,
): LanguagePack {
  const combinedOutputBytes = Math.min(
    1_048_576,
    (manifest.limits.stdout_max_kb + manifest.limits.stderr_max_kb) * 1024,
  );

  return LanguagePackSchema.parse({
    id: manifest.id,
    slug: manifest.slug,
    version: manifest.version,
    language: manifest.language_id,
    runtime: manifest.runtime,
    fileExtension: manifest.file_extension,
    name: manifest.name,
    description: manifest.description,
    defaultLimits: {
      timeoutMs: manifest.limits.timeout_ms,
      maxMemoryMb: manifest.limits.memory_mb,
      maxOutputBytes: combinedOutputBytes,
      allowNetwork: false,
    },
    lessonIds: manifest.lesson_ids,
    offlineCapable: manifest.honest_metadata.offline_capable,
  });
}
