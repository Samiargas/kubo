import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Worker as NodeWorker } from "node:worker_threads";

import {
  FUNDAMENTALS_GUIDE,
  FundamentalsGuideSchema,
  SURVIVAL_TECH_GLOSSARY,
  TechGlossarySchema,
} from "@/content/fundamentals-guide";
import {
  type TestCase,
  type UniversalLesson,
  UniversalLessonSchema,
} from "@/lib/contracts";
import { createLanguagePackRegistry } from "@/lib/execution/registry";
import {
  type IsolatedWorkerLike,
  JavaScriptWorkerRunner,
  type WorkerFactory,
  type WorkerOutboundMessage,
  type WorkerRunMessage,
} from "@/lib/execution/runners/javascript-worker-runner";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE_ROOT = path.resolve(SCRIPT_DIR, "..");
const UNIVERSAL_CONTENT_DIR = path.join(WORKSPACE_ROOT, "content", "universal");

/**
 * Node `worker_threads` adapter for `JavaScriptWorkerRunner` so every
 * universal lesson's JavaScript reference solution runs inside the exact same
 * isolated sandbox script (`buildJavaScriptWorkerSource`) used in the browser.
 */
function createNodeThreadWorkerFactory(): WorkerFactory {
  return (workerSource: string): IsolatedWorkerLike => {
    const shimmedSource = `
const { parentPort } = require("node:worker_threads");
const self = globalThis;
self.postMessage = (data) => parentPort.postMessage(data);
parentPort.on("message", (data) => {
  if (typeof self.onmessage === "function") {
    self.onmessage({ data });
  }
});
${workerSource}
`;
    const thread = new NodeWorker(shimmedSource, { eval: true });

    return {
      postMessage(message: WorkerRunMessage) {
        thread.postMessage(message);
      },
      terminate() {
        return thread.terminate();
      },
      onMessage(handler: (data: WorkerOutboundMessage) => void) {
        thread.on("message", (data: WorkerOutboundMessage) => {
          handler(data);
        });
      },
      onError(handler: (message: string) => void) {
        thread.on("error", (err: Error) => {
          handler(err.message);
        });
      },
    };
  };
}

function formatZodIssues(
  issues: readonly { path: PropertyKey[]; message: string }[],
): string {
  return issues
    .map((issue) => {
      const loc =
        issue.path.length > 0 ? issue.path.map(String).join(".") : "<root>";
      return `  - ${loc}: ${issue.message}`;
    })
    .join("\n");
}

async function runJsReferenceAgainstTestCase(
  runner: JavaScriptWorkerRunner,
  jsPack: ReturnType<ReturnType<typeof createLanguagePackRegistry>["getByLanguageId"]>,
  lesson: UniversalLesson,
  testCase: TestCase,
): Promise<{
  passed: boolean;
  status: string;
  actualOutput: string;
  stderr: string;
}> {
  if (!jsPack) {
    throw new Error('Language pack "javascript" is missing from the registry.');
  }

  const output = await runner.executeWithContext({
    pack: jsPack,
    limits: jsPack.limits,
    lessonId: lesson.id,
    code: lesson.adapters.javascript.referenceSolution,
    stdin: testCase.input,
    testCases: [testCase],
    overrideTimeoutMs: lesson.executionLimits?.timeoutMs,
  });

  const tcResult = output.result.testResults[0];
  const passed =
    output.result.status === "passed" &&
    output.result.passedTests === 1 &&
    Boolean(tcResult?.passed);

  return {
    passed,
    status: output.result.status,
    actualOutput: tcResult?.actualOutput ?? output.result.stdout,
    stderr: output.result.stderr,
  };
}

async function main(): Promise<void> {
  const entries = readdirSync(UNIVERSAL_CONTENT_DIR, { withFileTypes: true });
  const jsonFiles = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => entry.name)
    .sort();

  if (jsonFiles.length === 0) {
    console.error(
      `[FAIL] No se encontraron archivos JSON de lecciones en ${UNIVERSAL_CONTENT_DIR}`,
    );
    process.exitCode = 1;
    return;
  }

  const registry = createLanguagePackRegistry();
  const knownPackIds = new Set(registry.listAll().map((pack) => pack.id));
  const jsPack = registry.getByLanguageId("javascript");

  const seenIds = new Map<string, string>();
  const seenSlugs = new Map<string, string>();
  const seenOrders = new Map<number, string>();
  const validatedLessons: { fileName: string; lesson: UniversalLesson }[] = [];
  let errorCount = 0;

  console.log(
    `Validando ${jsonFiles.length} lecciones universales en content/universal/...\n`,
  );

  for (const fileName of jsonFiles) {
    const filePath = path.join(UNIVERSAL_CONTENT_DIR, fileName);
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(readFileSync(filePath, "utf-8")) as unknown;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[FAIL] ${fileName}: JSON inválido (${msg})`);
      errorCount += 1;
      continue;
    }

    const parsed = UniversalLessonSchema.safeParse(parsedJson);
    if (!parsed.success) {
      console.error(
        `[FAIL] ${fileName}: error de esquema Zod:\n${formatZodIssues(parsed.error.issues)}`,
      );
      errorCount += 1;
      continue;
    }

    const lesson = parsed.data;

    if (seenIds.has(lesson.id)) {
      console.error(
        `[FAIL] ${fileName}: id duplicado "${lesson.id}" (ya usado en ${seenIds.get(lesson.id)})`,
      );
      errorCount += 1;
      continue;
    }
    seenIds.set(lesson.id, fileName);

    if (seenSlugs.has(lesson.slug)) {
      console.error(
        `[FAIL] ${fileName}: slug duplicado "${lesson.slug}" (ya usado en ${seenSlugs.get(lesson.slug)})`,
      );
      errorCount += 1;
      continue;
    }
    seenSlugs.set(lesson.slug, fileName);

    if (seenOrders.has(lesson.order)) {
      console.error(
        `[FAIL] ${fileName}: order duplicado "${lesson.order}" (ya usado en ${seenOrders.get(lesson.order)})`,
      );
      errorCount += 1;
      continue;
    }
    seenOrders.set(lesson.order, fileName);

    let missingPack = false;
    for (const adapter of Object.values(lesson.adapters)) {
      if (!knownPackIds.has(adapter.packId)) {
        console.error(
          `[FAIL] ${fileName}: el adaptador "${adapter.language}" referencia un packId inexistente "${adapter.packId}"`,
        );
        missingPack = true;
        errorCount += 1;
      }
    }
    if (missingPack) {
      continue;
    }

    validatedLessons.push({ fileName, lesson });
  }

  const runner = new JavaScriptWorkerRunner({
    workerFactory: createNodeThreadWorkerFactory(),
  });

  let totalTestCases = 0;
  let passedTestCases = 0;

  for (const { fileName, lesson } of validatedLessons) {
    let lessonFailed = false;
    let lessonPassedCount = 0;

    for (const tc of lesson.testCases) {
      totalTestCases += 1;
      const run = await runJsReferenceAgainstTestCase(
        runner,
        jsPack,
        lesson,
        tc,
      );

      if (run.passed) {
        passedTestCases += 1;
        lessonPassedCount += 1;
      } else {
        lessonFailed = true;
        errorCount += 1;
        console.error(
          `[FAIL] ${fileName} -> ${tc.id} (${tc.name.es})\n` +
            `  status:   ${run.status}\n` +
            `  expected: ${JSON.stringify(tc.expectedOutput)}\n` +
            `  actual:   ${JSON.stringify(run.actualOutput)}` +
            (run.stderr ? `\n  stderr:   ${run.stderr.trim()}` : ""),
        );
      }
    }

    if (!lessonFailed) {
      console.log(
        `[OK] ${fileName} (${lesson.id} | widget=${lesson.interactiveWidget} | ${lessonPassedCount}/${lesson.testCases.length} testCases JS)`,
      );
    }
  }

  console.log(
    `\nResumen: ${validatedLessons.length}/${jsonFiles.length} lecciones válidas en Zod, ${passedTestCases}/${totalTestCases} testCases JS aprobados.`,
  );

  // Validate structured Fundamentals guide and survival tech glossary
  const parsedFundamentals =
    FundamentalsGuideSchema.safeParse(FUNDAMENTALS_GUIDE);
  if (!parsedFundamentals.success) {
    errorCount += 1;
    console.error(
      `[FAIL] src/content/fundamentals-guide.ts: error de esquema Zod:\n${formatZodIssues(parsedFundamentals.error.issues)}`,
    );
  } else {
    console.log(
      `[OK] src/content/fundamentals-guide.ts (${parsedFundamentals.data.length}/${parsedFundamentals.data.length} módulos válidos en Zod)`,
    );
  }

  const parsedGlossary = TechGlossarySchema.safeParse(SURVIVAL_TECH_GLOSSARY);
  if (!parsedGlossary.success) {
    errorCount += 1;
    console.error(
      `[FAIL] src/content/fundamentals-glossary.ts: error de esquema Zod:\n${formatZodIssues(parsedGlossary.error.issues)}`,
    );
  } else {
    console.log(
      `[OK] src/content/fundamentals-glossary.ts (${parsedGlossary.data.length} términos válidos en Zod)`,
    );
  }

  if (errorCount > 0) {
    process.exitCode = 1;
  }
}

await main();
