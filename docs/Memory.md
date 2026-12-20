# Project Memory — CodeLearn PWA

## Fase 1: Inicialización de arquitectura base (Completada — 2026-12-20)

### Contexto inicial
- Los archivos base en `docs/` (`Agents.md`, `Rules.md`, `constitution.md`, `guardrails.md`, `Frontend.md`, `contract.md`, `Index.md`, `Memory.md`) se encontraban vacíos al inicio.
- Se completaron inicialmente los documentos de gobierno y frontend como fuente de verdad antes de generar el proyecto.

### Lo construido
1. **Base Next.js + TypeScript + Tailwind + Lucide**:
   - Instalados `next@16.5.3`, `react@19.3.1`, `tailwindcss@4.3.5`, `@tailwindcss/postcss@4.3.5`, `lucide-react@1.94.0`, `zod@4.6.7`, `idb@8.0.4`, `@serwist/next@9.6.0`, `serwist@9.6.0`, `typescript@6.0.3`.
   - `tsconfig.json` configurado en modo estricto (`strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`).
   - Script `"build": "next build --webpack"` configurado por compatibilidad de `@serwist/next` con Next.js 16+.
2. **PWA con Serwist y tematización**:
   - `next.config.ts` integrado con `withSerwistInit` (`swSrc: "src/app/sw.ts"`, `swDest: "public/sw.js"`, `additionalPrecacheEntries` para `/offline`).
   - `src/app/sw.ts` configurado con `defaultCache` y fallback de documentos a `/offline`.
   - `src/app/manifest.ts` configurado con `display: "standalone"`, `theme_color` y conjunto de iconos estándar (`192x192`, `512x512`) y `maskable` (`512x512`) generados mediante `scripts/generate-icons.mjs`.
   - Variables CSS de tema claro y oscuro en `src/app/globals.css` y utilidades de sincronización de `theme_color` en `src/lib/theme.ts` + `viewport.themeColor` en `src/app/layout.tsx`.
   - Página `/offline` implementada (`src/app/offline/page.tsx`).
3. **Almacenamiento desacoplado (`src/lib/storage/`)**:
   - Interfaz `ProgressRepository` en `src/lib/storage/repository.ts`.
   - Implementación `IndexedDBProgressRepository` sobre `idb` (`src/lib/storage/db.ts`, `indexeddb-progress-repository.ts`) con stores `drafts`, `progress`, `syncQueue` y `preferences` (idioma `es`/`en`, tema `light`/`dark`/`system`, tamaño de fuente `sm`/`md`/`lg`/`xl`), validando con Zod y registrando mutaciones atómicamente en `syncQueue`.
   - Implementación `InMemoryProgressRepository` como alternativa desacoplada para pruebas y entornos sin IndexedDB.
4. **Contratos y estructura base**:
   - Esquemas Zod y tipos exportados en `src/lib/contracts.ts` y documentados en `docs/contract.md`: `ExecutionLimits`, `LanguagePack`, `Lesson`, `TestCase`, `ExecutionResult`, `TutorRequest` (más contratos de almacenamiento).
   - Carpetas creadas y listas para próximas fases: `content/universal/`, `content/packs/`, `src/lib/execution/`, `src/lib/ai/`, `src/components/workspace/`, `scripts/`.

### Verificación
- `npx tsc --noEmit`: exitoso sin errores.
- `npm run build`: exitoso sin errores; generó `public/sw.js` y rutas estáticas `/`, `/manifest.webmanifest` y `/offline`.

### Decisiones y límites respetados
- No se construyeron vistas de lecciones, editores de código, motores de ejecución ni tutor IA en esta fase.
- Próximas fases podrán conectar runners en `src/lib/execution/`, contenido en `content/packs/`, UI en `src/components/workspace/` y tutor en `src/lib/ai/` contra los contratos ya establecidos.
