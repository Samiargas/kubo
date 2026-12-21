import { z } from "zod";
import { LocalizedTextSchema } from "@/lib/contracts";

// ---------------------------------------------------------------------------
// Zod Schemas & Types (browser-safe, zero Node-only imports)
// ---------------------------------------------------------------------------

export const FundamentalsLanguageSchema = z.enum([
  "python",
  "javascript",
  "rust",
]);
export type FundamentalsLanguage = z.infer<typeof FundamentalsLanguageSchema>;

export const FundamentalsSandboxLangSchema = z.enum(["python", "javascript"]);
export type FundamentalsSandboxLang = z.infer<
  typeof FundamentalsSandboxLangSchema
>;

export const FundamentalsLevelSchema = z.enum([
  "basic",
  "zero",
  "core",
  "pro_foundations",
  "practical",
]);
export type FundamentalsLevel = z.infer<typeof FundamentalsLevelSchema>;

export const FundamentalsBlockIdSchema = z.number().int().min(0).max(9);
export type FundamentalsBlockId = z.infer<typeof FundamentalsBlockIdSchema>;

export interface FundamentalsBlockMeta {
  id: FundamentalsBlockId;
  shortLabel: { es: string; en: string };
  title: { es: string; en: string };
  description: { es: string; en: string };
}

export const FUNDAMENTALS_BLOCKS: readonly FundamentalsBlockMeta[] = [
  {
    id: 0,
    shortLabel: { es: "Bloque 0", en: "Block 0" },
    title: {
      es: "Antes de tu primera línea de código",
      en: "Before your first line of code",
    },
    description: {
      es: "Archivos, rutas, Internet real, terminal sin miedo e inglés técnico de supervivencia.",
      en: "Files, paths, real-world Internet, fearless terminal, and survival tech English.",
    },
  },
  {
    id: 1,
    shortLabel: { es: "Bloque 1", en: "Block 1" },
    title: {
      es: "Símbolos y datos esenciales",
      en: "Essential symbols and data",
    },
    description: {
      es: "Signos de puntuación del código, variables y tipos básicos de información.",
      en: "Code punctuation marks, variables, and basic data types.",
    },
  },
  {
    id: 2,
    shortLabel: { es: "Bloque 2", en: "Block 2" },
    title: {
      es: "Lógica y decisiones",
      en: "Logic and decisions",
    },
    description: {
      es: "Operadores lógicos y cómo tu programa elige caminos con if / else.",
      en: "Logical operators and how programs choose branches with if / else.",
    },
  },
  {
    id: 3,
    shortLabel: { es: "Bloque 3", en: "Block 3" },
    title: {
      es: "Repetición y colecciones",
      en: "Loops and collections",
    },
    description: {
      es: "Bucles para automatizar tareas y listas/diccionarios indexados desde 0.",
      en: "Loops to repeat work and zero-indexed lists/dictionaries.",
    },
  },
  {
    id: 4,
    shortLabel: { es: "Bloque 4", en: "Block 4" },
    title: {
      es: "Funciones y lectura de errores",
      en: "Functions and reading errors",
    },
    description: {
      es: "Organizar acciones reutilizables y descifrar tracebacks sin entrar en pánico.",
      en: "Organize reusable actions and decode tracebacks calmly.",
    },
  },
  {
    id: 5,
    shortLabel: { es: "Bloque 5", en: "Block 5" },
    title: {
      es: "Motores de lenguaje y objetos",
      en: "Language runtimes and objects",
    },
    description: {
      es: "Cómo se ejecuta el código por dentro y cómo modelar con clases y objetos.",
      en: "How code executes under the hood and how classes/objects model data.",
    },
  },
  {
    id: 6,
    shortLabel: { es: "Bloque 6", en: "Block 6" },
    title: {
      es: "Herramientas reales y arquitectura web",
      en: "Real-world tools and web architecture",
    },
    description: {
      es: "Flujo diario con terminal/Git y cómo se conectan Frontend, Backend, APIs y datos.",
      en: "Daily terminal/Git flow and how Frontend, Backend, APIs, and databases connect.",
    },
  },
  {
    id: 7,
    shortLabel: { es: "Bloque 7", en: "Block 7" },
    title: {
      es: "Criterio práctico, seguridad y diseño real",
      en: "Practical judgment, security, and real design",
    },
    description: {
      es: "Trampas de datos, cuidado de contraseñas y respaldos, usabilidad/PWA y mapas de proyecto.",
      en: "Data traps, secret hygiene and backups, usability/PWA design, and project maps.",
    },
  },
  {
    id: 8,
    shortLabel: { es: "Bloque 8", en: "Block 8" },
    title: {
      es: "Código real del día a día",
      en: "Real-world everyday code",
    },
    description: {
      es: "Pseudocódigo, nombres claros, coerción, valores vacíos, textos, JSON real, try/catch, eventos/estado y async/await.",
      en: "Pseudocode, clear naming, coercion, empty values, strings, real JSON, try/catch, events/state, and async/await.",
    },
  },
  {
    id: 9,
    shortLabel: { es: "Bloque 9", en: "Block 9" },
    title: {
      es: "Del código local a una app publicada",
      en: "From local code to a published app",
    },
    description: {
      es: "Paquetes npm/pip, Git avanzado, .env.local seguro, bases de datos, SQL, RLS, GitHub + Vercel, DevTools y lanzamiento MVP.",
      en: "npm/pip packages, confident Git, safe .env.local, databases, SQL, RLS, GitHub + Vercel, DevTools, and launching an MVP.",
    },
  },
] as const;

export const FundamentalsInteractiveLabKindSchema = z.enum([
  "hardware_paths_lab",
  "internet_simulator",
  "terminal_simulator",
  "tech_english_glossary",
  "data_traps_lab",
  "security_checklist_lab",
  "ux_pwa_lab",
  "project_map_lab",
  "coercion_lab",
  "events_state_lab",
  "async_network_lab",
  "sql_crud_lab",
  "deploy_pipeline_lab",
  "mvp_launch_lab",
]);
export type FundamentalsInteractiveLabKind = z.infer<
  typeof FundamentalsInteractiveLabKindSchema
>;

export const FundamentalsAnatomyTokenSchema = z.object({
  id: z.string().min(1),
  symbol: z.string().min(1),
  name: LocalizedTextSchema,
  purpose: LocalizedTextSchema,
  shortExample: z.string().min(1),
  commonMistake: LocalizedTextSchema,
});
export type FundamentalsAnatomyToken = z.infer<
  typeof FundamentalsAnatomyTokenSchema
>;

export const FundamentalsInteractiveLinePartSchema = z.object({
  text: z.string(),
  tokenId: z.string().min(1).optional(),
});
export type FundamentalsInteractiveLinePart = z.infer<
  typeof FundamentalsInteractiveLinePartSchema
>;

export const FundamentalsSnippetLanguageSchema = z.enum([
  "python",
  "javascript",
  "rust",
  "bash",
  "http",
  "sql",
]);
export type FundamentalsSnippetLanguage = z.infer<
  typeof FundamentalsSnippetLanguageSchema
>;

export const FundamentalsInteractiveSnippetSchema = z.object({
  language: FundamentalsSnippetLanguageSchema,
  caption: LocalizedTextSchema,
  lines: z.array(z.array(FundamentalsInteractiveLinePartSchema).min(1)).min(1),
});
export type FundamentalsInteractiveSnippet = z.infer<
  typeof FundamentalsInteractiveSnippetSchema
>;

export const FundamentalsLanguageExampleSchema = z.object({
  code: z.string().min(1),
  note: LocalizedTextSchema,
  stdin: z.string().optional(),
});
export type FundamentalsLanguageExample = z.infer<
  typeof FundamentalsLanguageExampleSchema
>;

export const FundamentalsPracticalPairSchema = z.object({
  id: z.string().min(1),
  label: LocalizedTextSchema,
  inputTitle: LocalizedTextSchema,
  inputCode: z.string().min(1),
  outputTitle: LocalizedTextSchema,
  outputCode: z.string().min(1),
  statusBadge: z.string().min(1).optional(),
  note: LocalizedTextSchema,
});
export type FundamentalsPracticalPair = z.infer<
  typeof FundamentalsPracticalPairSchema
>;

export const FundamentalsComparatorSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("languages"),
    python: FundamentalsLanguageExampleSchema,
    javascript: FundamentalsLanguageExampleSchema,
    rust: FundamentalsLanguageExampleSchema,
  }),
  z.object({
    kind: z.literal("command_response"),
    title: LocalizedTextSchema,
    subtitle: LocalizedTextSchema,
    items: z.array(FundamentalsPracticalPairSchema).min(2),
  }),
]);
export type FundamentalsComparator = z.infer<
  typeof FundamentalsComparatorSchema
>;

export const FundamentalsSandboxPresetSchema = z.object({
  code: z.string().min(1),
  stdin: z.string().default(""),
});
export type FundamentalsSandboxPreset = z.infer<
  typeof FundamentalsSandboxPresetSchema
>;

const ModuleIdSchema = z
  .string()
  .min(1)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Must be lowercase kebab-case (a-z, 0-9, hyphens)",
  );

const LocalizedParagraphListSchema = z.object({
  es: z.array(z.string().min(1)).min(2),
  en: z.array(z.string().min(1)).min(2),
});

export const FundamentalsQuickCheckSchema = z
  .object({
    question: LocalizedTextSchema,
    options: z.array(LocalizedTextSchema).min(3).max(4),
    correctIndex: z.number().int().min(0),
    explanation: LocalizedTextSchema,
  })
  .superRefine((check, ctx) => {
    if (check.correctIndex >= check.options.length) {
      ctx.addIssue({
        code: "custom",
        path: ["correctIndex"],
        message: `correctIndex ${check.correctIndex} is out of bounds for ${check.options.length} options`,
      });
    }
  });
export type FundamentalsQuickCheck = z.infer<
  typeof FundamentalsQuickCheckSchema
>;

export const FundamentalsRelatedModuleSchema = z.object({
  moduleId: ModuleIdSchema,
  reason: LocalizedTextSchema,
});
export type FundamentalsRelatedModule = z.infer<
  typeof FundamentalsRelatedModuleSchema
>;

export const FundamentalsModuleSchema = z
  .object({
    id: ModuleIdSchema,
    order: z.number().int().min(1).max(99),
    block: FundamentalsBlockIdSchema,
    estimatedMinutes: z.number().int().min(1).max(60),
    level: FundamentalsLevelSchema,
    title: LocalizedTextSchema,
    subtitle: LocalizedTextSchema,
    summary: LocalizedTextSchema,
    plainExplanation: LocalizedParagraphListSchema,
    keyTakeaways: LocalizedParagraphListSchema,
    anatomyTokens: z.array(FundamentalsAnatomyTokenSchema).min(3),
    interactiveSnippet: FundamentalsInteractiveSnippetSchema,
    comparator: FundamentalsComparatorSchema,
    interactiveLab: FundamentalsInteractiveLabKindSchema.optional(),
    quickCheck: FundamentalsQuickCheckSchema.optional(),
    relatedModules: z.array(FundamentalsRelatedModuleSchema).optional(),
    sandboxPresets: z
      .object({
        python: FundamentalsSandboxPresetSchema,
        javascript: FundamentalsSandboxPresetSchema,
      })
      .optional(),
  })
  .superRefine((mod, ctx) => {
    const seenTokenIds = new Set<string>();
    mod.anatomyTokens.forEach((token, index) => {
      if (seenTokenIds.has(token.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["anatomyTokens", index, "id"],
          message: `Duplicate anatomy token id "${token.id}" in module "${mod.id}"`,
        });
      }
      seenTokenIds.add(token.id);
    });

    mod.interactiveSnippet.lines.forEach((parts, lineIdx) => {
      parts.forEach((part, partIdx) => {
        if (part.tokenId && !seenTokenIds.has(part.tokenId)) {
          ctx.addIssue({
            code: "custom",
            path: ["interactiveSnippet", "lines", lineIdx, partIdx, "tokenId"],
            message: `Unknown tokenId "${part.tokenId}" in module "${mod.id}"`,
          });
        }
      });
    });

    if (mod.comparator.kind === "languages" && !mod.sandboxPresets) {
      ctx.addIssue({
        code: "custom",
        path: ["sandboxPresets"],
        message: `Code module "${mod.id}" must provide python and javascript sandboxPresets`,
      });
    }

    if (mod.comparator.kind === "command_response") {
      const seenItemIds = new Set<string>();
      mod.comparator.items.forEach((item, itemIdx) => {
        if (seenItemIds.has(item.id)) {
          ctx.addIssue({
            code: "custom",
            path: ["comparator", "items", itemIdx, "id"],
            message: `Duplicate practical scenario id "${item.id}" in module "${mod.id}"`,
          });
        }
        seenItemIds.add(item.id);
      });
    }
  });

export type FundamentalsModule = z.infer<typeof FundamentalsModuleSchema>;

export const FundamentalsGuideSchema = z
  .array(FundamentalsModuleSchema)
  .min(38)
  .superRefine((modules, ctx) => {
    const seenIds = new Set<string>();
    modules.forEach((mod, index) => {
      if (seenIds.has(mod.id)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "id"],
          message: `Duplicate fundamentals module id "${mod.id}"`,
        });
      }
      seenIds.add(mod.id);
    });

    const sortedByOrder = modules
      .map((m, idx) => ({ order: m.order, block: m.block, idx }))
      .sort((a, b) => a.order - b.order);

    let prevBlock = 0;
    sortedByOrder.forEach((entry, expectedIdx) => {
      const expectedOrder = expectedIdx + 1;
      if (entry.order !== expectedOrder) {
        ctx.addIssue({
          code: "custom",
          path: [entry.idx, "order"],
          message: `Expected contiguous order ${expectedOrder}, received ${entry.order}`,
        });
      }
      if (entry.block < prevBlock) {
        ctx.addIssue({
          code: "custom",
          path: [entry.idx, "block"],
          message: `Block order must be non-decreasing (block ${entry.block} after block ${prevBlock})`,
        });
      }
      prevBlock = entry.block;
    });

    modules.forEach((mod, index) => {
      mod.relatedModules?.forEach((rel, relIdx) => {
        if (rel.moduleId === mod.id) {
          ctx.addIssue({
            code: "custom",
            path: [index, "relatedModules", relIdx, "moduleId"],
            message: `Module "${mod.id}" cannot link to itself`,
          });
        } else if (!seenIds.has(rel.moduleId)) {
          ctx.addIssue({
            code: "custom",
            path: [index, "relatedModules", relIdx, "moduleId"],
            message: `Unknown related module "${rel.moduleId}" referenced by "${mod.id}"`,
          });
        }
      });
    });
  });

export type FundamentalsGuide = z.infer<typeof FundamentalsGuideSchema>;
