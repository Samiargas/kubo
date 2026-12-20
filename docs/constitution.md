# Constitution — CodeLearn PWA

## Visión
**CodeLearn PWA** es una aplicación web progresiva (PWA) *offline-first* para aprender programación de forma interactiva, modular por paquetes de lenguaje (*language packs*), bilingüe (ES/EN) y preparada para ejecución segura de código y asistencia de tutor IA.

## Pilares arquitectónicos
1. **Offline-First Real**: La aplicación debe instalarse como PWA (`standalone`), responder ante desconexión (`/offline`) y persistir localmente progreso, borradores, preferencias y cola de sincronización en IndexedDB.
2. **Contratos Estrictos**: Ningún límite entre capas (contenido, almacenamiento, ejecución, tutor) opera con datos sin tipar ni validar. Todo contrato vive en `src/lib/contracts.ts` con Zod + TypeScript estricto.
3. **Desacoplamiento de Capas**:
   - UI y sistema de diseño (`src/app/`, `src/components/`)
   - Almacenamiento (`src/lib/storage/` vía `ProgressRepository`)
   - Ejecución (`src/lib/execution/`)
   - Tutor IA (`src/lib/ai/`)
   - Contenido desacoplado (`content/universal/`, `content/packs/`)
4. **Accesibilidad y Tematización**: Modo claro/oscuro consistente con `theme_color` del navegador/SO y control de tamaño de fuente desde preferencias.
5. **Evolución por Fases**: Construir una base sólida y verificable antes de agregar pantallas de lecciones, runners o tutor IA.
