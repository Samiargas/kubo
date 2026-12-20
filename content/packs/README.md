# Language Packs

Paquetes declarativos de lenguaje validados contra [`language_pack.schema.json`](./language_pack.schema.json) y `src/lib/execution/pack-schema.ts`.

## Estados honestos soportados
- `local_instant`: `javascript`, `html_css` (Oleada 1, ejecución real en navegador sin red).
- `logic_only`: `logic_foundations` (ejercicios de lógica/pseudocódigo sin runtime).
- `local_on_demand`: `python` (Pyodide), `sql` (SQLite/WASM) — interfaces listas con carga diferida y aviso honesto de descarga.
- `server_sandbox`: `rust`, `go`, `c`, `cpp`, `java`, `csharp`, `kotlin`, `swift`, `php`, `ruby` — contrato `/api/execute` (`json_stdio_v1`).
