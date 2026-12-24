# Agents Guide — Kubo (`codelearn-pwa`)

Guía operativa, roles y mapa de arquitectura para agentes trabajando en **Kubo**.

## Roles y Subagentes (Basado en ECC — `.agents/Agents.md`)
- **`planner`**: divide la tarea en pasos claros y lista los archivos afectados antes de escribir código.
- **`code-reviewer`**: revisa calidad, limpieza, tipado estricto (sin `any`), ausencia de `console.log` olvidados y errores de lógica.
- **`database-reviewer`**: revisa esquemas SQL, consultas, migraciones idempotentes (`supabase/migrations/`) y políticas RLS / funciones RPC.
- **`security-reviewer`**: verifica secretos, permisos, CSP, `Permissions-Policy`, *rate limits* y validaciones Zod antes de hacer commit/push.
- **`doc-updater`**: mantiene actualizados `docs/Index.md`, `docs/Memory.md` y el resto de `docs/`, explicando cambios en lenguaje sencillo.

## Principios de trabajo
- Leer `docs/constitution.md`, `docs/Rules.md`, `docs/guardrails.md`, `docs/Frontend.md`, `docs/Backend.md` y `docs/contract.md` antes de realizar cambios estructurales.
- Hacer cambios pequeños y enfocados: modificar únicamente los archivos necesarios.
- Mantener los contratos de datos como fuente de verdad en `src/lib/contracts.ts` y sincronizados con `docs/contract.md`.
- Verificar siempre con `npm run typecheck`, `npm run lint`, `npm test`, `npm run validate:content` y `npm run build` antes de cerrar cambios importantes.
- Actualizar `docs/Index.md` y `docs/Memory.md` al finalizar cada hito.

## Arquitectura del repositorio
- `src/app/`: App Router de Next.js (`/`, `/fundamentals`, `/practice`, `/explore`, `/progress`, `/learn/[lessonId]`, `/offline`, `/auth/callback`, `/api/tutor`, `/api/tts`, `/api/execute`, manifiesto PWA y Service Worker `sw.ts`).
- `src/lib/contracts.ts`: Esquemas Zod y tipos TypeScript compartidos.
- `src/lib/storage/`: Persistencia local-first en IndexedDB desacoplada mediante `ProgressRepository`, respaldo JSON y sincronización opcional con Supabase (`cloud-sync.ts`).
- `src/lib/auth/`: Configuración opcional y segura de Supabase (`supabase-config.ts`, `client.ts`, `server.ts`).
- `src/lib/execution/`: Motor de ejecución segura en Web Workers (JavaScript, Pyodide Python bajo demanda), vista previa HTML/CSS aislada y contrato remoto `json_stdio_v1`.
- `src/lib/ai/`: Tutor socrático con guardrails, *fallback* local, integración con Mi Agente (`agente-link.ts`) y utilidades de voz/TTS (`use-speech.ts`, `speech-utils.ts`).
- `src/content/`: Guía estructurada de **Fundamentos del lenguaje** (38 módulos en bloques 0–9 + glosario) validada con Zod.
- `src/components/shell/`, `src/components/views/`, `src/components/workspace/`: UI modular, accesible (WCAG AA) y responsiva desde 360 px.
- `content/universal/` y `content/packs/`: Lecciones semilla universales y 15 paquetes declarativos de lenguajes.
- `supabase/migrations/`: Migraciones SQL idempotentes con RLS estricto y cuota atómica RPC (`001`, `002`).
- `scripts/`: Validación de contenido (`validate-content.ts`) y generación de iconos PWA (`generate-icons.mjs`).
