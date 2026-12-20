# Data Contracts

Fuente de verdad ejecutable: [`src/lib/contracts.ts`](../src/lib/contracts.ts) (TypeScript estricto + Zod v4).

## Primitivas compartidas
- **`Locale`**: `"es" | "en"`
- **`LocalizedText`**: `{ es: string; en: string }` (ambos obligatorios, longitud mínima 1).

---

## 1. `ExecutionLimits`
Define los límites de seguridad y recursos de una ejecución de código de usuario.

| Campo | Tipo | Reglas / Default | Descripción |
| --- | --- | --- | --- |
| `timeoutMs` | `number` | entero `1..30000`, default `3000` | Tiempo máximo de ejecución en milisegundos. |
| `maxMemoryMb` | `number` | entero `1..512`, default `64` | Memoria máxima permitida en MB. |
| `maxOutputBytes` | `number` | entero `1..1048576`, default `65536` | Límite de bytes combinados de salida (`stdout`/`stderr`). |
| `maxOperations` | `number?` | entero `1..10000000`, opcional | Cuota opcional de pasos/instrucciones para prevenir bucles infinitos. |
| `allowNetwork` | `false` | literal `false`, default `false` | Garantiza aislamiento sin acceso de red. |

---

## 2. `LanguagePack`
Describe un paquete de lenguaje instalable/cargable con su runtime y configuración base.

| Campo | Tipo | Reglas / Default | Descripción |
| --- | --- | --- | --- |
| `id` | `string` | no vacío | Identificador único del pack. |
| `slug` | `string` | `kebab-case` | Slug URL-friendly. |
| `version` | `string` | SemVer (`X.Y.Z`) | Versión del paquete de contenido. |
| `language` | `string` | no vacío | Identificador de lenguaje (ej. `javascript`, `python`). |
| `runtime` | `enum` | `"browser-worker" \| "pyodide-wasm" \| "wasm-sandbox" \| "remote-sandbox"` | Motor de ejecución objetivo. |
| `fileExtension` | `string` | `^\.[a-z0-9]+$` | Extensión de archivo principal (ej. `.js`, `.py`). |
| `name` | `LocalizedText` | ES/EN | Nombre visible del pack. |
| `description` | `LocalizedText` | ES/EN | Descripción breve del pack. |
| `defaultLimits` | `ExecutionLimits` | requerido | Límites por defecto para las lecciones del pack. |
| `lessonIds` | `string[]` | default `[]` | Orden de lecciones pertenecientes al pack. |
| `offlineCapable` | `boolean` | default `true` | Indica si puede ejecutarse totalmente offline. |

---

## 3. `TestCase`
Representa un caso de prueba unitario/entrada-salida asociado a una lección.

| Campo | Tipo | Reglas / Default | Descripción |
| --- | --- | --- | --- |
| `id` | `string` | no vacío | Identificador único del caso dentro de la lección. |
| `name` | `LocalizedText` | ES/EN | Nombre legible de la prueba. |
| `input` | `string` | default `""` | Entrada estándar o argumentos serializados. |
| `expectedOutput` | `string` | requerido | Salida esperada para evaluar la prueba. |
| `comparison` | `enum` | `"exact" \| "trimmed" \| "regex" \| "json"`, default `"trimmed"` | Estrategia de comparación de salida. |
| `hidden` | `boolean` | default `false` | Si es `true`, oculta detalles sensibles de la prueba al estudiante. |
| `weight` | `number` | `> 0`, default `1` | Peso relativo del caso de prueba. |
| `hint` | `LocalizedText?` | opcional | Pista específica cuando este caso falla. |

---

## 4. `Lesson`
Define una unidad pedagógica completa perteneciente a un `LanguagePack`.

| Campo | Tipo | Reglas / Default | Descripción |
| --- | --- | --- | --- |
| `id` | `string` | no vacío | Identificador único de la lección. |
| `slug` | `string` | `kebab-case` | Slug para navegación. |
| `packId` | `string` | no vacío | Referencia al `LanguagePack.id`. |
| `order` | `number` | entero `>= 0` | Posición en el temario. |
| `difficulty` | `enum` | `"beginner" \| "intermediate" \| "advanced"` | Nivel de dificultad. |
| `estimatedMinutes` | `number` | entero `1..240` | Duración estimada en minutos. |
| `title` | `LocalizedText` | ES/EN | Título de la lección. |
| `summary` | `LocalizedText` | ES/EN | Resumen corto para listados. |
| `instructions` | `LocalizedText` | ES/EN | Consigna detallada (Markdown). |
| `starterCode` | `string` | requerido | Código inicial en el editor. |
| `solutionCode` | `string?` | opcional | Solución de referencia. |
| `hints` | `LocalizedText[]` | default `[]` | Pistas progresivas. |
| `tags` | `string[]` | default `[]` | Etiquetas temáticas. |
| `testCases` | `TestCase[]` | mínimo 1 | Casos de evaluación de la lección. |
| `executionLimits` | `ExecutionLimits?` | opcional | Sobrescritura de límites del pack. |

---

## 4b. `UniversalLesson`
Define una lección conceptual agnóstica al lenguaje ubicada en `content/universal/`, con idioma por defecto `es`, campos bilingües listos para `en`, widget interactivo, 3 pistas progresivas y adaptadores para `python`, `javascript` y `rust`.

| Campo | Tipo | Reglas / Default | Descripción |
| --- | --- | --- | --- |
| `id` | `string` | no vacío | Identificador único de la lección universal. |
| `slug` | `string` | `kebab-case` | Slug URL-friendly. |
| `order` | `number` | entero `>= 1` | Posición en la ruta universal. |
| `defaultLocale` | `Locale` | default `"es"` | Idioma por defecto del contenido. |
| `difficulty` | `enum` | `"beginner" \| "intermediate" \| "advanced"` | Nivel de dificultad. |
| `estimatedMinutes` | `number` | entero `1..240` | Duración estimada en minutos. |
| `conceptKey` | `string` | `snake_case` | Clave estable del concepto enseñado. |
| `interactiveWidget` | `enum` | `"utf8_inspector" \| "stepper_visualizer" \| "fill_the_blank" \| "code_ordering"` | Widget interactivo asociado al concepto. |
| `widgetConfig` | `Record<string, unknown>?` | opcional | Datos semilla declarativos para el widget interactivo. |
| `title` | `LocalizedText` | ES/EN | Título de la lección. |
| `summary` | `LocalizedText` | ES/EN | Resumen corto para listados. |
| `explanation` | `LocalizedText` | ES/EN | Explicación conceptual clara en Markdown, sin jerga ni modismos. |
| `instructions` | `LocalizedText` | ES/EN | Consigna del ejercicio con formato exacto de entrada/salida. |
| `hints` | `ProgressiveHint[]` | exactamente 3 (`level`: `1`, `2`, `3`) | Pistas progresivas con texto ES/EN. |
| `tags` | `string[]` | mínimo 1 | Etiquetas temáticas. |
| `testCases` | `TestCase[]` | mínimo 1, IDs únicos | Casos de prueba compartidos entre todos los adaptadores. |
| `adapters` | `{ python, javascript, rust }` | requerido | Adaptadores `UniversalLanguageAdapter` (`language`, `packId`, `starter`, `referenceSolution`, `errorHints`). |
| `executionLimits` | `ExecutionLimits?` | opcional | Sobrescritura opcional de límites de ejecución. |

---

## 5. `ExecutionResult`
Resultado normalizado devuelto por cualquier motor de ejecución.

| Campo | Tipo | Reglas / Default | Descripción |
| --- | --- | --- | --- |
| `status` | `enum` | `"passed" \| "failed" \| "compile_error" \| "runtime_error" \| "timeout" \| "memory_limit" \| "output_limit"` | Estado terminal de la ejecución. |
| `stdout` | `string` | requerido | Salida estándar capturada. |
| `stderr` | `string` | requerido | Salida de error capturada. |
| `exitCode` | `number \| null` | entero o `null` | Código de salida del proceso/runtime. |
| `durationMs` | `number` | `>= 0` | Duración real en milisegundos. |
| `memoryUsedMb` | `number?` | `>= 0`, opcional | Consumo de memoria estimado en MB. |
| `truncated` | `boolean` | default `false` | Indica si la salida fue recortada por `maxOutputBytes`. |
| `testResults` | `TestCaseResult[]` | default `[]` | Detalle de ejecución por `TestCase`. |
| `passedTests` | `number` | entero `>= 0` | Conteo de pruebas aprobadas. |
| `totalTests` | `number` | entero `>= 0` | Conteo total de pruebas evaluadas. |
| `executedAt` | `string` | ISO-8601 datetime | Marca temporal de finalización. |

---

## 6. `TutorRequest`
Payload validado para invocar al futuro tutor IA con contexto pedagógico acotado.

| Campo | Tipo | Reglas / Default | Descripción |
| --- | --- | --- | --- |
| `lessonId` | `string` | no vacío | Lección activa. |
| `packId` | `string` | no vacío | Pack de lenguaje activo. |
| `locale` | `Locale` | `"es" \| "en"` | Idioma en el que debe responder el tutor. |
| `mode` | `enum` | `"hint" \| "explain_error" \| "review_code" \| "concept_question"` | Tipo de asistencia solicitada. |
| `userCode` | `string` | máx. `50000` caracteres | Código actual del estudiante. |
| `userMessage` | `string` | `1..2000` caracteres | Pregunta o solicitud del estudiante. |
| `lastExecution` | `ExecutionResult?` | opcional | Último resultado de ejecución como contexto. |
| `hintLevel` | `number` | entero `1..3`, default `1` | Nivel de especificidad de pista solicitada. |
| `conversationHistory` | `{ role, content }[]` | máx. `20` turnos, default `[]` | Historial acotado de la sesión con el tutor. |

---

## Contratos de almacenamiento local (`src/lib/storage/`)
También definidos en `src/lib/contracts.ts` para validar persistencia en IndexedDB:
- **`UserPreferences`**: `{ locale, theme, fontSize, updatedAt }`
- **`LessonDraft`**: `{ lessonId, packId, code, cursorOffset?, updatedAt }`
- **`LessonProgress`**: `{ lessonId, packId, status, attempts, passedTests, totalTests, completedAt, updatedAt }`
- **`SyncQueueItem`**: `{ id, entityType, entityId, operation, payload, attempts, lastError, createdAt }`
