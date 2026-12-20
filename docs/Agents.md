# Agents Guide

Guía operativa para agentes de desarrollo trabajando en **CodeLearn PWA**.

## Principios de trabajo
- Leer `docs/constitution.md`, `docs/Rules.md`, `docs/guardrails.md`, `docs/Frontend.md` y `docs/contract.md` antes de realizar cambios estructurales.
- Respetar el alcance de cada fase: no adelantar vistas de lecciones, motores de ejecución ni tutor IA si no corresponden a la fase actual.
- Mantener los contratos de datos como fuente de verdad en `src/lib/contracts.ts` y sincronizados con `docs/contract.md`.
- Verificar siempre con `npx tsc --noEmit` y `npm run build` antes de cerrar una fase.
- Actualizar `docs/Index.md` y `docs/Memory.md` al finalizar cada hito.

## Arquitectura esperada
- `src/app/`: App Router de Next.js (incluyendo `/offline` y manifiesto PWA).
- `src/lib/contracts.ts`: Esquemas Zod y tipos TypeScript compartidos.
- `src/lib/storage/`: Persistencia local en IndexedDB desacoplada mediante `ProgressRepository`.
- `src/lib/execution/`: Futuros adaptadores de ejecución segura en sandbox/worker.
- `src/lib/ai/`: Futuras integraciones del tutor IA.
- `src/components/workspace/`: Componentes futuros del entorno de aprendizaje.
- `content/universal/` y `content/packs/`: Contenido pedagógico y paquetes por lenguaje.
- `scripts/`: Utilidades de validación, empaquetado o generación.
