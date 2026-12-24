# Project Rules — Kubo (`codelearn-pwa`)

## Reglas generales de ingeniería (Basado en ECC — `.agents/Rules.md`)
- **Cambios pequeños y enfocados:** modifica solo los archivos necesarios para la tarea.
- **Código limpio y tipado estricto:** TypeScript en modo `strict` (`noUncheckedIndexedAccess`, `noImplicitOverride`); evitar `any`.
- **Sin ruido ni errores silenciosos:** eliminar `console.log` de depuración olvidados y manejar errores de forma explícita.
- **Cero secretos en el código:** nunca escribir claves, tokens ni contraseñas en el repositorio; usar siempre variables de entorno (`.env.local`, documentadas en `.env.example`).
- **Verificación antes de cerrar:** comprobar compilación, tipos, pruebas y validaciones sin errores antes de dar por terminado un cambio importante.

## Stack y arquitectura técnica
- **Framework:** Next.js 16 (App Router) con React 19 y TypeScript estricto.
- **Estilos:** Tailwind CSS v4 con tokens semánticos mediante variables CSS para modo claro y oscuro (`src/app/globals.css`).
- **Iconografía:** `lucide-react` de forma uniforme en toda la interfaz.
- **Validación:** todos los contratos entre almacenamiento, contenido, ejecución, API y tutor IA deben definirse y validarse con Zod (`src/lib/contracts.ts`, `src/content/fundamentals-types.ts`, esquemas de rutas API).
- **PWA:** `@serwist/next` con `manifest` `display: "standalone"`, iconos estándar y `maskable`, `theme_color` sincronizado y fallback `/offline`. En Next.js 16+ usar `"dev": "next dev --webpack"` y `"build": "next build --webpack"` por compatibilidad con Serwist.

## Persistencia y desacoplamiento
- El acceso a IndexedDB debe encapsularse en `src/lib/storage/` detrás de la interfaz `ProgressRepository`.
- Nunca acoplar componentes UI directamente a `idb` o APIs crudas de `indexedDB`.
- Soportar borradores por lección/sandbox, progreso de lecciones y módulos de fundamentos (`fundamentals::*`), cola de sincronización offline (`syncQueue`) y preferencias (`locale`: `es` | `en`, `theme`, `fontSize`).
- Mantener la app 100 % funcional en **Modo local** cuando falten variables de Supabase, Tutor IA o Sandbox remoto.

## Verificación obligatoria
- `npm run typecheck` (`tsc --noEmit`) → código `0`.
- `npm run lint` (`eslint`) → código `0`.
- `npm test` → todas las pruebas unitarias en verde.
- `npm run validate:content` → lecciones universales y módulos de fundamentos válidos.
- `npm run build` → compilación limpia generando `public/sw.js`.
