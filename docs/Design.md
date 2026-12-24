# Design.md — Estándar Visual y Experiencia de Usuario (UI/UX)

El objetivo visual de **Kubo** es crear una interfaz **moderna, limpia, memorable y con acabado profesional**, evitando diseños planos, genéricos o básicos.

---

## 1. Dirección Visual y Estética
- **Estilo general:** Interfaz moderna y cálida de aprendizaje interactivo con jerarquía clara, buen uso del espacio en blanco y sensación de profundidad táctil.
- **Profundidad y superficies:** Fondos neutros suaves con tarjetas elevadas, bordes finos (`--border-subtle`) y acentos con volumen táctil sutil (`--border-3d`, `--accent-solid-shadow`).
- **Acentos con intención:** Color principal verde-petróleo/menta (`teal`) reservado para acciones clave (CTA, estados activos, progreso, insignias y foco).
- **Iconografía coherente:** Una sola librería de iconos limpia y uniforme: **`lucide-react`**.

---

## 2. Sistema de Color (Modo Claro y Oscuro)
- **Paleta estructurada:** Variables semánticas definidas en `src/app/globals.css` (`--bg-primary`, `--bg-surface`, `--bg-elevated`, `--text-primary`, `--text-secondary`, `--border-subtle`, `--border-3d`, `--accent`, `--accent-solid`, `--accent-text`, `--status-success`, `--status-warning`, `--status-error`, más tokens de insignias y sintaxis de CodeMirror 6).
- **Modo oscuro real:** Tonos verde-carbón profundos (`#0b1412` base, `#12201d` superficie, `#1b2e2a` elevado), evitando negro puro agresivo.
- **Modo claro elegante:** Fondo verde-niebla muy suave (`#f5f9f6`) con tarjetas blancas (`#ffffff`) para contraste natural.
- **Contraste y legibilidad:** Pares verificados WCAG AA/AAA (`5.50:1` en claro `#0f766e`/`#ffffff` y `9.20:1` en oscuro `#2dd4bf`/`#0f172a`), sincronizados con `<meta name="theme-color">` y `manifest.ts` vía `src/lib/theme.ts`.

---

## 3. Tipografía y Jerarquía
- **Fuentes modernas:** Tipografía sans-serif limpia con suavizado (`antialiased`) para lectura cómoda y monoespaciada clara en el editor CodeMirror 6 e inspectores de código.
- **Escala adaptable:** Tamaño de fuente configurable desde preferencias (`sm`, `md`, `lg`, `xl` mediante `[data-font-size]` y `--font-size-base` / `--code-font-size`).
- **Jerarquía marcada:** Diferenciación clara entre títulos de módulo/lección, subtítulos, explicaciones en Markdown y metadatos/insignias.

---

## 4. Componentes, Micro-interacciones y Movimiento
- **Estados completos:** `hover`, `active`, `focus-visible`, `disabled`, barras de progreso en vivo (Pyodide, narración TTS) y *skeletons* de carga (`WorkspaceSkeletons.tsx`).
- **Transiciones suaves:** Animaciones discretas (150ms–300ms) en cambios de pestaña, paneles laterales y botones táctiles.
- **Bordes redondeados consistentes:** Escala uniforme (`rounded-xl`, `rounded-2xl`) en tarjetas, botones, modales y contenedores de código.
- **Feedback visual y auditivo:** Resultados de pruebas claros, traductor local de errores, confirmación de guardado/sincronización y controles accesibles de micrófono y lectura en voz alta.

---

## 5. Layout y Diseño Responsivo (Mobile-First)
- Adaptación total desde **360 px** (móvil), tablet y escritorio sin desbordamientos horizontales.
- Navegación superior limpia en escritorio y navegación inferior fija de 5 rutas en móvil (`Ruta`, `Fundamentos`, `Práctica`, `Explorar`, `Progreso`).
- Espacio de práctica adaptativo: *split-pane* redimensionable en escritorio y pestañas compactas con barra de símbolos rápidos (`MobileSymbolBar`) en móvil.

---

## 6. Identidad de Este Proyecto (Kubo)
- **Paleta principal elegida:**
  - **Modo claro:** Fondo `#f5f9f6`, Superficie `#ffffff`, Texto `#0f241d`, Acento `#0f766e` (`#ffffff` sobre acento).
  - **Modo oscuro:** Fondo `#0b1412`, Superficie `#12201d`, Texto `#ecfdf5`, Acento `#2dd4bf` (`#0f172a` sobre acento).
- **Tipografía elegida:** Sans-serif del sistema optimizada para lectura prolongada + monoespaciada para código, con escalado dinámico (`sm`/`md`/`lg`/`xl`).
- **Logo / recursos visuales:** Cubo 3D isométrico y logotipo `/kubo-logo.png` (componentes `KuboLogoMark` y `KuboLogoFull` en `src/components/shell/KuboLogo.tsx`), iconos PWA estándar y `maskable` en `public/icons/`.
- **Referencias o estilo específico deseado:** Plataforma educativa interactiva cálida y estructurada (*Kubo — Código que encaja*), combinando claridad tipo documentación moderna con tarjetas táctiles 3D inspiradas en apps de aprendizaje gamificado.
