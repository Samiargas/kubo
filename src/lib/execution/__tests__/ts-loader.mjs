import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const WORKSPACE_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../..",
);

/**
 * Minimal Node.js ESM resolver hook for running TypeScript unit tests directly
 * with `node --test` (resolves `@/*` path aliases, extensionless `.ts` imports,
 * and JSON imports without external test runner dependencies).
 */
export async function resolve(specifier, context, nextResolve) {
  let target = specifier;

  if (target.startsWith("@/")) {
    const absPath = path.join(WORKSPACE_ROOT, "src", target.slice(2));
    if (existsSync(`${absPath}.ts`)) {
      return nextResolve(pathToFileURL(`${absPath}.ts`).href, context);
    }
    if (existsSync(path.join(absPath, "index.ts"))) {
      return nextResolve(
        pathToFileURL(path.join(absPath, "index.ts")).href,
        context,
      );
    }
  }

  if (
    (target.startsWith("./") || target.startsWith("../")) &&
    context.parentURL
  ) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const resolvedBase = path.resolve(parentDir, target);

    if (target.endsWith(".json") && existsSync(resolvedBase)) {
      return {
        url: pathToFileURL(resolvedBase).href,
        shortCircuit: true,
        importAttributes: { type: "json" },
      };
    }
    if (existsSync(`${resolvedBase}.ts`)) {
      return nextResolve(pathToFileURL(`${resolvedBase}.ts`).href, context);
    }
    if (existsSync(path.join(resolvedBase, "index.ts"))) {
      return nextResolve(
        pathToFileURL(path.join(resolvedBase, "index.ts")).href,
        context,
      );
    }
  }

  return nextResolve(specifier, context);
}
