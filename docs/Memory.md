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

---

## Fase de integración: 4 vistas principales, preferencias en vivo y pulido PWA (Completada — 2026-12-20)

### Estado actual del proyecto
La aplicación está conectada de extremo a extremo alrededor de las 4 rutas principales, el espacio de aprendizaje universal (`/learn/[lessonId]`), el motor de ejecución segura, el tutor socrático con guardrails y la persistencia local en `IndexedDB`.

### Lo construido en esta etapa
1. **Shell compartido, preferencias globales y estado sin conexión (`src/components/shell/`)**:
   - `AppPreferencesProvider.tsx`: Hidrata y persiste idioma (`es`/`en`), tema (`light`/`dark`/`system`) y tamaño de fuente (`sm`/`md`/`lg`/`xl`) en `IndexedDB` vía `ProgressRepository`, aplica atributos DOM y sincroniza **todos** los `<meta name="theme-color">` (`src/lib/theme.ts`). Expone `isOnline` usando `useSyncExternalStore` sobre los eventos reales `online`/`offline` del navegador.
   - `OfflineBanner.tsx`: Aviso discreto accesible (`role="status" aria-live="polite"`) visible únicamente sin conexión.
   - `AppShell.tsx`: Barra superior clara en escritorio (`Ruta`, `Práctica`, `Explorar`, `Progreso` + accesos rápidos de tema/idioma), enlace de salto por teclado y navegación inferior fija móvil desde 360 px.
2. **Las 4 vistas principales (`src/components/views/` + `src/app/`)**:
   - **Ruta (`/`)**: Portada real con barra de progreso, tarjeta «Continuar donde lo dejaste» (calculada desde progreso y borradores reales en `IndexedDB`, ignorando borradores `sandbox::*`) y mapa visual ordenado de las 5 lecciones semilla con estado real (`Sin empezar`, `En progreso`, `Completada`), badge de widget interactivo y enlace directo a `/learn/[lessonId]`.
   - **Práctica (`/practice`)**: Repaso rápido priorizado por actividad y sandbox libre aislado con selector de los 15 lenguajes del registro mostrando estado honesto (`local_instant`, `local_on_demand`, `server_sandbox`, `logic_only`), límites reales, borradores independientes `sandbox::<language_id>`, CodeMirror 6 y vista previa HTML/CSS segura en `<iframe sandbox="allow-scripts" referrerPolicy="no-referrer" allow="">`.
   - **Explorar (`/explore`)**: Catálogo honesto basado en `content/packs/` y `src/lib/content/language-catalog.ts` con buscador, filtros por disponibilidad (`Listo en tu navegador`, `Carga bajo demanda`, `Sandbox remoto`, `Solo lógica`), explicación en lenguaje sencillo, límites aplicados y acceso a los conceptos universales.
   - **Progreso y ajustes (`/progress`)**: Resumen de completadas, racha local actual y mejor racha, días activos, calendario de 7 días, detalle por lección, controles en vivo de idioma/tema (mostrando `theme_color` activo)/tamaño de fuente con vista previa, exportación/importación JSON validada con Zod (5 MB máx., sin pérdida de datos ante archivo inválido) y reinicio seguro en 2 pasos conservando preferencias.
3. **Integración del workspace (`/learn/[lessonId]`)**:
   - `LessonWorkspace.tsx` conectado a `useAppPreferences()` y `OfflineBanner`, con enlaces rápidos a las 4 vistas en escritorio.
   - `MobileBottomNav.tsx` convertido a enlaces `<Link>` reales hacia `/`, `/practice`, `/explore`, `/progress`.
   - `CodeEditor.tsx` ampliado para aceptar cualquier lenguaje del registro (resaltado JS/Python/Rust + edición limpia para el resto).
4. **Almacenamiento y contraste WCAG AA**:
   - `src/lib/storage/stats.ts` y `src/lib/storage/backup.ts` más pruebas en `src/lib/storage/__tests__/storage-utils.test.ts` (incluidas en `npm test`).
   - Tokens de contraste WCAG AA agregados en `src/app/globals.css` (`--accent-solid`, `--accent-text`, `--status-success-text`, `--status-warning-text`, `--status-error-text`) para modo claro y oscuro.

### Verificación final
- `npm test`: **exit 0** (`42/42` pruebas aprobadas en `execution-engine.test.ts`, `tutor.test.ts` y `storage-utils.test.ts`).
- `npm run validate:content`: **exit 0** (`5/5` lecciones universales válidas en Zod, `24/24` `testCases` JS aprobados en workers aislados).
- `npx tsc --noEmit`: **exit 0** (sin errores en modo estricto).
- `npm run lint`: **exit 0** (sin errores ni advertencias).
- `npm run build`: **exit 0** (compilación Webpack con Serwist generando `public/sw.js` y rutas prerenderizadas `/`, `/practice`, `/explore`, `/progress`, `/offline`, `/manifest.webmanifest` y 15 paths SSG de `/learn/[lessonId]`).
