# Constitution — Kubo (`codelearn-pwa`)

## Principios del proyecto
- **Objetivo principal:** Ofrecer **Kubo — Código que encaja**, una aplicación web progresiva (PWA) *offline-first* para aprender programación desde cero absoluto hasta fundamentos profesionales de forma interactiva, clara, modular y bilingüe (ES/EN).
- **Público objetivo:** Personas que empiezan desde cero sin experiencia previa y estudiantes/desarrolladores que desean reforzar fundamentos, practicar código en el navegador sin instalaciones y recibir guía socrática paso a paso.

## Pilares no negociables
1. **Offline-First y Local-First Real:** La aplicación es instalable como PWA (`standalone`), responde ante desconexión (`/offline`) y persiste progreso, borradores, preferencias y cola de sincronización en `IndexedDB`. Las cuentas con Supabase y la IA en la nube son siempre opcionales.
2. **Contratos Estrictos:** Ninguna frontera entre capas (contenido, almacenamiento, ejecución, API, tutor IA) opera con datos sin tipar ni validar. La fuente de verdad vive en `src/lib/contracts.ts` y los esquemas Zod dedicados.
3. **Desacoplamiento de Capas:**
   - Interfaz y sistema de diseño (`src/app/`, `src/components/`)
   - Almacenamiento y sync (`src/lib/storage/` vía `ProgressRepository`)
   - Autenticación opcional (`src/lib/auth/`)
   - Ejecución segura (`src/lib/execution/`)
   - Tutor socrático, voz y puente Mi Agente (`src/lib/ai/`)
   - Contenido estructurado (`content/universal/`, `content/packs/`, `src/content/`)
4. **Honestidad Técnica y Seguridad:** Mostrar siempre el modo real de ejecución de cada lenguaje (`local_instant`, `local_on_demand`, `server_sandbox`, `logic_only`), aplicar límites estrictos de sandbox y nunca exponer secretos en cliente.
5. **Accesibilidad, Claridad y Tematización:** Lenguaje sencillo sin jerga innecesaria, contraste WCAG AA/AAA en modo claro y oscuro sincronizado con `theme_color`, tamaño de fuente configurable, soporte móvil desde 360 px y herramientas de voz (dictado y lectura en voz alta).
