# SDD.md — Diseño del Sistema (Software Design Document) — Kubo

## 1. Arquitectura general
**Kubo** (`codelearn-pwa`) es una PWA **offline-first y local-first** construida sobre **Next.js 16 (App Router)**, **React 19**, **TypeScript estricto**, **Tailwind CSS v4** y **Serwist (`@serwist/next`)**.

Capas desacopladas:
1. **Presentación y PWA (`src/app/`, `src/components/`):** rutas estáticas/interactivas, Service Worker con caché y fallback `/offline`, diseño responsivo desde 360 px y soporte de voz.
2. **Contenido estructurado (`content/universal/`, `content/packs/`, `src/content/`):** 5 lecciones universales bilingües, 15 packs de lenguajes y 38 módulos de **Fundamentos del lenguaje** (bloques 0–9 + glosario), todos validados con Zod.
3. **Motor de ejecución segura (`src/lib/execution/`, `src/lib/workspace/`):** Web Workers aislados para JavaScript (`local_instant`) y Python/Pyodide (`local_on_demand` con caché en Cache API), vista previa HTML/CSS en `iframe` sandbox y contrato `json_stdio_v1` para `server_sandbox`.
4. **Persistencia y sincronización (`src/lib/storage/`, `src/lib/auth/`):** `ProgressRepository` sobre `IndexedDB` (`idb`) con respaldo JSON y motor de mezcla determinista opcional hacia Supabase.
5. **Asistencia IA y voz (`src/lib/ai/`, `src/app/api/tutor/`, `src/app/api/tts/`):** tutor socrático con guardrails y *fallback* local, narración en bloques con `node-edge-tts` + Web Speech API y enlace profundo opcional hacia **Mi Agente**.

---

## 2. Flujos de datos principales

### A. Aprendizaje y persistencia local-first
`UI (Ruta / Fundamentos / Práctica / Lección)` → `ProgressRepository (IndexedDB)` → `syncQueue` + evento local → *(si hay sesión Supabase y conexión)* `AuthSyncProvider` ejecuta `syncRepositoryWithCloud()` con mezcla sin retroceso de progreso.

### B. Ejecución de código
`CodeEditor` → `ExecutionEngine` → validación `source_max_kb` y *rate limit* → consulta caché SHA-256 → ejecución en Web Worker aislado (JS o Pyodide) con `timeout_ms` y `worker.terminate()` → truncamiento UTF-8 y evaluación de `TestCase` → `OutputPanel` + traductor local `errorHints`.

### C. Tutor socrático y Mi Agente
`TutorPanel` / `FundamentalsTutorDrawer` → `createBrowserTutorClient` (detección offline) → `POST /api/tutor` (Zod + cuota atómica RPC `consume_tutor_usage` + proveedor IA o respaldo local) → respuesta socrática (con opción de escuchar en voz alta o abrir el tema en Mi Agente vía `buildOpenInAgenteUrl`).

### D. Voz (dictado y lectura en voz alta)
`use-speech.ts` → micrófono vía Web Speech API (`Permissions-Policy: microphone=(self)`) para dictado; lectura en bloques (`speech-utils.ts`) vía `POST /api/tts` (`audio/mpeg`) con respaldo de síntesis del navegador.

---

## 3. Integraciones externas
- **Supabase (opcional):** Auth (correo/contraseña, enlace mágico, recuperación, OAuth) y Postgres con RLS + RPC `consume_tutor_usage`.
- **Proveedores IA del tutor (opcional, solo servidor):** API compatible con OpenAI (`TUTOR_API_KEY` / `OPENAI_API_KEY`) o Gemini (`GEMINI_API_KEY`).
- **Pyodide CDN (`https://cdn.jsdelivr.net`):** descarga bajo demanda (~14 MB) cacheada en Cache API para uso offline posterior.
- **Microsoft Edge TTS (`node-edge-tts`, servidor):** voces neurales `es-CO`, `es-MX`, `es-ES`, `en-US` a través de `/api/tts`.
- **Mi Agente (opcional):** enlace externo configurable vía `NEXT_PUBLIC_AGENTE_URL` (`?mode=study&topic=...&level=...`).
- **Sandbox remoto (opcional):** servicio externo compatible con `json_stdio_v1` vía `CODELEARN_REMOTE_SANDBOX_URL` y `CODELEARN_REMOTE_SANDBOX_TOKEN`.
