# Frontend Guidelines — Kubo

## Base técnica
- **Framework:** Next.js 16 App Router (`src/app/`), React 19, TypeScript estricto, Tailwind CSS v4 y `lucide-react`.
- **Soporte bilingüe:** `es` (por defecto) y `en`, con preferencias persistidas en `IndexedDB` (`theme`: `light` | `dark` | `system`, `fontSize`: `sm` | `md` | `lg` | `xl`).

## Rutas y pantallas principales
- **`/` (Ruta):** portada de aprendizaje con `KuboLogoFull`, botón «Continuar donde lo dejaste», acceso destacado a **Fundamentos** y mapa visual de las 5 lecciones semilla.
- **`/fundamentals` (Fundamentos del lenguaje):** guía progresiva de **38 módulos** (bloques 0 a 9 + glosario), inspector clicable de símbolos/comandos/peticiones, laboratorio interactivo (`FundamentalsInteractiveLab`), cajón de Tutor IA + enlace a Mi Agente (`FundamentalsTutorDrawer`) y narración en voz alta.
- **`/practice` (Práctica):** repaso rápido y sandbox libre aislado para los 15 packs con ejecución real en navegador (JavaScript instantáneo, Python Pyodide bajo demanda, vista previa HTML/CSS aislada) y carga segura de presets `?lang=...&preset=...`.
- **`/explore` (Explorar):** catálogo honesto de lenguajes con filtros por disponibilidad, buscador y límites reales.
- **`/progress` (Progreso y ajustes):** KPIs locales, racha de 7 días, desglose de lecciones y Fundamentos, tarjeta de cuenta y sincronización Supabase (`AccountSyncCard`: login, registro, enlace mágico, recuperación/cambio de contraseña, botón mostrar/ocultar contraseña, OAuth), preferencias en vivo y respaldo JSON (exportar/importar/reiniciar).
- **`/learn/[lessonId]`:** espacio interactivo de lección universal (*split-pane* en escritorio, pestañas + `MobileSymbolBar` en móvil desde 360 px) con CodeMirror 6, pruebas reales, widgets interactivos, 3 pistas progresivas, tutor socrático con voz y enlace a Mi Agente.
- **`/offline`:** pantalla de respaldo sin conexión con botón de reintento.

## Componentes reutilizables clave
- **Shell (`src/components/shell/`):** `AppShell` (barra superior escritorio + barra inferior móvil de 5 rutas: `Ruta`, `Fundamentos`, `Práctica`, `Explorar`, `Progreso`), `KuboLogo` (`KuboLogoMark`, `KuboLogoFull`), `AppPreferencesProvider`, `AuthSyncProvider`, `OfflineBanner`.
- **Workspace (`src/components/workspace/`):** `LessonWorkspace`, `CodeEditor` (CodeMirror 6), `LanguageSelector`, `OutputPanel`, `HintsPanel`, `TutorPanel`, `LessonInteractiveWidget`, `Utf8InspectorWidget`, `MobileSymbolBar`, `MobileBottomNav`, `WorkspaceSkeletons`.
- **Voz y accesibilidad (`src/lib/ai/`):** `use-speech.ts` y `speech-utils.ts` para dictado por micrófono (Web Speech API) y lectura en voz alta en bloques conectada a `/api/tts` (con respaldo del navegador).

## Tokens de tema y `theme_color`
Definidos en `src/app/globals.css` y sincronizados con `<meta name="theme-color">` y `manifest.ts` vía `src/lib/theme.ts`:
- **Claro:** fondo `#f5f9f6`, superficie `#ffffff`, texto `#0f241d`, acento `#0f766e` (contraste `5.50:1` con `#ffffff`).
- **Oscuro:** fondo `#0b1412`, superficie `#12201d`, texto `#ecfdf5`, acento `#2dd4bf` (contraste `9.20:1` con `#0f172a`).

## Manejo de estado y almacenamiento local
- Preferencias e `isOnline` centralizados en `AppPreferencesProvider` (`useSyncExternalStore`).
- Estado de cuenta y sincronización en `AuthSyncProvider` (`local_mode`, `syncing`, `synced`, `pending_connection`, `error`).
- Toda persistencia pasa por `ProgressRepository` (`src/lib/storage/`), nunca directamente por `idb` desde la UI.
