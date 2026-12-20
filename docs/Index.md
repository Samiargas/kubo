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
- `package.json`: Dependencias y scripts (`build` configurado con `next build --webpack` para `@serwist/next` en Next.js 16+).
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
- `public/icons/`: Iconos PNG generados (`icon-192x192.png`, `icon-512x512.png`, `icon-maskable-512x512.png`, `apple-touch-icon.png`).

## Núcleo y capas (`src/lib/`, `src/components/`, `content/`, `scripts/`)
- `src/lib/contracts.ts`: Esquemas Zod y tipos TypeScript (`ExecutionLimits`, `LanguagePack`, `Lesson`, `TestCase`, `ExecutionResult`, `TutorRequest` y contratos de almacenamiento).
- `src/lib/theme.ts`: Constantes `THEME_COLORS` y sincronización cliente de `data-theme`, `data-font-size` y `<meta name="theme-color">`.
- `src/lib/storage/`: Capa IndexedDB con `idb` y `ProgressRepository` desacoplado (`repository.ts`, `db.ts`, `indexeddb-progress-repository.ts`, `memory-progress-repository.ts`, `index.ts`).
- `src/lib/execution/index.ts`: Carpeta base y contrato `CodeRunner` reservado para fases futuras.
- `src/lib/ai/index.ts`: Carpeta base y contrato `TutorClient` reservado para fases futuras.
- `src/components/workspace/index.ts`: Carpeta base reservada para componentes del espacio de aprendizaje.
- `content/universal/`: Contenido pedagógico transversal (reservado).
- `content/packs/`: Paquetes de lenguaje (reservado).
- `scripts/generate-icons.mjs`: Script generador determinista de iconos PNG estándar y `maskable`.
