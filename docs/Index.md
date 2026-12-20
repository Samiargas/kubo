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
- `package.json`: Dependencias y scripts (`build` configurado con `next build --webpack` para `@serwist/next` en Next.js 16+, `validate:content` para validar lecciones universales).
- `tsconfig.json`: TypeScript estricto (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, alias `@/*`, lib `webworker`).
- `next.config.ts`: Integración de `@serwist/next` (`swSrc: "src/app/sw.ts"`, `swDest: "public/sw.js"`, precache de `/offline`).
- `postcss.config.mjs`: Integración de Tailwind CSS v4 (`@tailwindcss/postcss`).
- `eslint.config.mjs`: Configuración flat de ESLint con `eslint-config-next`.

## Aplicación y PWA (`src/app/` y `public/`)
- `src/app/layout.tsx`: Layout raíz con metadata PWA y `viewport.themeColor` sincronizado para claro y oscuro.
- `src/app/globals.css`: Variables CSS semánticas (`:root`, `[data-theme="dark"]`, `prefers-color-scheme: dark`, `[data-font-size]`) y mapeo `@theme inline`.
- `src/app/manifest.ts`: Manifiesto web (`display: "standalone"`, `theme_color`, iconos estándar y `maskable`).
- `src/app/sw.ts`: Service Worker con Serwist (`defaultCache` y fallback de navegación hacia `/offline`).
- `src/app/page.tsx`: Pantalla base de confirmación del entorno (sin vistas de lecciones ni tutor).
- `src/app/offline/page.tsx` y `src/app/offline/OfflineRetryButton.tsx`: Página de respaldo sin conexión.
- `src/app/api/execute/route.ts`: Endpoint `/api/execute` con contrato `json_stdio_v1` (delega a `handleJsonStdioV1Execute`; responde con estado claro `runner_unavailable` cuando no hay runner remoto conectado).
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
- `src/lib/ai/index.ts`: Carpeta base y contrato `TutorClient` reservado para fases futuras.
- `src/components/workspace/index.ts`: Carpeta base reservada para componentes del espacio de aprendizaje.
- `content/universal/`: 5 lecciones semilla universales bilingües (ES por defecto con campos listos para EN, 3 pistas progresivas, `testCases` y adaptadores `python`, `javascript` y `rust`):
  - `01-texto-en-computadoras.json` (`utf8_inspector`): ASCII de 7 bits (`,`), Unicode/UTF-8 (`Ñ`, `😀`) y secuencias combinadas (ZWJ, tonos de piel, banderas).
  - `02-variables-y-tipos-de-datos.json` (`stepper_visualizer`): Variables, tipos básicos y conversión explícita.
  - `03-condicionales-y-logica-booleana.json` (`fill_the_blank`): Condicionales, comparaciones y operadores lógicos.
  - `04-bucles-e-iteracion.json` (`stepper_visualizer`): Bucles, acumuladores y casos límite.
  - `05-funciones-y-descomposicion.json` (`code_ordering`): Descomposición modular, parámetros y retorno.
- `content/packs/`: Esquema JSON (`language_pack.schema.json`) y 15 paquetes declarativos (`javascript`, `html_css`, `logic_foundations`, `python`, `sql`, `rust`, `go`, `c`, `cpp`, `java`, `csharp`, `kotlin`, `swift`, `php`, `ruby`).
- `scripts/generate-icons.mjs`: Script generador determinista de iconos PNG estándar y `maskable`.
- `scripts/validate-content.ts`: Validador de `content/universal/` contra `UniversalLessonSchema` (Zod) y ejecutor de las `referenceSolution` de JavaScript contra todos sus `testCases` vía `JavaScriptWorkerRunner` (`npm run validate:content`).
