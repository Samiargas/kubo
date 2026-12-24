# MCP.md — Servidores y Herramientas MCP para Kubo

Servidores MCP disponibles en el entorno de desarrollo para apoyar tareas en **Kubo** (`codelearn-pwa`):

- **`supabase_mcp`:**
  - **Propósito:** inspeccionar tablas, políticas RLS, migraciones (`001`, `002`), ejecutar consultas SQL de verificación, revisar *advisors* de seguridad/rendimiento y consultar logs del proyecto Supabase cuando esté conectado.
- **`vercel-plugin_vercel`:**
  - **Propósito:** gestionar despliegues en Vercel, revisar logs de runtime/errores de producción (`/api/tutor`, `/api/tts`, `/api/execute`), variables de entorno y dominios.
- **`context7_context7`:**
  - **Propósito:** consultar documentación actualizada de las librerías del stack (`next`, `react`, `tailwindcss`, `zod`, `@serwist/next`, `@supabase/ssr`, `@uiw/react-codemirror`).

> Nota: La aplicación en ejecución **no depende** de servidores MCP; estos son herramientas de apoyo para desarrollo, auditoría y despliegue.
