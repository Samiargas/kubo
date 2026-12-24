# Project Index — Kubo (`codelearn-pwa`)

Índice maestro de documentación y estructura del repositorio de **Kubo — Código que encaja.**

## Documentación (`docs/`)
- [`docs/constitution.md`](./constitution.md): Visión, público objetivo y pilares no negociables offline-first.
- [`docs/Agents.md`](./Agents.md): Roles ECC (`planner`, `code-reviewer`, `database-reviewer`, `security-reviewer`, `doc-updater`) y guía operativa.
- [`docs/Rules.md`](./Rules.md): Reglas técnicas del stack, persistencia, calidad de código y verificación obligatoria.
- [`docs/guardrails.md`](./guardrails.md): Límites de seguridad ECC / AgentShield, aislamiento de ejecución, CSP y `Permissions-Policy`.
- [`docs/Design.md`](./Design.md): Estándar visual UI/UX e identidad de marca de Kubo (paleta teal/menta, modo claro/oscuro, logo 3D).
- [`docs/Frontend.md`](./Frontend.md): Rutas, componentes reutilizables, tokens de tema, voz/TTS y navegación 5 rutas.
- [`docs/Backend.md`](./Backend.md): Arquitectura local-first con Supabase opcional, migraciones SQL/RLS (`001` y `002`), mezcla y servicios.
- [`docs/API.md`](./API.md): Endpoints (`/api/tutor`, `/api/tts`, `/api/execute`, `/auth/callback`) y RPC `consume_tutor_usage`.
- [`docs/SDD.md`](./SDD.md): Diseño del sistema, flujos de datos e integraciones externas.
- [`docs/MCP.md`](./MCP.md): Servidores MCP de apoyo para desarrollo y verificación.
- [`docs/contract.md`](./contract.md): Contratos Zod + TypeScript (`src/lib/contracts.ts`).
- [`docs/Memory.md`](./Memory.md): Registro cronológico de decisiones y estado por fase.

## Configuración raíz
- `package.json`: Dependencias (`next@16.5.3`, `react@19.3.1`, `tailwindcss@4.3.5`, `zod@4.6.7`, `idb@8.0.4`, `@serwist/next@9.6.0`, `@supabase/ssr`, `@supabase/supabase-js`, `node-edge-tts`, `@uiw/react-codemirror`, `lucide-react`) y scripts (`dev`, `build` con `--webpack`, `lint`, `typecheck`, `test`, `validate:content`).
- `tsconfig.json`: TypeScript estricto (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, alias `@/*`, lib `webworker`).
- `next.config.ts`: `@serwist/next` (`swSrc: "src/app/sw.ts"`, `swDest: "public/sw.js"`, precache `/offline`), `serverExternalPackages: ["node-edge-tts", "ws"]`, cabeceras de seguridad (CSP, `X-Frame-Options: DENY`, HSTS, `Permissions-Policy: camera=(), microphone=(self), geolocation=()`).
- `postcss.config.mjs` y `eslint.config.mjs`: Tailwind CSS v4 y ESLint flat (`eslint-config-next`).
- `.env.example`: Plantilla de variables opcionales (Supabase, Tutor IA, Sandbox remoto y `NEXT_PUBLIC_AGENTE_URL`).
- `supabase/migrations/001_user_accounts_and_sync.sql`: Tablas (`profiles`, `learning_progress`, `code_drafts`, `tutor_usage`), RLS `auth.uid() = user_id` y triggers.
- `supabase/migrations/002_tutor_usage_rpc.sql`: Endurecimiento de `tutor_usage` (solo `SELECT` para `authenticated`) y función RPC atómica `public.consume_tutor_usage(...)`.

## Aplicación y PWA (`src/app/` y `public/`)
- `src/app/layout.tsx`: Layout raíz envuelto en `AppPreferencesProvider` y `AuthSyncProvider`, metadata de **Kubo** y `viewport.themeColor` sincronizado.
- `src/app/globals.css`: Variables CSS semánticas claro/oscuro (`#f5f9f6`/`#0f766e` y `#0b1412`/`#2dd4bf`), contraste WCAG AA/AAA, bordes táctiles 3D, tokens CodeMirror 6 y `[data-font-size]`.
- `src/app/manifest.ts` y `src/app/sw.ts`: Manifiesto PWA de **Kubo** (`standalone`) y Service Worker Serwist con fallback `/offline`.
- `src/app/page.tsx`: **Ruta (`/`)** — portada con `KuboLogoFull`, CTA «Continuar donde lo dejaste», tarjeta destacada de Fundamentos (`X/38`) y mapa de las 5 lecciones semilla.
- `src/app/fundamentals/page.tsx`: **Fundamentos del lenguaje (`/fundamentals`)** — ruta de 38 módulos (bloques 0–9) + glosario de 60 términos, inspector clicable, laboratorio interactivo, tutor IA + Mi Agente y narración en voz alta.
- `src/app/practice/page.tsx`: **Práctica (`/practice`)** — repaso rápido y sandbox libre de los 15 packs con `?lang=` y `?preset=`.
- `src/app/explore/page.tsx`: **Explorar (`/explore`)** — catálogo honesto de lenguajes y conceptos.
- `src/app/progress/page.tsx`: **Progreso y ajustes (`/progress`)** — KPIs, racha de 7 días, cuenta/sync Supabase (con recuperación/cambio de contraseña y visibilidad de contraseña), preferencias en vivo y respaldo JSON.
- `src/app/learn/[lessonId]/page.tsx`, `loading.tsx`, `not-found.tsx`: Espacio interactivo universal de lección con *skeleton* y respaldo 404.
- `src/app/offline/page.tsx` y `OfflineRetryButton.tsx`: Respaldo sin conexión.
- `src/app/api/tutor/route.ts`: `POST /api/tutor` (Zod, cuota atómica RPC `consume_tutor_usage`, *rate limit*, respaldo local honesto).
- `src/app/api/tts/route.ts`: `POST /api/tts` (`node-edge-tts`, validación mismo origen, Zod, `audio/mpeg`, *rate limit* autenticado/invitado).
- `src/app/api/execute/route.ts`: `POST /api/execute` (`json_stdio_v1`, *rate limit* 20/min, sesión requerida si hay runner remoto + Supabase).
- `src/app/auth/callback/route.ts`: Confirmación PKCE / OTP de Supabase con redirección segura.
- `public/kubo-logo.png` y `public/icons/`: Logo 3D de Kubo e iconos PWA (`favicon-32x32`, `apple-touch-icon`, `icon-192x192`, `icon-512x512`, `icon-maskable-512x512`).

## Núcleo, contenido y componentes (`src/lib/`, `src/content/`, `src/components/`, `content/`, `scripts/`)
- `src/lib/contracts.ts` y `src/lib/theme.ts`: Contratos Zod/TS y sincronización cliente de tema y `theme-color`.
- `src/lib/storage/`: Capa `ProgressRepository` sobre `IndexedDB` (`db.ts`, `repository.ts`, `events.ts`, `indexeddb-progress-repository.ts`, `memory-progress-repository.ts`, `fundamentals-progress.ts`, `stats.ts`, `backup.ts`, `cloud-sync.ts`, `__tests__/`).
- `src/lib/auth/`: Configuración opcional de Supabase (`supabase-config.ts`, `client.ts`, `server.ts`, `index.ts`).
- `src/lib/execution/`: Motor extensible (`engine.ts`, `registry.ts`, `pack-schema.ts`, `guards.ts`, `cache.ts`, `rate-limiter.ts`, `remote-sandbox.ts`, `runners/javascript-worker-runner.ts`, `runners/python-pyodide-runner.ts`, `runners/html-css-preview.ts`, `runners/sql-wasm-runner.ts`, `runners/logic-only-runner.ts`, `__tests__/`).
- `src/lib/content/`: `universal-lessons.ts` y `language-catalog.ts`.
- `src/lib/workspace/`: `error-hints.ts` y `lesson-runner.ts`.
- `src/lib/ai/`: Tutor socrático (`types.ts`, `limits.ts`, `prompt-builder.ts`, `fallback.ts`, `provider.ts`, `service.ts`, `client.ts`, `__tests__/tutor.test.ts`), puente a Mi Agente (`agente-link.ts`) y voz/TTS (`speech-utils.ts`, `use-speech.ts`).
- `src/content/`: Guía **Fundamentos del lenguaje** validada con Zod (`fundamentals-types.ts`, `fundamentals-guide.ts`, `fundamentals-beginner-modules.ts`, `fundamentals-block8-modules.ts`, `fundamentals-block9-modules.ts`, `fundamentals-glossary.ts`, `__tests__/fundamentals-guide.test.ts`).
- `src/components/shell/`: `AppPreferencesProvider.tsx`, `AuthSyncProvider.tsx`, `OfflineBanner.tsx`, `KuboLogo.tsx`, `AppShell.tsx`.
- `src/components/views/`: `LearningPathView.tsx`, `FundamentalsView.tsx`, `FundamentalsInteractiveLab.tsx`, `FundamentalsTutorDrawer.tsx`, `PracticeView.tsx`, `ExploreView.tsx`, `AccountSyncCard.tsx`, `ProgressSettingsView.tsx`.
- `src/components/workspace/`: `LessonWorkspace.tsx`, `LessonPanel.tsx`, `MarkdownContent.tsx`, `Utf8InspectorWidget.tsx`, `LessonInteractiveWidget.tsx`, `CodeEditor.tsx`, `LanguageSelector.tsx`, `OutputPanel.tsx`, `HintsPanel.tsx`, `TutorPanel.tsx`, `MobileSymbolBar.tsx`, `MobileBottomNav.tsx`, `WorkspaceSkeletons.tsx`.
- `content/universal/`: 5 lecciones semilla universales JSON (`01` a `05`).
- `content/packs/`: `language_pack.schema.json` y 15 packs declarativos.
- `scripts/`: `generate-icons.mjs` y `validate-content.ts`.
