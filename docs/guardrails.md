# Guardrails

## Seguridad y ejecución
- Toda futura ejecución de código de usuario deberá respetar estrictamente `ExecutionLimits` (tiempo máximo, memoria, tamaño de salida y operaciones/pasos).
- Nunca ejecutar código arbitrario del usuario en el servidor sin aislamiento; los contratos preparados contemplan límites deterministas.
- Validar toda entrada externa y datos leídos de almacenamiento o contenido con los esquemas Zod de `src/lib/contracts.ts`.

## Alcance y protección del repositorio
- Respetar la carpeta `docs/` y no sobrescribir documentación existente sin motivo.
- No introducir lógica de vistas de lecciones, editores completos ni endpoints del tutor IA fuera de su fase asignada.
- Evitar secretos, tokens o claves de API en el repositorio o en código cliente.
- Mantener compatibilidad SSR/hidratación: cualquier acceso a `window`, `document` o `indexedDB` debe estar protegido para ejecutarse únicamente en el cliente.
