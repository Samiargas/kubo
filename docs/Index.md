# Project Index — CodeLearn PWA

Índice maestro de documentación y estructura del repositorio.

## Documentación (`docs/`)
- [`docs/constitution.md`](./constitution.md): Visión, pilares arquitectónicos y enfoque offline-first.
- [`docs/Agents.md`](./Agents.md): Guía operativa y mapa de arquitectura para agentes.
- [`docs/Rules.md`](./Rules.md): Reglas técnicas del stack, persistencia y verificación obligatoria.
- [`docs/guardrails.md`](./guardrails.md): Límites de seguridad, aislamiento de ejecución y protección de alcance.
- [`docs/Frontend.md`](./Frontend.md): Lineamientos de UI, tokens CSS claro/oscuro, `theme_color` y PWA.
- [`docs/contract.md`](./contract.md): Documentación de contratos Zod + TypeScript (`src/lib/contracts.ts`).
- [`docs/Memory.md`](./Memory.md): Registro cronológico de decisiones y estado por fase.

## Configuración raíz
- `package.json`: Dependencias y scripts (`dev` configurado con `next dev --webpack` y `build` con `next build --webpack` para `@serwist/next` en Next.js 16+, `test` para pruebas unitarias, `validate:content` para validar lecciones universales).
- `tsconfig.json`: TypeScript estricto (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, alias `@/*`, lib `webworker`).
- `next.config.ts`: Integración de `@serwist/next` (`swSrc: "src/app/sw.ts"`, `swDest: "public/sw.js"`, precache de `/offline`) y `agentRules: false` / `experimental.agentUpgrade: false` para no autogenerar `AGENTS.md` duplicando `docs/Agents.md`.
- `postcss.config.mjs`: Integración de Tailwind CSS v4 (`@tailwindcss/postcss`).
- `eslint.config.mjs`: Configuración flat de ESLint con `eslint-config-next`.

## Aplicación y PWA (`src/app/` y `public/`)
- `src/app/layout.tsx`: Layout raíz con metadata PWA y `viewport.themeColor` sincronizado para claro y oscuro.
- `src/app/globals.css`: Variables CSS semánticas (`:root`, `[data-theme="dark"]`, `prefers-color-scheme: dark`, `[data-font-size]`), tokens de sintaxis/editor para CodeMirror 6, foco visible WCAG AA y mapeo `@theme inline`.
- `src/app/manifest.ts`: Manifiesto web (`display: "standalone"`, `theme_color`, iconos estándar y `maskable`).
- `src/app/sw.ts`: Service Worker con Serwist (`defaultCache` y fallback de navegación hacia `/offline`).
- `src/app/page.tsx`: Pantalla base de confirmación del entorno.
- `src/app/offline/page.tsx` y `src/app/offline/OfflineRetryButton.tsx`: Página de respaldo sin conexión.
- `src/app/learn/[lessonId]/page.tsx`, `loading.tsx` y `not-found.tsx`: Ruta SSG/interactiva del espacio de aprendizaje universal (`/learn/[lessonId]`, resolviendo por `id`, `slug` o número de lección) con *skeleton* de carga y respaldo 404 navegable.
- `src/app/api/execute/route.ts`: Endpoint `/api/execute` con contrato `json_stdio_v1` (delega a `handleJsonStdioV1Execute`; responde con estado claro `runner_unavailable` cuando no hay runner remoto conectado).
- `src/app/api/tutor/route.ts`: Endpoint `POST /api/tutor` validado con `TutorRequestSchema` (Zod), control de límites de entrada, *rate limit* (`429` con `Retry-After`), *timeout* de proveedor y respuesta honesta de respaldo (`mode: "provider_unavailable"`) cuando no hay API key configurada o el proveedor falla.
- `public/icons/`: Iconos PNG generados (`icon-192x192.png`, `icon-512x512.png`, `icon-maskable-512x512.png`, `apple-touch-icon.png`).

## Núcleo y capas (`src/lib/`, `src/components/`, `content/`, `scripts/`)
- `src/lib/contracts.ts`: Esquemas Zod y tipos TypeScript (`ExecutionLimits`, `LanguagePack`, `Lesson`, `UniversalLesson`, `TestCase`, `ExecutionResult`, `TutorRequest` y contratos de almacenamiento).
- `src/lib/theme.ts`: Constantes `THEME_COLORS` y sincronización cliente de `data-theme`, `data-font-size` y `<meta name="theme-color">`.
- `src/lib/storage/`: Capa IndexedDB con `idb` y `ProgressRepository` desacoplado (`repository.ts`, `db.ts`, `indexeddb-progress-repository.ts`, `memory-progress-repository.ts`, `index.ts`).
- `src/lib/execution/`: Motor extensible de ejecución segura:
  - `pack-schema.ts` y `registry.ts`: Esquemas Zod y registro `LanguagePackRegistry` para los paquetes declarativos con metadatos honestos (`local_instant`, `local_on_demand`, `server_sandbox`, `logic_only`) y límites estrictos por paquete.
  - `guards.ts`: Validación previa de `source_max_kb`, truncamiento seguro UTF-8 de `stdout`/`stderr` con aviso legible y evaluación de `TestCase`.
  - `cache.ts`: Caché LRU/TTL por hash SHA-256 de `{ language_id, version, code, lesson_id }`.
  - `rate-limiter.ts`: Control local de *rate limit* por ventana de 1 minuto (`rate_limit_per_min`) y cuota diaria (`daily_runs_free_tier`).
  - `runners/javascript-worker-runner.ts`: Ejecutor Oleada 1 en Web Worker aislado (`console.log`, bloqueo de red, validación `source_max_kb`, truncamiento y terminación de bucles infinitos con `worker.terminate()` al superar `timeout_ms`).
  - `runners/html-css-preview.ts`: Utilidad de vista previa segura para `<iframe sandbox="allow-scripts">` (sin `allow-same-origin`) con CSP sin red.
  - `runners/python-pyodide-runner.ts`: Interfaz con carga diferida/honesta para Pyodide (~14 MB, consentimiento y progreso).
  - `runners/sql-wasm-runner.ts`: Interfaz preparada para SQLite/WASM en memoria y política de sandbox SQL.
  - `runners/logic-only-runner.ts`: Adaptador honesto para paquetes `logic_only`.
  - `remote-sandbox.ts`: Contrato `json_stdio_v1`, manejador `/api/execute` y `RemoteSandboxRunner` para `rust`, `go`, `c`, `cpp`, `java`, `csharp`, `kotlin`, `swift`, `php` y `ruby`.
  - `engine.ts`, `types.ts` e `index.ts`: Orquestador `ExecutionEngine` y exportaciones públicas (mantiene compatibilidad con `CodeRunner`).
  - `__tests__/execution-engine.test.ts`: Pruebas unitarias de timeout/terminación, truncamiento, caché por hash, rate limit, registro y contratos diferidos.
- `src/lib/content/universal-lessons.ts`: Cargador validado con `UniversalLessonSchema` de las lecciones universales (`getAllUniversalLessons`, `getUniversalLessonById`, `getAdjacentUniversalLessons`, `getUniversalLessonStaticParams`).
- `src/lib/workspace/`: Helpers del espacio de práctica:
  - `error-hints.ts`: Traductor local de errores que evalúa los `errorHints` de cada adaptador (`stderr`, `stdout`, `code`) y reglas genéricas ES/EN.
  - `lesson-runner.ts`: Orquestador cliente `executeUniversalLesson` que evalúa cada `TestCase` de JavaScript en Web Worker aislado (con caché SHA-256 y 1 crédito de *rate limit* por corrida) y delega honestamente Python (`local_on_demand`) y Rust (`server_sandbox`).
- `src/lib/ai/`: Tutor socrático con guardrails y costo controlado:
  - `types.ts`: Contratos de respuesta (`TutorResponse`, `TutorDeliveryMode`: `ai_provider` | `provider_unavailable` | `offline_fallback`, `TutorQuotaInfo`, `TutorClient`, `TutorClientError`).
  - `limits.ts`: Límites de longitud/tokens (`DEFAULT_TUTOR_LIMITS`), recorte seguro de código/historial y *rate limiter* deslizante por minuto y cuota diaria gratuita (`TutorRateLimiter`).
  - `prompt-builder.ts`: Constructor del prompt del sistema socrático (ES claro sin jerga innecesaria + EN) que prohíbe dar la solución completa, guía con una pregunta o pista breve a la vez y se apoya en el código actual, el error real y el concepto de la lección (`violatesSocraticNoSolutionGuard`).
  - `fallback.ts`: Generador local honesto basado en las pistas progresivas de la lección y `errorHints` sin revelar `referenceSolution`.
  - `provider.ts`: Adaptador de proveedor en servidor (`TUTOR_API_KEY`/`OPENAI_API_KEY` OpenAI-compatible o `GEMINI_API_KEY`, sin exponer llaves al navegador) con `AbortController` y tope `max_tokens`.
  - `service.ts`: Orquestador de servidor `handleTutorRequest` para `POST /api/tutor`.
  - `client.ts` e `index.ts`: Cliente navegador `createBrowserTutorClient` con *rate limit* local, detección offline (`mode: "offline_fallback"`) y exportaciones públicas.
  - `__tests__/tutor.test.ts`: Pruebas unitarias de validación `TutorRequest`, prompt socrático, *fallback* sin API key/offline, límites de entrada, *rate limit* y *timeout*.
- `src/components/workspace/`: Componentes del espacio de aprendizaje adaptativo (`/learn/[lessonId]`):
  - `LessonWorkspace.tsx`: Contenedor principal adaptativo (*split-pane* redimensionable en escritorio/tablet horizontal con pestañas `Lección` | `Tutor socrático` en el panel izquierdo y separadores accesibles por teclado; pestañas `Aprender` | `Código` | `Salida` | `Tutor` en móvil desde 360 px; sincronización de preferencias, borradores y progreso en `IndexedDB`).
  - `LessonPanel.tsx` y `MarkdownContent.tsx`: Panel de explicación conceptual, widget diferido, instrucciones del reto y navegación entre lecciones.
  - `Utf8InspectorWidget.tsx` y `LessonInteractiveWidget.tsx`: Widget interactivo real `utf8_inspector` (decimal, `U+...`, bytes hexadecimales/binarios UTF-8, longitud en bytes, detección de ASCII de 7 bits y secuencias combinadas) más widgets interactivos para `stepper_visualizer`, `fill_the_blank` y `code_ordering`.
  - `CodeEditor.tsx`: Editor CodeMirror 6 (`@uiw/react-codemirror`) conectado a variables CSS claro/oscuro, tamaño de fuente configurable (`sm`/`md`/`lg`/`xl`), resaltado para `javascript`, `python` y `rust`, numeración de líneas e inserción imperativa/deshacer.
  - `LanguageSelector.tsx`: Selector comparativo `javascript` / `python` / `rust` con etiquetas honestas de ejecución local vs lectura/servidor y alternador de solución de referencia.
  - `OutputPanel.tsx`: Panel de pruebas con estados claros, traductor local de errores (`errorHints`), consola con `stdin` personalizado y vista previa.
  - `HintsPanel.tsx`: Desbloqueo manual y secuencial de las 3 pistas progresivas.
  - `TutorPanel.tsx`: Panel del tutor socrático integrado en `/learn/[lessonId]` con botones rápidos («¿Qué dice este error?», «Dame una pregunta guía», «Revisa mi lógica»), selector de nivel de guía (1–3), aviso claro de privacidad de envío explícito, estado honesto en modo local/sin API key y accesibilidad WCAG AA ligada a tokens CSS claro/oscuro.
  - `MobileSymbolBar.tsx` y `MobileBottomNav.tsx`: Barra fija de símbolos rápidos sobre el teclado (`( )`, `{ }`, `[ ]`, `< >`, `=`, `:`, `;`, `"`, `'`, `_`, `Tab`, `Deshacer`) y navegación inferior fija móvil (`Ruta`, `Práctica`, `Explorar`, `Progreso`).
  - `WorkspaceSkeletons.tsx` e `index.ts`: *Skeletons* accesibles para cargas diferidas y exportaciones públicas.
- `content/universal/`: 5 lecciones semilla universales bilingües (ES por defecto con campos listos para EN, 3 pistas progresivas, `testCases` y adaptadores `python`, `javascript` y `rust`):
  - `01-texto-en-computadoras.json` (`utf8_inspector`): ASCII de 7 bits (`,`), Unicode/UTF-8 (`Ñ`, `😀`) y secuencias combinadas (ZWJ, tonos de piel, banderas).
  - `02-variables-y-tipos-de-datos.json` (`stepper_visualizer`): Variables, tipos básicos y conversión explícita.
  - `03-condicionales-y-logica-booleana.json` (`fill_the_blank`): Condicionales, comparaciones y operadores lógicos.
  - `04-bucles-e-iteracion.json` (`stepper_visualizer`): Bucles, acumuladores y casos límite.
  - `05-funciones-y-descomposicion.json` (`code_ordering`): Descomposición modular, parámetros y retorno.
- `content/packs/`: Esquema JSON (`language_pack.schema.json`) y 15 paquetes declarativos (`javascript`, `html_css`, `logic_foundations`, `python`, `sql`, `rust`, `go`, `c`, `cpp`, `java`, `csharp`, `kotlin`, `swift`, `php`, `ruby`).
- `scripts/generate-icons.mjs`: Script generador determinista de iconos PNG estándar y `maskable`.
- `scripts/validate-content.ts`: Validador de `content/universal/` contra `UniversalLessonSchema` (Zod) y ejecutor de las `referenceSolution` de JavaScript contra todos sus `testCases` vía `JavaScriptWorkerRunner` (`npm run validate:content`).
