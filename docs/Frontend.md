# Frontend Guidelines

## Base técnica
- Next.js App Router (`src/app/`), React, TypeScript estricto, Tailwind CSS y `lucide-react`.
- Soporte bilingüe planificado (`es` / `en`) y preferencias de usuario persistidas (`theme`: `light` | `dark` | `system`, `fontSize`: `sm` | `md` | `lg` | `xl`).

## Tokens de tema y `theme_color`
- Definir variables CSS semánticas en `src/app/globals.css` (`--bg-primary`, `--bg-surface`, `--bg-elevated`, `--text-primary`, `--text-secondary`, `--border-subtle`, `--accent`, `--accent-foreground`, `--theme-color`, etc.) para modo claro (`:root`) y modo oscuro (`[data-theme="dark"]` / `prefers-color-scheme: dark`).
- Sincronizar el color base de superficie/cabecera con `<meta name="theme-color">` (via Next.js `viewport.themeColor` para `light` y `dark`) y con `manifest.ts` (`theme_color` y `background_color`).
  - Claro: `#f8fafc` (superficie) / `#0f172a` (texto) / `#2563eb` (acento)
  - Oscuro: `#0b1120` (superficie) / `#f1f5f9` (texto) / `#3b82f6` (acento)

## PWA y experiencia Offline
- Manifiesto web con `display: "standalone"`, iconos PNG estándar (`192x192`, `512x512`) e icono `maskable` (`512x512`).
- Página `/offline` accesible sin conexión que informe el estado offline y permita reintentar o volver al inicio.
- Carpeta `src/components/workspace/` reservada para los componentes del espacio de aprendizaje de fases posteriores.
