import type {
  AdapterErrorHint,
  ExecutionResult,
  Locale,
  LocalizedText,
  UniversalAdapterLanguage,
} from "@/lib/contracts";

export interface TranslatedErrorHint {
  id: string;
  source: "lesson" | "generic";
  target: AdapterErrorHint["target"];
  message: LocalizedText;
}

interface GenericErrorRule {
  id: string;
  languages?: readonly UniversalAdapterLanguage[];
  pattern: RegExp;
  target: AdapterErrorHint["target"];
  message: LocalizedText;
}

const GENERIC_ERROR_RULES: readonly GenericErrorRule[] = [
  {
    id: "generic-js-reference-error",
    languages: ["javascript"],
    pattern: /ReferenceError:\s*([A-Za-z_$][\w$]*)\s+is not defined/i,
    target: "stderr",
    message: {
      es: "Se usó una variable o función que no existe o está mal escrita. Revisa el nombre exacto (distingue mayúsculas y minúsculas) y asegúrate de declararla antes de usarla.",
      en: "A variable or function was used before being defined or was misspelled. Check exact casing and declare it before use.",
    },
  },
  {
    id: "generic-js-syntax-error",
    languages: ["javascript"],
    pattern: /SyntaxError:/i,
    target: "stderr",
    message: {
      es: "Error de sintaxis en JavaScript: revisa paréntesis `()`, llaves `{}`, comillas o comas faltantes cerca de la última línea que editaste.",
      en: "JavaScript syntax error: check for missing parentheses `()`, curly braces `{}`, quotes, or commas near the line you last edited.",
    },
  },
  {
    id: "generic-js-type-error",
    languages: ["javascript"],
    pattern: /TypeError:/i,
    target: "stderr",
    message: {
      es: "Error de tipo en tiempo de ejecución: intentaste usar un método o propiedad en un valor que es `undefined`, `null` o de otro tipo. Verifica tus variables con `console.log(...)`.",
      en: "Runtime type error: you tried to call a method or read a property on `undefined`, `null`, or a different type. Inspect your variables with `console.log(...)`.",
    },
  },
  {
    id: "generic-network-blocked",
    pattern: /Network access is disabled/i,
    target: "stderr",
    message: {
      es: "El acceso a red está deshabilitado en el sandbox por seguridad. Resuelve el ejercicio usando únicamente los datos recibidos por entrada estándar.",
      en: "Network access is disabled in the sandbox for safety. Solve the exercise using only the standard input data.",
    },
  },
  {
    id: "generic-timeout",
    pattern: /límite de tiempo|exceeded .* timeout|bucle infinito/i,
    target: "stderr",
    message: {
      es: "Tu código tardó demasiado y fue detenido automáticamente. Revisa si algún bucle `while` o `for` nunca cumple su condición de salida.",
      en: "Your code took too long and was terminated automatically. Check whether a `while` or `for` loop never reaches its exit condition.",
    },
  },
  {
    id: "generic-source-size",
    pattern: /supera el límite máximo permitido|exceeds the .* KB limit/i,
    target: "stderr",
    message: {
      es: "El archivo fuente excede el tamaño máximo permitido para este paquete de lenguaje. Reduce código innecesario o datos pegados directamente.",
      en: "The source code exceeds the maximum allowed size for this language pack. Remove unnecessary code or inline data.",
    },
  },
];

function safeMatch(pattern: string, input: string): boolean {
  if (!input) {
    return false;
  }
  try {
    return new RegExp(pattern, "m").test(input);
  } catch {
    return false;
  }
}

/**
 * Evaluates lesson-specific `AdapterErrorHint` entries and generic fallback rules
 * against the user's code, stdout, and stderr.
 */
export function matchLocalErrorHints(params: {
  language: UniversalAdapterLanguage;
  errorHints: readonly AdapterErrorHint[];
  code: string;
  execution: ExecutionResult | null;
}): TranslatedErrorHint[] {
  const { language, errorHints, code, execution } = params;
  if (!execution || execution.status === "passed") {
    return [];
  }

  const combinedStdout = [
    execution.stdout,
    ...execution.testResults.map((r) => r.actualOutput),
  ]
    .filter(Boolean)
    .join("\n");

  const combinedStderr = [
    execution.stderr,
    ...execution.testResults.map((r) => r.error ?? ""),
  ]
    .filter(Boolean)
    .join("\n");

  const matched: TranslatedErrorHint[] = [];
  const seenIds = new Set<string>();

  for (const hint of errorHints) {
    const haystack =
      hint.target === "code"
        ? code
        : hint.target === "stdout"
          ? combinedStdout
          : combinedStderr;

    if (safeMatch(hint.pattern, haystack) && !seenIds.has(hint.id)) {
      seenIds.add(hint.id);
      matched.push({
        id: hint.id,
        source: "lesson",
        target: hint.target,
        message: hint.message,
      });
    }
  }

  // Add generic translations for runtime/compile/timeout errors when relevant
  for (const rule of GENERIC_ERROR_RULES) {
    if (rule.languages && !rule.languages.includes(language)) {
      continue;
    }
    const haystack =
      rule.target === "code"
        ? code
        : rule.target === "stdout"
          ? combinedStdout
          : combinedStderr;

    if (rule.pattern.test(haystack) && !seenIds.has(rule.id)) {
      seenIds.add(rule.id);
      matched.push({
        id: rule.id,
        source: "generic",
        target: rule.target,
        message: rule.message,
      });
    }
  }

  return matched;
}

export function getExecutionStatusLabel(
  status: ExecutionResult["status"],
  locale: Locale,
): string {
  const labels: Record<ExecutionResult["status"], LocalizedText> = {
    passed: { es: "Todas las pruebas aprobadas", en: "All tests passed" },
    failed: { es: "Algunas pruebas fallaron", en: "Some tests failed" },
    compile_error: { es: "Error de sintaxis / compilación", en: "Syntax / compile error" },
    runtime_error: { es: "Error de ejecución", en: "Runtime error" },
    timeout: { es: "Tiempo límite excedido", en: "Execution timed out" },
    memory_limit: { es: "Límite de memoria excedido", en: "Memory limit exceeded" },
    output_limit: { es: "Salida recortada por límite", en: "Output truncated by limit" },
  };
  return labels[status][locale];
}
