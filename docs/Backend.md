# Backend Guide — Cuentas opcionales y sincronización local-first (Supabase)

CodeLearn PWA mantiene un enfoque estrictamente **local-first**: el aprendizaje, el progreso, los borradores y las preferencias funcionan al 100 % en `IndexedDB` sin necesidad de cuenta, backend ni conexión a internet. La capa de Supabase es **completamente opcional**.

---

## 1. Arquitectura general

- **Sin credenciales (`NEXT_PUBLIC_SUPABASE_URL` o `NEXT_PUBLIC_SUPABASE_ANON_KEY` ausentes):**
  - `src/lib/auth/supabase-config.ts` detecta el estado de configuración sin lanzar errores ni imprimir advertencias en consola.
  - `getSupabaseBrowserClient()` y `createSupabaseServerClient()` devuelven `null`.
  - La aplicación muestra el estado **Modo local** y opera únicamente sobre `IndexedDB`.
- **Con credenciales configuradas:**
  - Los usuarios pueden registrarse o iniciar sesión de forma opcional mediante correo/contraseña, enlace mágico u OAuth (Google / GitHub) desde `/progress` (`#account-sync`).
  - La ruta `/auth/callback` intercambia el código PKCE (`exchangeCodeForSession`) o verifica OTP (`verifyOtp`) y redirige de forma segura a la aplicación.
  - Todo cambio sigue guardándose **primero en `IndexedDB`** (`src/lib/storage/`). Cuando hay sesión activa y conexión, `AuthSyncProvider` sincroniza en segundo plano con debounce y reintenta automáticamente al recuperarse el evento `online`.

---

## 2. Esquema SQL reproducible

Archivo de migración: [`supabase/migrations/001_user_accounts_and_sync.sql`](../supabase/migrations/001_user_accounts_and_sync.sql)

| Tabla | Clave primaria | Propósito |
| --- | --- | --- |
| `public.profiles` | `user_id` | Perfil del usuario y preferencias (`locale`, `theme`, `font_size`, `preferences_updated_at`). |
| `public.learning_progress` | `(user_id, lesson_id)` | Progreso de lecciones de `/learn` (`item_kind = 'lesson'`) y módulos de `/fundamentals` (`item_kind = 'fundamentals_module'`, prefijo `fundamentals::*`). |
| `public.code_drafts` | `(user_id, lesson_id)` | Borradores de código por lección/lenguaje y del sandbox libre (`sandbox::*`). |
| `public.tutor_usage` | `(user_id, usage_date)` | Registro diario best-effort de solicitudes y tokens estimados del tutor socrático por usuario autenticado. |

### Seguridad y triggers incluidos
- **Row Level Security (RLS)** habilitada en las 4 tablas.
- Permisos revocados para `anon` y concedidos exclusivamente a `authenticated`.
- Políticas `SELECT`, `INSERT`, `UPDATE`, `DELETE` estrictas con `auth.uid() = user_id`.
- Trigger `public.set_updated_at()` aplicado en `BEFORE UPDATE` de las 4 tablas.
- Trigger `on_auth_user_created` (`public.handle_new_user()`, `SECURITY DEFINER`) que crea automáticamente el registro en `public.profiles` cuando un usuario nuevo se registra en `auth.users`.

---

## 3. Reglas de mezcla (*merge*) local-first

Implementadas como funciones puras en [`src/lib/storage/cloud-sync.ts`](../src/lib/storage/cloud-sync.ts):

- **Progreso (`mergeLessonProgress`):**
  - Jerarquía estricta: `not_started` < `in_progress` < `completed`. El estado `completed` **nunca** retrocede a estados inferiores aunque exista un registro más reciente.
  - `attempts`: se suma durante la primera migración de invitado a cuenta (`additiveAttempts: true`) y usa `Math.max` en sincronizaciones posteriores para mantener idempotencia sin perder historial.
  - `passedTests` y `totalTests`: se conserva el valor máximo observado.
  - `completedAt`: se conserva la fecha de finalización más antigua válida.
  - Los módulos de `/fundamentals` preservan siempre `packId: "fundamentals-guide"`.
- **Borradores (`mergeLessonDraft`) y preferencias (`mergeUserPreferences`):**
  - Gana el `updatedAt` más reciente (en empate, gana el valor local).
  - Las preferencias por defecto de un dispositivo nuevo usan `1970-01-01T00:00:00.000Z` para no sobrescribir preferencias reales guardadas en la nube.
- **Cola offline (`syncQueue`):**
  - Si no hay conexión (`isOnline === false`), no se realizan llamadas de red y el estado pasa a **Pendiente de conexión**.
  - Al finalizar una sincronización exitosa solo se eliminan los IDs de `syncQueue` capturados al inicio de la corrida, evitando perder ediciones concurrentes.
  - Ante fallos transitorios de red se registra el intento y error en `syncQueue` preservando todos los datos locales intactos.

---

## 4. Guía paso a paso para activar Supabase

1. **Crear un proyecto en Supabase**
   - Entra a [Supabase Dashboard](https://supabase.com/dashboard) y crea un proyecto nuevo.
2. **Aplicar la migración SQL**
   - Opción A (Dashboard): abre **SQL Editor**, pega el contenido de [`supabase/migrations/001_user_accounts_and_sync.sql`](../supabase/migrations/001_user_accounts_and_sync.sql) y ejecútalo.
   - Opción B (CLI): con la CLI de Supabase vinculada al proyecto, ejecuta `supabase db push` o aplica el archivo SQL directamente.
3. **Configurar URLs y proveedores en Authentication**
   - En **Authentication → URL Configuration**:
     - Define `Site URL` (por ejemplo, `http://localhost:3000` en desarrollo o tu dominio de producción).
     - Agrega en **Redirect URLs**:
       - `http://localhost:3000/auth/callback`
       - `https://TU-DOMINIO/auth/callback`
   - En **Authentication → Providers**:
     - **Email** viene listo para correo/contraseña y enlaces mágicos.
     - Opcionalmente activa **Google** y/o **GitHub** configurando sus respectivos Client ID / Secret y callback URL de Supabase.
4. **Configurar variables de entorno**
   - Copia [`.env.example`](../.env.example) a `.env.local` (en local) o configúralas en el panel de tu proveedor de hosting (por ejemplo, Vercel):
     ```env
     NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
     NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-clave-anon-publica
     ```
   - Reinicia el servidor (`npm run dev` o nuevo deploy). Nunca expongas `service_role` con prefijo `NEXT_PUBLIC_`.
5. **Verificar en la aplicación**
   - Abre `/progress#account-sync`: la tarjeta **Cuenta y sincronización** mostrará los formularios de correo/contraseña, enlace mágico y los botones de Google/GitHub.
   - Si en cualquier momento eliminas o vacías las variables, la aplicación vuelve limpiamente a **Modo local** sin errores.

---

## 5. Integración opcional con `/api/tutor`

En [`src/app/api/tutor/route.ts`](../src/app/api/tutor/route.ts):
- Si Supabase está configurado y existe una sesión válida, el *rate limiter* identifica al usuario por `user:<id>` (si no, mantiene el respaldo por IP).
- Tras una respuesta exitosa (`2xx`), realiza un upsert *best-effort* en `public.tutor_usage` sin bloquear ni alterar la respuesta si la tabla no está disponible.
