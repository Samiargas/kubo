# Backend Guide — Kubo (Cuentas opcionales, Supabase y Servicios)

**Kubo** (`codelearn-pwa`) mantiene un enfoque estrictamente **local-first**: el aprendizaje, el progreso, los borradores y las preferencias funcionan al 100 % en `IndexedDB` sin necesidad de cuenta, backend ni conexión a internet. La capa de Supabase es **completamente opcional**.

---

## 1. Arquitectura general

- **Sin credenciales (`NEXT_PUBLIC_SUPABASE_URL` o `NEXT_PUBLIC_SUPABASE_ANON_KEY` ausentes):**
  - `src/lib/auth/supabase-config.ts` detecta el estado sin lanzar errores ni imprimir advertencias.
  - `getSupabaseBrowserClient()` y `createSupabaseServerClient()` devuelven `null`.
  - La aplicación muestra **Modo local** y opera únicamente sobre `IndexedDB`.
- **Con credenciales configuradas:**
  - Registro/inicio de sesión opcional mediante correo/contraseña, enlace mágico, recuperación y cambio de contraseña, u OAuth (Google / GitHub) desde `/progress#account-sync`.
  - La ruta `/auth/callback` intercambia el código PKCE (`exchangeCodeForSession`) o verifica OTP (`verifyOtp`) y redirige de forma segura.
  - Todo cambio se guarda **primero en `IndexedDB`** (`src/lib/storage/`). Cuando hay sesión y conexión, `AuthSyncProvider` sincroniza en segundo plano con *debounce* y reintenta automáticamente al recuperarse el evento `online`.

---

## 2. Esquema SQL reproducible y seguridad

Migraciones idempotentes en `supabase/migrations/`:
1. [`001_user_accounts_and_sync.sql`](../supabase/migrations/001_user_accounts_and_sync.sql): tablas, RLS y triggers.
2. [`002_tutor_usage_rpc.sql`](../supabase/migrations/002_tutor_usage_rpc.sql): endurecimiento de `tutor_usage` y función RPC atómica `public.consume_tutor_usage(...)`.

| Tabla | Clave primaria | Propósito |
| --- | --- | --- |
| `public.profiles` | `user_id` | Perfil del usuario y preferencias (`locale`, `theme`, `font_size`, `preferences_updated_at`). |
| `public.learning_progress` | `(user_id, lesson_id)` | Progreso de lecciones `/learn` (`item_kind = 'lesson'`) y módulos `/fundamentals` (`item_kind = 'fundamentals_module'`, prefijo `fundamentals::*`). |
| `public.code_drafts` | `(user_id, lesson_id)` | Borradores de código por lección/lenguaje y del sandbox libre (`sandbox::*`). |
| `public.tutor_usage` | `(user_id, usage_date)` | Cuota diaria UTC de solicitudes y tokens estimados del tutor socrático (solo lectura `SELECT` para `authenticated`; escrituras atómicas vía RPC `consume_tutor_usage`). |

### Seguridad y triggers incluidos
- **RLS habilitado** en las 4 tablas; acceso revocado a `PUBLIC` y `anon`.
- Políticas `SELECT`/`INSERT`/`UPDATE`/`DELETE` estrictas con `auth.uid() = user_id` en `profiles`, `learning_progress` y `code_drafts`.
- En `tutor_usage` (migración `002`): se revocan `INSERT`, `UPDATE`, `DELETE` directos para `authenticated` para impedir que un usuario altere su cuota; la escritura ocurre únicamente mediante `public.consume_tutor_usage(...)` (`SECURITY DEFINER`, `SET search_path = ''`, `EXECUTE` restringido a `authenticated`).
- Trigger `public.set_updated_at()` en `BEFORE UPDATE` y trigger `on_auth_user_created` (`public.handle_new_user()`) para crear automáticamente `public.profiles`.

---

## 3. Reglas de mezcla (*merge*) local-first

Implementadas como funciones puras en [`src/lib/storage/cloud-sync.ts`](../src/lib/storage/cloud-sync.ts):

- **Progreso (`mergeLessonProgress`):**
  - Jerarquía estricta: `not_started` < `in_progress` < `completed` (`completed` nunca retrocede).
  - `attempts`: aditivo en migración de invitado (`additiveAttempts: true`) y `Math.max` en sincronizaciones regulares.
  - `passedTests` y `totalTests`: máximo observado; `completedAt`: fecha más antigua válida.
  - Los módulos `fundamentals::*` preservan siempre `packId: "fundamentals-guide"`.
- **Borradores (`mergeLessonDraft`) y preferencias (`mergeUserPreferences`):**
  - Gana el `updatedAt` más reciente (en empate, gana el valor local).
  - Las preferencias por defecto usan `1970-01-01T00:00:00.000Z` para que un dispositivo nuevo no sobrescriba preferencias de la nube.
- **Cola offline (`syncQueue`):**
  - Sin conexión (`isOnline === false`) no hay llamadas de red y el estado pasa a **Pendiente de conexión**.
  - Solo se eliminan de `syncQueue` los IDs capturados al inicio de la corrida exitosa.

---

## 4. Guía paso a paso para activar Supabase

1. Crear proyecto en [Supabase Dashboard](https://supabase.com/dashboard).
2. Ejecutar en **SQL Editor** (o `supabase db push`) en orden:
   - `supabase/migrations/001_user_accounts_and_sync.sql`
   - `supabase/migrations/002_tutor_usage_rpc.sql`
3. En **Authentication → URL Configuration**: configurar `Site URL` y añadir `/auth/callback` en **Redirect URLs** (local y producción).
4. En **Authentication → Providers**: Email activo (correo/contraseña, enlace mágico, recuperación) y opcionalmente Google / GitHub.
5. Definir `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` en `.env.local` o en Vercel (nunca exponer `service_role`).

---

## 5. Servicios de servidor (`src/app/api/`)
- **`/api/tutor`:** usa `consume_tutor_usage` RPC para cuota diaria persistente de usuarios autenticados; en modo invitado con Supabase activo limita el proveedor externo al respaldo local.
- **`/api/tts`:** valida mismo origen, payload Zod y aplica *rate limit* diferenciado (`30/min` autenticado vs. `12/min` invitado) sintetizando MP3 con `node-edge-tts`.
- **`/api/execute`:** protege el puente `json_stdio_v1` con *rate limit* (`20/min`) y exige sesión autenticada cuando hay runner remoto + Supabase configurados.
