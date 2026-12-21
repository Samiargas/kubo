# Project Index — CodeLearn PWA

Índice maestro de documentación y estructura del repositorio.

## Documentación (`docs/`)
- [`docs/constitution.md`](./constitution.md): Visión, pilares arquitectónicos y enfoque offline-first.
- [`docs/Agents.md`](./Agents.md): Guía operativa y mapa de arquitectura para agentes.
- [`docs/Rules.md`](./Rules.md): Reglas técnicas del stack, persistencia y verificación obligatoria.
- [`docs/guardrails.md`](./guardrails.md): Límites de seguridad, aislamiento de ejecución y protección de alcance.
- [`docs/Frontend.md`](./Frontend.md): Lineamientos de UI, tokens CSS claro/oscuro, `theme_color` y PWA.
- [`docs/Backend.md`](./Backend.md): Arquitectura local-first con Supabase opcional, esquema SQL/RLS, reglas de mezcla y pasos de activación.
- [`docs/contract.md`](./contract.md): Documentación de contratos Zod + TypeScript (`src/lib/contracts.ts`).
- [`docs/Memory.md`](./Memory.md): Registro cronológico de decisiones y estado por fase.

## Configuración raíz
- `package.json`: Dependencias y scripts (`dev` configurado con `next dev --webpack` y `build` con `next build --webpack` para `@serwist/next` en Next.js 16+, `test` para pruebas unitarias, `validate:content` para validar lecciones universales).
- `tsconfig.json`: TypeScript estricto (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, alias `@/*`, lib `webworker`).
- `next.config.ts`: Integración de `@serwist/next` (`swSrc: "src/app/sw.ts"`, `swDest: "public/sw.js"`, precache de `/offline`) y `agentRules: false` / `experimental.agentUpgrade: false` para no autogenerar `AGENTS.md` duplicando `docs/Agents.md`.
- `postcss.config.mjs`: Integración de Tailwind CSS v4 (`@tailwindcss/postcss`).
- `eslint.config.mjs`: Configuración flat de ESLint con `eslint-config-next`.
- `.env.example`: Plantilla de variables opcionales (Supabase, tutor IA y sandbox remoto).
- `supabase/migrations/001_user_accounts_and_sync.sql`: Esquema SQL reproducible e idempotente (`profiles`, `learning_progress`, `code_drafts`, `tutor_usage`), RLS estricto `auth.uid() = user_id`, triggers `updated_at` y creación automática de perfil.

## Aplicación y PWA (`src/app/` y `public/`)
- `src/app/layout.tsx`: Layout raíz envuelto en `AppPreferencesProvider`, con metadata PWA y `viewport.themeColor` sincronizado para claro y oscuro.
- `src/app/globals.css`: Variables CSS semánticas (`:root`, `[data-theme="dark"]`, `prefers-color-scheme: dark`, `[data-font-size]`), tokens de alto contraste WCAG AA (`--accent-solid`, `--accent-text`, `--status-*-text`), tokens de sintaxis/editor para CodeMirror 6, foco visible y mapeo `@theme inline`.
- `src/app/manifest.ts`: Manifiesto web (`display: "standalone"`, `theme_color`, iconos estándar y `maskable`).
- `src/app/sw.ts`: Service Worker con Serwist (`defaultCache` y fallback de navegación hacia `/offline`).
- `src/app/page.tsx`: Vista **Ruta (`/`)** — portada de aprendizaje con botón «Continuar donde lo dejaste» (desde `IndexedDB`), tarjeta destacada «Empieza aquí: Fundamentos del lenguaje» (`/fundamentals`) y mapa visual ordenado de las 5 lecciones semilla.
- `src/app/fundamentals/page.tsx`: Vista **Fundamentos del lenguaje (`/fundamentals`)** — ruta guiada de 12 módulos paso a paso desde cero hasta bases profesionales (envuelta en `<Suspense>` para `?module=`), con inspector clicable de símbolos/comandos/peticiones, comparador Python/JavaScript/Rust (módulos 1–10) o comando/petición vs. respuesta esperada (módulos 11–12) y enlace directo a `/practice?lang=...&preset=<moduleId>` en módulos de código.
- `src/app/practice/page.tsx`: Vista **Práctica (`/practice`)** — repaso rápido y sandbox libre aislado (envuelto en `<Suspense>` para `?lang=` y `?preset=`) conectado a los 15 packs del registro con su estado real (`local_instant`, `local_on_demand`, `server_sandbox`, `logic_only`), preservando borradores al cargar ejemplos de Fundamentos.
- `src/app/explore/page.tsx`: Vista **Explorar (`/explore`)** — catálogo honesto de lenguajes y conceptos desde `content/packs/` con filtros por disponibilidad, búsqueda, explicaciones en lenguaje sencillo y límites reales.
- `src/app/progress/page.tsx`: Vista **Progreso y ajustes (`/progress`)** — resumen de avance, racha/actividad local de 7 días, controles persistidos en vivo (`ES`/`EN`, tema `Claro`/`Oscuro`/`Sistema` sincronizado con `theme_color`, tamaño de fuente) y respaldo seguro JSON (exportar/importar/reiniciar).
- `src/app/offline/page.tsx` y `src/app/offline/OfflineRetryButton.tsx`: Página de respaldo sin conexión.
- `src/app/learn/[lessonId]/page.tsx`, `loading.tsx` y `not-found.tsx`: Ruta SSG/interactiva del espacio de aprendizaje universal (`/learn/[lessonId]`, resolviendo por `id`, `slug` o número de lección) con *skeleton* de carga y respaldo 404 navegable.
- `src/app/api/execute/route.ts`: Endpoint `/api/execute` con contrato `json_stdio_v1` (delega a `handleJsonStdioV1Execute`; responde con estado claro `runner_unavailable` cuando no hay runner remoto conectado).
- `src/app/api/tutor/route.ts`: Endpoint `POST /api/tutor` validado con `TutorRequestSchema` (Zod), control de límites de entrada, *rate limit* (`429` con `Retry-After`), *timeout* de proveedor, respuesta honesta de respaldo (`mode: "provider_unavailable"`) y registro *best-effort* en `tutor_usage` cuando Supabase y la sesión están activos.
- `src/app/auth/callback/route.ts`: Ruta de confirmación para enlaces mágicos y OAuth (`exchangeCodeForSession` / `verifyOtp`) con redirección segura y respaldo limpio a `/progress?auth=local_only` sin Supabase.
- `public/icons/`: Iconos PNG generados (`icon-192x192.png`, `icon-512x512.png`, `icon-maskable-512x512.png`, `apple-touch-icon.png`).

## Núcleo y capas (`src/lib/`, `src/components/`, `content/`, `scripts/`)
- `src/lib/contracts.ts`: Esquemas Zod y tipos TypeScript (`ExecutionLimits`, `LanguagePack`, `Lesson`, `UniversalLesson`, `TestCase`, `ExecutionResult`, `TutorRequest` y contratos de almacenamiento).
- `src/lib/theme.ts`: Constantes `THEME_COLORS` y sincronización cliente de `data-theme`, `data-font-size` y todos los `<meta name="theme-color">` (estáticos y dinámicos).
- `src/lib/storage/`: Capa IndexedDB con `idb` y `ProgressRepository` desacoplado (`repository.ts`, `db.ts`, `events.ts` para notificaciones de mutación local, `indexeddb-progress-repository.ts`, `memory-progress-repository.ts`, `fundamentals-progress.ts` para progreso de los 12 módulos de fundamentos bajo prefijo `fundamentals::*`, `stats.ts` para estado de lección/continuar/rachas locales y espacio de nombres `sandbox::*`, `backup.ts` para exportación/importación validada con Zod y reinicio seguro, `cloud-sync.ts` con funciones puras de *merge*, adaptador Supabase, migración de invitado y sync offline-first, `__tests__/storage-utils.test.ts`, `__tests__/cloud-sync.test.ts`, `index.ts`).
- `src/lib/auth/`: Configuración segura y opcional de Supabase (`supabase-config.ts` con validación limpia sin errores si faltan variables, `client.ts` singleton navegador, `server.ts` request-scoped SSR, `index.ts`).
- `src/lib/execution/`: Motor extensible de ejecución segura:
  - `pack-schema.ts` y `registry.ts`: Esquemas Zod y registro `LanguagePackRegistry` para los paquetes declarativos con metadatos honestos (`local_instant`, `local_on_demand`, `server_sandbox`, `logic_only`) y límites estrictos por paquete.
  - `guards.ts`: Validación previa de `source_max_kb`, truncamiento seguro UTF-8 de `stdout`/`stderr` con aviso legible y evaluación de `TestCase`.
  - `cache.ts`: Caché LRU/TTL por hash SHA-256 de `{ language_id, version, code, lesson_id }`.
  - `rate-limiter.ts`: Control local de *rate limit* por ventana de 1 minuto (`rate_limit_per_min`) y cuota diaria (`daily_runs_free_tier`).
  - `runners/javascript-worker-runner.ts`: Ejecutor Oleada 1 en Web Worker aislado (`console.log`, bloqueo de red, validación `source_max_kb`, truncamiento y terminación de bucles infinitos con `worker.terminate()` al superar `timeout_ms`).
  - `runners/html-css-preview.ts`: Utilidad de vista previa segura para `<iframe sandbox="allow-scripts">` (sin `allow-same-origin`) con CSP sin red.
  - `runners/python-pyodide-runner.ts`: Ejecutor real Oleada 2 en Web Worker dedicado para Pyodide (`local_on_demand`, ~14 MB) con carga diferida solo al pulsar Ejecutar, caché en Cache API para uso offline posterior, progreso de descarga/inicialización, soporte `stdin`/`stdout`/`stderr`, validación `source_max_kb`, truncamiento UTF-8, bloqueo de red tras `loadPyodide` y terminación de bucles infinitos con `worker.terminate()`.
  - `runners/sql-wasm-runner.ts`: Interfaz preparada para SQLite/WASM en memoria y política de sandbox SQL.
  - `runners/logic-only-runner.ts`: Adaptador honesto para paquetes `logic_only`.
  - `remote-sandbox.ts`: Contrato `json_stdio_v1`, manejador `/api/execute` y `RemoteSandboxRunner` para `rust`, `go`, `c`, `cpp`, `java`, `csharp`, `kotlin`, `swift`, `php` y `ruby`.
  - `engine.ts`, `types.ts` e `index.ts`: Orquestador `ExecutionEngine` y exportaciones públicas (mantiene compatibilidad con `CodeRunner`).
  - `__tests__/execution-engine.test.ts`: Pruebas unitarias de timeout/terminación (JavaScript y Pyodide), truncamiento UTF-8, caché por hash, rate limit, registro, carga diferida/progreso/offline de Pyodide, validación de los `testCases` de las 5 lecciones universales en Python y contratos diferidos.
- `src/lib/content/universal-lessons.ts`: Cargador validado con `UniversalLessonSchema` de las lecciones universales (`getAllUniversalLessons`, `getUniversalLessonById`, `getAdjacentUniversalLessons`, `getUniversalLessonStaticParams`).
- `src/lib/content/language-catalog.ts`: Metadatos bilingües en lenguaje sencillo (`whatItIsFor`, `idealFor`, `sandboxStarter`) para los 15 packs de `content/packs/`, etiquetas de filtro de disponibilidad (`AVAILABILITY_FILTER_LABELS`) y etiquetas de widgets interactivos (`getWidgetBadgeLabel`).
- `src/lib/workspace/`: Helpers del espacio de práctica:
  - `error-hints.ts`: Traductor local de errores que evalúa los `errorHints` de cada adaptador (`stderr`, `stdout`, `code`) y reglas genéricas ES/EN para JavaScript y Python.
  - `lesson-runner.ts`: Orquestador cliente `executeUniversalLesson` (y helper `getWorkspacePyodideRunner`) que valida `source_max_kb`, evalúa cada `TestCase` real de JavaScript (`local_instant`) y Python (`local_on_demand` con carga diferida de Pyodide y progreso en vivo) en Web Workers aislados con caché SHA-256 y 1 crédito de *rate limit* por corrida, y delega honestamente Rust (`server_sandbox`).
- `src/lib/ai/`: Tutor socrático con guardrails y costo controlado:
  - `types.ts`: Contratos de respuesta (`TutorResponse`, `TutorDeliveryMode`: `ai_provider` | `provider_unavailable` | `offline_fallback`, `TutorQuotaInfo`, `TutorClient`, `TutorClientError`).
  - `limits.ts`: Límites de longitud/tokens (`DEFAULT_TUTOR_LIMITS`), recorte seguro de código/historial y *rate limiter* deslizante por minuto y cuota diaria gratuita (`TutorRateLimiter`).
  - `prompt-builder.ts`: Constructor del prompt del sistema socrático (ES claro sin jerga innecesaria + EN) que prohíbe dar la solución completa, guía con una pregunta o pista breve a la vez y se apoya en el código actual, el error real y el concepto de la lección (`violatesSocraticNoSolutionGuard`).
  - `fallback.ts`: Generador local honesto basado en las pistas progresivas de la lección y `errorHints` sin revelar `referenceSolution`.
  - `provider.ts`: Adaptador de proveedor en servidor (`TUTOR_API_KEY`/`OPENAI_API_KEY` OpenAI-compatible o `GEMINI_API_KEY`, sin exponer llaves al navegador) con `AbortController` y tope `max_tokens`.
  - `service.ts`: Orquestador de servidor `handleTutorRequest` para `POST /api/tutor`.
  - `client.ts` e `index.ts`: Cliente navegador `createBrowserTutorClient` con *rate limit* local, detección offline (`mode: "offline_fallback"`) y exportaciones públicas.
  - `__tests__/tutor.test.ts`: Pruebas unitarias de validación `TutorRequest`, prompt socrático, *fallback* sin API key/offline, límites de entrada, *rate limit* y *timeout*.
- `src/content/`: Guía estructurada **Fundamentos del lenguaje** validada con Zod (compatible con navegador, servidor y `node --test`):
  - `fundamentals-guide.ts`: Esquemas Zod (`FundamentalsGuideSchema`, `FundamentalsModuleSchema`, `FundamentalsComparatorSchema`, etc.), 12 módulos bilingües (`es`/`en`) ordenados desde cero hasta bases profesionales (`symbols-map` hasta `frontend-backend-api-db`), tokens clicables, comparador Python/JavaScript/Rust en módulos 1–10, comparador práctico comando/petición vs. respuesta esperada en módulos 11–12 y presets ejecutables de Python/JavaScript en módulos 1–10 (`getAllFundamentalsModules`, `getFundamentalsModuleById`, `getFundamentalsSandboxPreset`).
  - `__tests__/fundamentals-guide.test.ts`: Pruebas unitarias del esquema Zod (casos válidos y negativos, incluyendo unión discriminada y presets obligatorios en módulos de código), cobertura de módulos 1, 10, 11 y 12, resolución segura de presets y helpers de progreso/respaldo/reinicio de fundamentos.
- `src/components/shell/`: Shell común y preferencias globales:
  - `AppPreferencesProvider.tsx`: Contexto global que hidrata y persiste preferencias en `IndexedDB`, sincroniza tema/`theme_color`/idioma/tamaño de fuente en el DOM y detecta el estado real `online`/`offline` del navegador con `useSyncExternalStore`.
  - `AuthSyncProvider.tsx`: Contexto global opcional de sesión Supabase y sincronización en segundo plano (`local_mode`, `syncing`, `synced`, `pending_connection`, `error`) con migración automática de invitado al primer login y reintento automático al dispararse `online`.
  - `OfflineBanner.tsx`: Aviso discreto accesible (`role="status"`) cuando el navegador pierde conexión.
  - `AppShell.tsx` e `index.ts`: Barra superior de escritorio (`DESKTOP_NAV_ITEMS`: `Ruta`, `Fundamentos`, `Práctica`, `Explorar`, `Progreso` + indicador discreto de sesión/sync + controles rápidos de tema e idioma), navegación inferior fija móvil limpia de 4 rutas (`MAIN_NAV_ITEMS`) desde 360 px y enlace de salto por teclado.
- `src/components/views/`: Las vistas principales conectadas:
  - `LearningPathView.tsx`: Portada de **Ruta (`/`)** con progreso, CTA «Continuar donde lo dejaste», tarjeta destacada «Empieza aquí: Fundamentos del lenguaje» (`X/12 módulos`) y mapa visual de las 5 lecciones semilla.
  - `FundamentalsView.tsx`: Vista interactiva de **Fundamentos del lenguaje (`/fundamentals`)** con stepper de 12 módulos (sidebar en escritorio y selector compacto en móvil 360 px), progreso en `IndexedDB`, inspector clicable de símbolos/comandos/peticiones (qué es, para qué sirve, ejemplo corto y error más común), comparador multi-lenguaje Python/JavaScript/Rust (módulos 1–10, pestañas y vista paralela), comparador práctico comando/petición vs. respuesta esperada (módulos 11–12) y CTA «Probar este ejemplo» hacia `/practice?lang=...&preset=<moduleId>` en módulos de código.
  - `PracticeView.tsx`: **Práctica (`/practice`)** con repaso rápido, selector de los 15 lenguajes con estado honesto, carga segura de presets `?lang=...&preset=<moduleId>` sin sobrescribir borradores `sandbox::<lang>`, ejecución real bajo demanda de Python (Pyodide) con progreso y aviso offline, CodeMirror 6 y vista previa aislada `iframe sandbox="allow-scripts"`.
  - `ExploreView.tsx`: **Explorar (`/explore`)** con búsqueda, filtros por disponibilidad (`Listo en tu navegador`, `Carga bajo demanda`, `Sandbox remoto`, `Solo lógica`), explicación sencilla, límites aplicados y conceptos universales.
  - `AccountSyncCard.tsx`: Tarjeta de **Cuenta y sincronización** para `/progress#account-sync` con estado visible (`Modo local`, `Sincronizado`, `Pendiente de conexión`), correo/contraseña, enlace mágico, botones preparados para Google/GitHub, «Sincronizar ahora» y «Cerrar sesión».
  - `ProgressSettingsView.tsx` e `index.ts`: **Progreso y ajustes (`/progress`)** con tarjeta de cuenta/sync, KPIs locales, calendario de últimos 7 días, desglose por lección y por módulo de **Fundamentos del lenguaje (`X/12`)**, controles en vivo de idioma/tema/fuente, exportación/importación JSON validada con Zod y reinicio en 2 pasos.
- `src/components/workspace/`: Componentes del espacio de aprendizaje adaptativo (`/learn/[lessonId]`):
  - `LessonWorkspace.tsx`: Contenedor principal adaptativo conectado a `useAppPreferences()`, `OfflineBanner` y al estado de carga diferida de Pyodide vía `useSyncExternalStore` (*split-pane* redimensionable en escritorio/tablet horizontal con enlaces rápidos a las 4 vistas y pestañas `Lección` | `Tutor socrático`; pestañas `Aprender` | `Código` | `Salida` | `Tutor` en móvil desde 360 px; ejecución real de JavaScript y Python con validación de `testCases` y sincronización de borradores y progreso en `IndexedDB`).
  - `LessonPanel.tsx` y `MarkdownContent.tsx`: Panel de explicación conceptual, widget diferido, instrucciones del reto y navegación entre lecciones.
  - `Utf8InspectorWidget.tsx` y `LessonInteractiveWidget.tsx`: Widget interactivo real `utf8_inspector` (decimal, `U+...`, bytes hexadecimales/binarios UTF-8, longitud en bytes, detección de ASCII de 7 bits y secuencias combinadas) más widgets interactivos para `stepper_visualizer`, `fill_the_blank` y `code_ordering`.
  - `CodeEditor.tsx`: Editor CodeMirror 6 (`@uiw/react-codemirror`) conectado a variables CSS claro/oscuro, tamaño de fuente configurable (`sm`/`md`/`lg`/`xl`), resaltado para `javascript`, `python` y `rust` más modo limpio para los demás lenguajes del registro, numeración de líneas e inserción imperativa/deshacer.
  - `LanguageSelector.tsx`: Selector comparativo `javascript` / `python` / `rust` con etiquetas honestas de ejecución local, descarga bajo demanda/progreso/listo/offline para Pyodide y alternador de solución de referencia.
  - `OutputPanel.tsx`: Panel de pruebas con estados claros, barra de progreso de carga de Pyodide, traductor local de errores (`errorHints`), consola con `stdin` personalizado y vista previa.
  - `HintsPanel.tsx`: Desbloqueo manual y secuencial de las 3 pistas progresivas.
  - `TutorPanel.tsx`: Panel del tutor socrático integrado en `/learn/[lessonId]` con botones rápidos («¿Qué dice este error?», «Dame una pregunta guía», «Revisa mi lógica»), selector de nivel de guía (1–3), aviso claro de privacidad de envío explícito, estado honesto en modo local/sin API key y accesibilidad WCAG AA ligada a tokens CSS claro/oscuro.
  - `MobileSymbolBar.tsx` y `MobileBottomNav.tsx`: Barra fija de símbolos rápidos sobre el teclado (`( )`, `{ }`, `[ ]`, `< >`, `=`, `:`, `;`, `"`, `'`, `_`, `Tab`, `Deshacer`) y navegación inferior fija móvil con `<Link>` reales hacia `Ruta` (`/`), `Práctica` (`/practice`), `Explorar` (`/explore`) y `Progreso` (`/progress`).
  - `WorkspaceSkeletons.tsx` e `index.ts`: *Skeletons* accesibles para cargas diferidas y exportaciones públicas.
- `content/universal/`: 5 lecciones semilla universales bilingües (ES por defecto con campos listos para EN, 3 pistas progresivas, `testCases` y adaptadores `python`, `javascript` y `rust`):
  - `01-texto-en-computadoras.json` (`utf8_inspector`): ASCII de 7 bits (`,`), Unicode/UTF-8 (`Ñ`, `😀`) y secuencias combinadas (ZWJ, tonos de piel, banderas).
  - `02-variables-y-tipos-de-datos.json` (`stepper_visualizer`): Variables, tipos básicos y conversión explícita.
  - `03-condicionales-y-logica-booleana.json` (`fill_the_blank`): Condicionales, comparaciones y operadores lógicos.
  - `04-bucles-e-iteracion.json` (`stepper_visualizer`): Bucles, acumuladores y casos límite.
  - `05-funciones-y-descomposicion.json` (`code_ordering`): Descomposición modular, parámetros y retorno.
- `content/packs/`: Esquema JSON (`language_pack.schema.json`) y 15 paquetes declarativos (`javascript` y `html_css` en `local_instant`; `python` con `ready_for_execution: true` Oleada 2 y `sql` en `local_on_demand`; `logic_foundations` en `logic_only`; y 10 lenguajes `server_sandbox`).
- `scripts/generate-icons.mjs`: Script generador determinista de iconos PNG estándar y `maskable`.
- `scripts/validate-content.ts`: Validador de `content/universal/` contra `UniversalLessonSchema` (Zod), ejecutor de las `referenceSolution` de JavaScript contra todos sus `testCases` vía `JavaScriptWorkerRunner` y validador de `src/content/fundamentals-guide.ts` contra `FundamentalsGuideSchema` (`npm run validate:content`).
