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

---

## Fase: Fundamentos del lenguaje (`/fundamentals`) (Completada — 2026-12-20)

### Lo construido
1. **Contenido estructurado y validado con Zod (`src/content/fundamentals-guide.ts`)**:
   - 9 módulos bilingües (`es`/`en`) ordenados desde cero hasta bases profesionales (`symbols-map`, `variables-types`, `operators-logic`, `decisions-conditionals`, `loops-iteration`, `collections-indexing`, `functions-scope`, `reading-errors-tracebacks`, `how-languages-work`).
   - El módulo 1 cubre con tokens clicables los 9 temas pedidos: `()`, `[]`, `{}`, `:`, `;`, `" "`, `=` vs `==`, comentarios (`#` / `//`) e indentación.
   - Validación estricta con `FundamentalsGuideSchema` (IDs únicos, orden contiguo `1..9`, referencias de `tokenId` válidas dentro de `interactiveSnippet`, comparaciones para Python/JavaScript/Rust y presets ejecutables de Python/JavaScript).
   - Sin dependencias de Node.js para reutilización segura en Server Components, Client Components y `node --test`.
2. **Progreso local en IndexedDB (`src/lib/storage/fundamentals-progress.ts`)**:
   - Persistido dentro del store existente `progress` bajo prefijo `fundamentals::*` y `packId: "fundamentals-guide"` (mantiene `CODELEARN_DB_VERSION = 1`).
   - Compatible automáticamente con `exportRepositoryBackup`, `importRepositoryBackup` y `resetLearningProgress` sin distorsionar el conteo de lecciones universales, `attempts` ni `resolveContinueLesson`.
3. **Interactividad en `/fundamentals` (`src/components/views/FundamentalsView.tsx` y `src/app/fundamentals/page.tsx`)**:
   - Stepper de 9 módulos (barra lateral en escritorio y selector + chips rápidos en móvil desde 360 px) con botón «Marcar como completado» conectado a `IndexedDB`.
   - **Inspector interactivo de símbolos / anatomía clicable**: tanto el código anotado como la tira de chips muestran qué es, para qué sirve, un ejemplo corto y el error más común.
   - **Comparador multi-lenguaje**: pestañas (`Python` | `JavaScript` | `Rust`) o vista paralela con estado honesto (`local_on_demand`, `local_instant`, `server_sandbox`).
   - **Conexión directa al sandbox**: enlaces «Probar este ejemplo» hacia `/practice?lang=python&preset=<moduleId>` y `/practice?lang=javascript&preset=<moduleId>`.
4. **Integración en `/practice`, navegación, portada y `/progress`**:
   - `PracticeView.tsx`: soporta `?lang=...&preset=<moduleId>` con banner informativo, ejecución aislada bajo clave `preset::*` y botones «Volver a mi borrador» / «Volver a Fundamentos» sin sobrescribir borradores `sandbox::<lang>`.
   - `AppShell.tsx` y `LessonWorkspace.tsx`: barra superior de escritorio ampliada con **Fundamentos** (`DESKTOP_NAV_ITEMS`, 5 rutas); barra inferior móvil (`MAIN_NAV_ITEMS`) intacta en 4 columnas para mantener limpieza en 360 px.
   - `LearningPathView.tsx`: tarjeta destacada «Empieza aquí: Fundamentos del lenguaje» con progreso `X/9`.
   - `ProgressSettingsView.tsx` y `src/app/progress/page.tsx`: desglose de progreso de los 9 módulos de Fundamentos sincronizado con exportar/importar/reiniciar.
5. **Pruebas y validación (`src/content/__tests__/fundamentals-guide.test.ts`, `package.json`, `scripts/validate-content.ts`)**:
   - Pruebas unitarias del esquema Zod (casos válidos y negativos), cobertura de símbolos del Módulo 1, resolución de presets y helpers de progreso/respaldo/reinicio.
   - `npm run validate:content` ahora también valida `FUNDAMENTALS_GUIDE` con `FundamentalsGuideSchema`.

### Verificación final
- `npm test`: **exit 0** (`57/57` pruebas aprobadas en `17` suites).
- `npm run validate:content`: **exit 0** (`5/5` lecciones universales válidas en Zod, `24/24` `testCases` JS aprobados, `9/9` módulos de fundamentos válidos en Zod).
- `npx tsc --noEmit`: **exit 0** (sin errores en modo estricto).
- `npm run lint`: **exit 0** (sin errores ni advertencias).
- `npm run build`: **exit 0** (compilación Webpack + Serwist con `/sw.js`, 25 páginas estáticas incluyendo `/fundamentals`).

---

## Ampliación: Fundamentos del lenguaje a 12 módulos (Completada — 2026-12-20)

### Lo agregado
1. **Esquema Zod con comparador discriminado (`src/content/fundamentals-guide.ts`)**:
   - Ampliado `FundamentalsGuideSchema` de `min(9)` a `min(12)` con `FundamentalsComparatorSchema` (`"languages"` para módulos 1–10 y `"command_response"` para módulos 11–12), `FundamentalsSnippetLanguageSchema` (`python`, `javascript`, `rust`, `bash`, `http`) y `sandboxPresets` obligatorio solo en módulos de código.
   - **Módulo 10 (`classes-objects`)**: molde vs. instancia, propiedades, métodos, `self`/`this` y cuándo usarlos, con comparador Python/JavaScript/Rust y presets ejecutables en Python y JavaScript.
   - **Módulo 11 (`terminal-and-git`)**: navegación de carpetas (`pwd`, `ls`, `cd`), ejecución de scripts (`python`/`node`) y flujo Git (`status`, `add`, `commit`, `branch`, `merge`), con inspector clicable `bash` y comparador práctico comando vs. salida esperada (3 escenarios).
   - **Módulo 12 (`frontend-backend-api-db`)**: arquitectura Frontend/Backend/API/base de datos, peticiones `GET`/`POST`, JSON, códigos `200`/`404`/`500` y variables `.env`, con inspector clicable `http` y comparador práctico petición/config vs. respuesta esperada (4 escenarios).
   - `getFundamentalsSandboxPreset` ahora devuelve `null` de forma segura para los módulos 11 y 12.
2. **Interfaz adaptada (`FundamentalsView.tsx`, `src/app/fundamentals/page.tsx`, `LearningPathView.tsx`)**:
   - Contadores dinámicos `${modules.length}` (`12`) en encabezados y tarjeta destacada «Empieza aquí: Fundamentos del lenguaje».
   - Nueva vista de comparador práctico comando/petición ↔ respuesta esperada con pestañas de escenarios, `statusBadge`, diseño responsivo 2 columnas (apilado limpio en 360 px) y nota honesta sobre límites de red/terminal en el sandbox del navegador.
   - Corrección de narrowing TypeScript (`const langComparator = activeModule.comparator`) dentro de los closures de `FundamentalsView.tsx`.
3. **Pruebas y validación (`src/content/__tests__/fundamentals-guide.test.ts`, `scripts/validate-content.ts`)**:
   - Validación de los 12 módulos, cobertura de tokens de los módulos 1, 10, 11 y 12, casos negativos Zod (incluyendo módulo de código sin `sandboxPresets`), resolución de presets para módulos 1–10 y `null` para 11–12, y stats `1/12` (`8%`).

### Verificación final
- `npm test`: **exit 0** (`57/57` pruebas aprobadas en `17` suites).
- `npm run validate:content`: **exit 0** (`5/5` lecciones universales válidas en Zod, `24/24` `testCases` JS aprobados, `12/12` módulos de fundamentos válidos en Zod).
- `npx tsc --noEmit`: **exit 0** (sin errores en modo estricto).
- `npm run lint`: **exit 0** (sin errores ni advertencias).
- `npm run build`: **exit 0** (compilación Webpack + Serwist con `/sw.js`, 25 páginas estáticas incluyendo `/fundamentals`).

---

## Fase: Cuentas opcionales y sincronización local-first con Supabase (Completada — 2026-12-20)

### Lo construido
1. **Esquema SQL reproducible (`supabase/migrations/001_user_accounts_and_sync.sql`)**:
   - Tablas `public.profiles`, `public.learning_progress` (lecciones `/learn` y módulos `fundamentals::*` diferenciados con `item_kind`), `public.code_drafts` y `public.tutor_usage`.
   - Trigger genérico `public.set_updated_at()` en las 4 tablas, trigger `on_auth_user_created` (`public.handle_new_user()`, `SECURITY DEFINER`) para crear el perfil automáticamente al registrarse un usuario nuevo, y RLS estricta con `auth.uid() = user_id` revocando acceso a `anon`.
2. **Configuración segura y opcional (`src/lib/auth/` y `/auth/callback`)**:
   - Instalados `@supabase/supabase-js` y `@supabase/ssr`.
   - `supabase-config.ts` lee `process.env.NEXT_PUBLIC_SUPABASE_URL` y `process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY` estáticamente y valida protocolo HTTP(S); sin variables la app opera 100 % en modo local sin errores en consola ni fallos de build.
   - `client.ts` (singleton navegador) y `server.ts` (SSR con `cookies()`), más ruta `src/app/auth/callback/route.ts` para enlaces mágicos y OAuth con sanitización de `next` y respaldo a `/progress?auth=local_only`.
   - Plantilla `.env.example` documentando variables opcionales y `.gitignore` actualizado con `!.env.example`.
3. **Motor de sincronización local-first (`src/lib/storage/cloud-sync.ts` y `events.ts`)**:
   - Funciones puras de mezcla (*merge*): `mergeLessonProgress` (`completed` nunca retrocede, `attempts` combinados sin perder historial: aditivos en migración de invitado y `Math.max` en sync regular, `passedTests`/`totalTests` máximos, `completedAt` más antiguo, soporte `fundamentals::*`), `mergeLessonDraft` y `mergeUserPreferences` por `updatedAt` más reciente.
   - `createDefaultUserPreferences()` ajustado a `1970-01-01T00:00:00.000Z` para que un dispositivo nuevo no sobrescriba preferencias de la nube.
   - `notifyLocalStorageMutation` / `subscribeLocalStorageMutations` integrados en `IndexedDBProgressRepository` e `InMemoryProgressRepository`.
   - `syncRepositoryWithCloud` y `migrateGuestDataToAccount` con manejo offline (`pending_connection`), eliminación segura solo de IDs capturados en `syncQueue` y reintento ante errores de red.
   - Registro diario *best-effort* en `public.tutor_usage` desde `src/app/api/tutor/route.ts` cuando Supabase y la sesión están activos.
4. **Interfaz en `/progress` y barra superior (`AuthSyncProvider.tsx`, `AccountSyncCard.tsx`, `AppShell.tsx`)**:
   - `AuthSyncProvider` montado en `src/app/layout.tsx` con sincronización en segundo plano con debounce y reintento automático al recuperarse `online`.
   - `AccountSyncCard` en `/progress#account-sync` con insignia de estado (`Modo local`, `Sincronizado`, `Pendiente de conexión`, `Sincronizando...`), acceso por correo/contraseña, enlace mágico, botones Google/GitHub, «Sincronizar ahora» y «Cerrar sesión». Lectura de `?auth=` vía `useSyncExternalStore` para preservar la prerenderización estática de `/progress`.
   - Indicador discreto de sesión/sync en `AppShell.tsx` compacto (`h-9 w-9` con punto de estado en móvil `< sm` para mantener integridad en 360 px).
5. **Pruebas y documentación**:
   - Nuevas pruebas en `src/lib/storage/__tests__/cloud-sync.test.ts` (14 pruebas: configuración sin credenciales, normalización de fechas, mezcla de progreso/fundamentos/borradores/preferencias, migración de invitado idempotente, cola offline y recuperación).
   - Documentado en `docs/Backend.md` y actualizado `docs/Index.md`.

### Verificación final
- `npm test`: **exit 0** (`71/71` pruebas aprobadas en `20` suites).
- `npm run validate:content`: **exit 0** (`5/5` lecciones universales válidas en Zod, `24/24` `testCases` JS aprobados, `12/12` módulos de fundamentos válidos en Zod).
- `npx tsc --noEmit`: **exit 0** (sin errores en modo estricto).
- `npm run lint`: **exit 0** (sin errores ni advertencias).
- `npm run build`: **exit 0** (compilación Webpack + Serwist con `/sw.js`, 25 páginas estáticas incluyendo `/progress`, y rutas dinámicas `/api/execute`, `/api/tutor` y `/auth/callback`).

---

## Fase: Identidad Kubo, Seguridad Avanzada, Fundamentos (38 módulos), Voz/TTS y Alineación `.agents/` (Completada — 2026-12-24)

### Evolución consolidada desde cuentas Supabase
1. **Identidad de marca Kubo (`KuboLogo.tsx`, `public/kubo-logo.png`, `globals.css`, `theme.ts`, `manifest.ts`):**
   - Adopción oficial de **Kubo — Código que encaja** con cubo 3D isométrico, favicon/iconos PWA actualizados y paleta verde-petróleo/menta de alto contraste WCAG AA/AAA (`#f5f9f6`/`#0f766e` en claro; `#0b1412`/`#2dd4bf` en oscuro).
2. **Endurecimiento de seguridad y Migración 002 (`next.config.ts`, `supabase/migrations/002_tutor_usage_rpc.sql`, `/api/tutor`, `/api/execute`):**
   - Cabeceras de seguridad completas (CSP estricta con `worker-src 'self' blob:` y `media-src 'self' blob:`, `X-Frame-Options: DENY`, HSTS, `Permissions-Policy: camera=(), microphone=(self), geolocation=()`).
   - Migración `002_tutor_usage_rpc.sql`: revoca escrituras directas sobre `public.tutor_usage` y crea la función RPC atómica `public.consume_tutor_usage(...)` (`SECURITY DEFINER`, `SET search_path = ''`, `EXECUTE` solo para `authenticated`).
   - `/api/execute` exige sesión autenticada cuando hay runner remoto + Supabase y aplica *rate limit* (`20 req/min`).
3. **Expansión de Fundamentos a 38 módulos + glosario + laboratorio (`src/content/`, `FundamentalsInteractiveLab.tsx`):**
   - Ampliado desde 12 hasta **38 módulos** ordenados (bloques 0 a 9: `fundamentals-beginner-modules.ts`, `fundamentals-guide.ts`, `fundamentals-block8-modules.ts`, `fundamentals-block9-modules.ts`) + glosario de **60 términos** (`fundamentals-glossary.ts`).
   - Integrado acceso a **Fundamentos** también en la barra de navegación móvil (5 rutas).
4. **Tutor IA en Fundamentos, puente Mi Agente y mejoras de cuenta (`FundamentalsTutorDrawer.tsx`, `agente-link.ts`, `AccountSyncCard.tsx`):**
   - Cajón de Tutor IA socrático en `/fundamentals` y enlace profundo opcional hacia **Mi Agente** (`NEXT_PUBLIC_AGENTE_URL`).
   - Recuperación y cambio de contraseña con Supabase y botón mostrar/ocultar contraseña en `AccountSyncCard.tsx`.
5. **Voz (dictado y lectura en voz alta) y `/api/tts` endurecido (`use-speech.ts`, `speech-utils.ts`, `src/app/api/tts/route.ts`):**
   - Micrófono para órdenes por voz (Web Speech API) y narración completa de lecciones y Fundamentos en bloques mediante `POST /api/tts` (`node-edge-tts`, validación mismo origen, Zod, *rate limit* `30/min` autenticado y `12/min` invitado).
6. **Alineación con reglas `.agents/` (2026-12-24):**
   - Incorporados los estándares ECC / AgentShield de `c:\proyectos\.agents\` en toda la documentación de `docs/` (`Agents.md`, `Rules.md`, `guardrails.md`, `constitution.md`, `Design.md`, `Frontend.md`, `Backend.md`, `API.md`, `SDD.md`, `MCP.md`, `Index.md`, `Memory.md`).
   - Completados los 4 documentos previamente vacíos (`API.md`, `Design.md`, `MCP.md`, `SDD.md`) y actualizadas variables opcionales faltantes en `.env.example` (`CODELEARN_REMOTE_SANDBOX_TOKEN`, `NEXT_PUBLIC_AGENTE_URL`).

### Decisiones que NO se deben cambiar o repetir
- Mantener `--webpack` en `dev` y `build` mientras `@serwist/next` lo requiera con Next.js 16.
- Mantener la app 100 % operativa en **Modo local** sin credenciales externas.
- No exponer nunca `service_role` ni API keys del tutor/sandbox con prefijo `NEXT_PUBLIC_`, y mantener `microphone=(self)` en `Permissions-Policy` para los controles de voz.

### Verificación actual
- `npm run typecheck`: **exit 0** (sin errores, cero usos de `any`).
- `npm run lint`: **exit 0** (sin errores ni advertencias).
- `npm test`: **exit 0** (`88/88` pruebas aprobadas en `22` suites).
- `npm run validate:content`: **exit 0** (`5/5` lecciones universales, `24/24` `testCases` JS, `38/38` módulos de Fundamentos, `60` términos de glosario).
- `git status`: verificado limpio de `.env.local` y secretos.
