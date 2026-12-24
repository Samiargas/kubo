# API.md — Endpoints y Servicios de Kubo

Todos los endpoints del App Router responden con `Cache-Control: no-store`, validan sus entradas con **Zod** y protegen los recursos mediante *rate limiting* y comprobación opcional de sesión Supabase.

---

## 1. `POST /api/tutor`
Tutor socrático con guardrails pedagógicos (no entrega la solución completa; guía con preguntas y pistas progresivas).

- **Archivo:** [`src/app/api/tutor/route.ts`](../src/app/api/tutor/route.ts)
- **Entrada:** `TutorRequestSchema` (`lessonId`, `packId`, `locale`, `mode`: `hint | explain_error | review_code | concept_question`, `userCode`, `userMessage`, `lastExecution?`, `hintLevel`, `conversationHistory`).
- **Respuesta (`200`):** `TutorResponse` con `mode` (`ai_provider` | `provider_unavailable` | `offline_fallback`), mensaje socrático y metadatos de cuota (`TutorQuotaInfo`).
- **Límites y cuotas:**
  - Si Supabase está configurado y hay sesión válida, identifica al cliente como `user:<id>` y consume cuota diaria atómicamente vía RPC `public.consume_tutor_usage(...)` (con respaldo a consulta/upsert si la migración `002` no está aplicada).
  - Si Supabase está configurado pero el usuario es invitado, restringe el proveedor externo (`allowExternalProvider: false`) y responde con el respaldo socrático local honesto.
  - Control por minuto (`TUTOR_RATE_LIMIT_PER_MIN`) y diario (`TUTOR_DAILY_LIMIT`). Ante exceso devuelve `429` con cabecera `Retry-After`.
- **Errores:** `400` si el payload no cumple Zod; `429` por cuota; *fallback* honesto `provider_unavailable` si no hay API key o el proveedor expira por *timeout*.

---

## 2. `POST /api/tts`
Síntesis de voz neural en streaming para narración de lecciones, Fundamentos y respuestas del tutor (incluyendo narración en bloques/chunks).

- **Archivo:** [`src/app/api/tts/route.ts`](../src/app/api/tts/route.ts)
- **Runtime:** `nodejs`, `maxDuration = 30`, motor `node-edge-tts`.
- **Entrada (`application/json`):**
  - `text`: string no vacío, máximo `2400` caracteres.
  - `gender`: `"female" | "male"` (default `"female"`).
  - `accent`: `"es-CO" | "es-MX" | "es-ES" | "en-US"` (default `"es-CO"`).
  - `rate`: número entre `0.75` y `1.5` (default `1`).
- **Respuesta (`200`):** binario `audio/mpeg` (`audio-24khz-48kbitrate-mono-mp3`) con `Content-Length` y cabecera `X-TTS-Voice`.
- **Seguridad y límites:**
  - Bloquea peticiones cross-origin (`isSameOriginRequest` → `403`).
  - Exige `Content-Type: application/json` (`400`).
  - *Rate limit*: `30 req/min` para usuarios autenticados (`user:<id>`), `12 req/min` para invitados (`ip:<ip>`) → `429` con `Retry-After`.
  - Timeout interno de síntesis `15 s` (`502` si el servicio falla o no devuelve audio).

---

## 3. `POST /api/execute`
Puente seguro con contrato `json_stdio_v1` para lenguajes `server_sandbox` (`rust`, `go`, `c`, `cpp`, `java`, `csharp`, `kotlin`, `swift`, `php`, `ruby`).

- **Archivo:** [`src/app/api/execute/route.ts`](../src/app/api/execute/route.ts)
- **Entrada:** payload `json_stdio_v1` validado por `handleJsonStdioV1Execute`.
- **Respuesta:** resultado normalizado (`protocol`, `language_id`, `status`, `connected`, `stdout`, `stderr`, `exit_code`, `duration_ms`, `truncated`, `message` bilingüe, `executed_at`). Sin runner remoto configurado responde honestamente `status: "runner_unavailable"`.
- **Seguridad y límites:**
  - *Rate limit*: `20 req/min` por usuario o IP (`429` con `Retry-After`).
  - Si `CODELEARN_REMOTE_SANDBOX_URL` y Supabase están configurados, exige sesión autenticada (`401` en caso contrario).
  - Autenticación opcional hacia el runner remoto mediante `CODELEARN_REMOTE_SANDBOX_TOKEN` (solo servidor).

---

## 4. `GET /auth/callback`
Confirmación de autenticación de Supabase (enlaces mágicos, recuperación de contraseña y OAuth PKCE).

- **Archivo:** [`src/app/auth/callback/route.ts`](../src/app/auth/callback/route.ts)
- **Parámetros:** `code` (PKCE) o `token_hash` + `type` (OTP), y `next` sanitizado (solo rutas internas).
- **Comportamiento:** intercambia sesión en servidor y redirige a `next`; si Supabase no está configurado redirige limpiamente a `/progress?auth=local_only`.

---

## 5. Función RPC de Supabase: `public.consume_tutor_usage`
- **Migración:** [`supabase/migrations/002_tutor_usage_rpc.sql`](../supabase/migrations/002_tutor_usage_rpc.sql)
- **Firma:** `consume_tutor_usage(p_daily_limit integer, p_tokens_estimated integer, p_last_lesson_id text, p_last_mode text)`
- **Retorno:** `(allowed, requests_count, remaining_daily, daily_limit, tokens_estimated, usage_date)`
- **Seguridad:** `SECURITY DEFINER`, `SET search_path = ''`, verifica `auth.uid()`, `EXECUTE` concedido únicamente a `authenticated`.
