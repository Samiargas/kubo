import type {
  Locale,
  TutorRequest,
  UniversalLesson,
} from "@/lib/contracts";
import {
  getExecutionStatusLabel,
  matchLocalErrorHints,
} from "@/lib/workspace/error-hints";
import { resolveAdapterLanguageFromPackId } from "./prompt-builder";
import type {
  TutorDeliveryMode,
  TutorFallbackReason,
  TutorHintLevel,
  TutorQuotaInfo,
  TutorResponse,
} from "./types";

const DIRECT_SOLUTION_ASK_PATTERNS: readonly RegExp[] = [
  /\b(dame|mu[eé]strame|escribe|p[aá]same|resuelve)\b.{0,40}\b(soluci[oó]n|respuesta|c[oó]digo completo|ejercicio)\b/i,
  /\b(give me|show me|write|tell me)\b.{0,40}\b(full solution|complete code|exact answer|the solution|the answer)\b/i,
  /\bsolve (it|this) for me\b/i,
  /\bresu[eé]lvelo por m[ií]\b/i,
];

function isAskingForCompleteSolution(message: string): boolean {
  return DIRECT_SOLUTION_ASK_PATTERNS.some((pattern) => pattern.test(message));
}

export function buildHonestFallbackNotice(
  reason: TutorFallbackReason,
  locale: Locale,
): string {
  switch (reason) {
    case "no_api_key":
      return locale === "es"
        ? "Modo local (sin API key configurada en el servidor): estas guías socráticas se generan con las pistas y diagnósticos locales de la lección."
        : "Local mode (no API key configured on the server): these Socratic clues are generated from the lesson's local hints and diagnostics.";
    case "provider_timeout":
      return locale === "es"
        ? "El proveedor de IA tardó demasiado en responder. Mostramos una guía socrática local para que no te detengas."
        : "The AI provider timed out. Showing a local Socratic guide so you can keep moving.";
    case "provider_error":
      return locale === "es"
        ? "El proveedor de IA no está disponible en este momento. Mostramos una guía socrática local basada en la lección."
        : "The AI provider is currently unavailable. Showing a local Socratic guide based on the lesson.";
    case "client_offline":
      return locale === "es"
        ? "Estás sin conexión: el tutor responde en modo local usando únicamente las pistas y reglas guardadas en tu dispositivo."
        : "You are offline: the tutor is responding locally using only the hints and diagnostics stored on your device.";
    case "network_error":
      return locale === "es"
        ? "No se pudo conectar con el servidor del tutor. Respondemos en modo local sin conexión usando las pistas de la lección."
        : "Could not reach the tutor server. Responding in local offline mode using the lesson hints.";
  }
}

function clampHintLevel(level: number): TutorHintLevel {
  if (level <= 1) return 1;
  if (level >= 3) return 3;
  return 2;
}

/**
 * Generates an honest, strictly Socratic response from local lesson metadata,
 * progressive hints, failing test hints, and `errorHints` — without ever revealing
 * `referenceSolution` or requiring network/API keys.
 */
export function buildLocalSocraticFallback(params: {
  request: TutorRequest;
  lesson?: UniversalLesson | null;
  deliveryMode: Exclude<TutorDeliveryMode, "ai_provider">;
  fallbackReason: TutorFallbackReason;
  truncatedCode?: boolean;
  quota?: TutorQuotaInfo;
  now?: () => Date;
}): TutorResponse {
  const {
    request,
    lesson,
    deliveryMode,
    fallbackReason,
    truncatedCode,
    quota,
    now = () => new Date(),
  } = params;
  const locale = request.locale;
  const hintLevel = clampHintLevel(request.hintLevel);
  const adapterLang = resolveAdapterLanguageFromPackId(request.packId);
  const adapter = lesson && adapterLang ? lesson.adapters[adapterLang] : null;

  const matchedErrors =
    adapter && adapterLang
      ? matchLocalErrorHints({
          language: adapterLang,
          errorHints: adapter.errorHints,
          code: request.userCode,
          execution: request.lastExecution ?? null,
        })
      : [];

  const levelHint = lesson?.hints.find((h) => h.level === hintLevel);
  const failedTestResult = request.lastExecution?.testResults.find(
    (tr) => !tr.passed,
  );
  const failedTestCase = failedTestResult
    ? lesson?.testCases.find((tc) => tc.id === failedTestResult.testCaseId)
    : undefined;

  const parts: string[] = [];

  // Always enforce Socratic boundary if the student asks for the complete solution
  if (isAskingForCompleteSolution(request.userMessage)) {
    parts.push(
      locale === "es"
        ? "No puedo darte la solución completa directamente porque la idea es que la construyas paso a paso."
        : "I cannot give you the complete solution directly because the goal is for you to build it step by step.",
    );
  }

  if (request.mode === "explain_error") {
    if (matchedErrors.length > 0 && matchedErrors[0]) {
      parts.push(matchedErrors[0].message[locale]);
      parts.push(
        locale === "es"
          ? "¿En qué línea de tu código actual ves ese comportamiento y qué valor esperabas tener ahí?"
          : "Which line in your current code triggers that behavior, and what value did you expect there?",
      );
    } else if (
      request.lastExecution &&
      request.lastExecution.status !== "passed"
    ) {
      const statusLabel = getExecutionStatusLabel(
        request.lastExecution.status,
        locale,
      );
      const stderrSnippet = request.lastExecution.stderr.trim().slice(0, 180);

      if (stderrSnippet) {
        parts.push(
          locale === "es"
            ? `La última ejecución terminó con "${statusLabel}": \`${stderrSnippet}\`.`
            : `Your last run ended with "${statusLabel}": \`${stderrSnippet}\`.`,
        );
      } else if (failedTestCase && !failedTestCase.hidden && failedTestResult) {
        parts.push(
          locale === "es"
            ? `La prueba "${failedTestCase.name.es}" esperaba \`${failedTestCase.expectedOutput}\`, pero tu código produjo \`${failedTestResult.actualOutput.trim() || "(vacío)"}\`.`
            : `The test "${failedTestCase.name.en}" expected \`${failedTestCase.expectedOutput}\`, but your code printed \`${failedTestResult.actualOutput.trim() || "(empty)"}\`.`,
        );
        if (failedTestCase.hint) {
          parts.push(failedTestCase.hint[locale]);
        }
      } else {
        parts.push(
          locale === "es"
            ? `La última ejecución registró "${statusLabel}" (${request.lastExecution.passedTests}/${request.lastExecution.totalTests} pruebas).`
            : `Your last run reported "${statusLabel}" (${request.lastExecution.passedTests}/${request.lastExecution.totalTests} tests).`,
        );
      }

      parts.push(
        locale === "es"
          ? "¿Qué diferencia concreta ves entre lo que tu código imprimió y lo que pide la consigna?"
          : "What exact difference do you spot between what your code printed and what the instructions ask for?",
      );
    } else {
      parts.push(
        locale === "es"
          ? "Todavía no hay un error registrado en la última ejecución. Pulsa «Ejecutar» para obtener el mensaje real o dime qué línea te genera dudas."
          : "There is no error recorded from a recent run yet. Press \"Run\" to capture the real message, or tell me which line feels unclear.",
      );
    }
  } else if (request.mode === "review_code") {
    const trimmedCode = request.userCode.trim();
    const isUnchangedStarter =
      adapter && trimmedCode === adapter.starter.trim();

    if (!trimmedCode) {
      parts.push(
        locale === "es"
          ? "Tu editor está vacío por ahora. ¿Cuál crees que debería ser el primer dato que lea o guarde tu programa?"
          : "Your editor is empty right now. What do you think is the very first piece of data your program should read or store?",
      );
    } else if (isUnchangedStarter) {
      parts.push(
        locale === "es"
          ? "Aún tienes el código inicial sin cambios. Según la consigna, ¿qué transformación pequeña intentarías hacer primero con la entrada?"
          : "You still have the unmodified starter code. Based on the instructions, what small transformation would you try on the input first?",
      );
    } else if (matchedErrors.length > 0 && matchedErrors[0]) {
      parts.push(matchedErrors[0].message[locale]);
      parts.push(
        locale === "es"
          ? "Si pruebas mentalmente tu código con el primer ejemplo, ¿en qué paso se desvía del resultado esperado?"
          : "If you trace your code step by step with the first example, where does it diverge from the expected output?",
      );
    } else if (request.lastExecution?.status === "passed") {
      parts.push(
        locale === "es"
          ? "Tu lógica actual ya pasa todas las pruebas registradas. ¿Qué caso límite (por ejemplo entrada vacía o un símbolo especial) crees que pondría a prueba tu solución?"
          : "Your current logic already passes all recorded tests. What edge case (such as empty input or an unusual symbol) do you think would stress-test it?",
      );
    } else if (levelHint) {
      parts.push(
        locale === "es"
          ? `Buen avance con tu borrador actual. Para revisar tu lógica (nivel ${hintLevel}/3): ${levelHint.text.es}`
          : `Good start on your current draft. To review your logic (level ${hintLevel}/3): ${levelHint.text.en}`,
      );
      parts.push(
        locale === "es"
          ? "¿Qué parte de tu código actual cumple ya esa idea y cuál todavía falta ajustar?"
          : "Which part of your current code already follows that idea, and which part still needs adjustment?",
      );
    } else {
      parts.push(
        locale === "es"
          ? "Recorre tu código con un ejemplo pequeño de entrada. ¿Qué valor tiene tu variable principal justo antes de imprimir la salida?"
          : "Trace your code with a small sample input. What value does your main variable hold right before printing the output?",
      );
    }
  } else if (request.mode === "concept_question") {
    if (lesson) {
      parts.push(lesson.summary[locale]);
      parts.push(
        locale === "es"
          ? `Pensando en "${lesson.title.es}", ¿cómo se refleja esa idea en una sola línea de tu código actual?`
          : `Thinking about "${lesson.title.en}", how does that idea show up in one line of your current code?`,
      );
    } else {
      parts.push(
        locale === "es"
          ? "Para aclarar el concepto sin rodeos, ¿con qué ejemplo concreto de entrada y salida te gustaría probarlo primero?"
          : "To clarify the concept simply, what concrete input and output example would you like to test it with first?",
      );
    }
  } else {
    // Default mode: "hint"
    if (levelHint) {
      parts.push(
        locale === "es"
          ? `Pista socrática (nivel ${hintLevel}/3): ${levelHint.text.es}`
          : `Socratic clue (level ${hintLevel}/3): ${levelHint.text.en}`,
      );
      parts.push(
        locale === "es"
          ? "¿Qué cambio pequeño probarías ahora en tu código para comprobar esa pista?"
          : "What small change would you try in your code right now to test that clue?",
      );
    } else {
      parts.push(
        locale === "es"
          ? "Divide el reto en dos pasos pequeños: leer la entrada y producir el formato pedido. ¿Cuál de los dos quieres comprobar primero?"
          : "Split the challenge into two small steps: reading the input and formatting the output. Which one do you want to verify first?",
      );
    }
  }

  return {
    message: parts.join("\n\n"),
    hintLevelUsed: hintLevel,
    mode: deliveryMode,
    fallbackReason,
    notice: buildHonestFallbackNotice(fallbackReason, locale),
    truncatedCode,
    quota,
    generatedAt: now().toISOString(),
  };
}
