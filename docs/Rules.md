# Project Rules

## Stack y calidad de código
- **Framework**: Next.js (App Router) con React y TypeScript en modo `strict`.
- **Estilos**: Tailwind CSS con tokens semánticos mediante variables CSS para modo claro y oscuro.
- **Iconografía**: `lucide-react`.
- **Validación**: Todos los contratos entre almacenamiento, contenido, ejecución y tutor IA deben definirse con Zod en `src/lib/contracts.ts`.
- **PWA**: `@serwist/next` con `manifest` `display: "standalone"`, iconos estándar y `maskable`, `theme_color` sincronizado y fallback `/offline`. En Next.js 16+ usar `"build": "next build --webpack"` para compatibilidad con Serwist.

## Persistencia y desacoplamiento
- El acceso a IndexedDB debe encapsularse en `src/lib/storage/` detrás de una interfaz `ProgressRepository`.
- Nunca acoplar componentes UI directamente a `idb` o APIs crudas de `indexedDB`.
- Soportar borradores por lección, progreso del usuario, cola de sincronización offline y preferencias (`locale`: `es` | `en`, `theme`, `fontSize`).

## Verificación obligatoria
- `npx tsc --noEmit` debe terminar con código `0`.
- `npm run build` debe compilar limpio y generar el Service Worker de Serwist.
