import type { FundamentalsModule } from "./fundamentals-types";

// ---------------------------------------------------------------------------
// Bloque 9 — Del código local a una app publicada (órdenes 30..38)
// Siguiente paso práctico sin repetir los módulos 3, 15, 16, 18, 19 ni 20
// ---------------------------------------------------------------------------

export const BLOCK_9_MODULES: readonly FundamentalsModule[] = [
  // 30. Paquetes y librerías (npm, package.json, node_modules y pip)
  {
    id: "packages-npm-package-json-pip",
    order: 30,
    block: 9,
    estimatedMinutes: 8,
    level: "practical",
    title: {
      es: "Paquetes y librerías (npm, package.json, node_modules y pip)",
      en: "Packages and libraries (npm, package.json, node_modules, and pip)",
    },
    subtitle: {
      es: "La lista de ingredientes (package.json), la foto exacta (lockfile) y la carpeta pesada que nunca subes.",
      en: "The ingredient list (package.json), exact snapshot (lockfile), and the heavy folder you never commit.",
    },
    summary: {
      es: "Entiende qué guarda package.json, por qué package-lock.json sí se sube a Git, por qué node_modules se ignora y su equivalente en Python (venv, pip y requirements.txt).",
      en: "Learn what package.json stores, why package-lock.json belongs in Git, why node_modules stays ignored, and Python's equivalent (venv, pip, requirements.txt).",
    },
    plainExplanation: {
      es: [
        "En proyectos reales casi nunca escribes todo desde cero: reutilizas paquetes probados (como iconos, validación de datos o frameworks). En JavaScript/Node.js, el administrador es npm; en Python es pip dentro de un entorno virtual (venv) para no mezclar versiones entre proyectos distintos.",
        "Imagina una receta de cocina: package.json es la lista general de ingredientes y scripts del proyecto; package-lock.json (el lockfile) anota la marca y versión exacta de cada frasco para que en otro computador o en Vercel funcione igual; y node_modules/ es toda la despensa descargada que pesa cientos de MB. Por eso subes package.json y package-lock.json a Git, pero jamás node_modules/.",
      ],
      en: [
        "Real projects rarely start from scratch: you reuse battle-tested packages for icons, validation, or frameworks. In JavaScript/Node.js the manager is npm; in Python it is pip inside a virtual environment (venv) so project versions never collide.",
        "Think of a recipe: package.json is the ingredient list and scripts; package-lock.json (the lockfile) records the exact version of every item so another machine or Vercel builds identically; and node_modules/ is the bulky downloaded pantry weighing hundreds of MB. Commit package.json and package-lock.json, never node_modules/.",
      ],
    },
    keyTakeaways: {
      es: [
        "package.json + package-lock.json sí van en Git; node_modules/ siempre va en .gitignore.",
        "Usa npm ci en servidores/CI para instalar exactamente las versiones del lockfile.",
        "En Python, crea un entorno virtual (.venv) y guarda dependencias en requirements.txt.",
      ],
      en: [
        "Commit package.json + package-lock.json; keep node_modules/ in .gitignore.",
        "Use npm ci on servers/CI to install exact lockfile versions.",
        "In Python, isolate packages inside a .venv and list them in requirements.txt.",
      ],
    },
    anatomyTokens: [
      {
        id: "pkg_json",
        symbol: "package.json",
        name: { es: "Ficha del proyecto", en: "Project manifest" },
        purpose: {
          es: "Lista los scripts (dev, build, test) y las dependencias principales que necesita tu app.",
          en: "Lists scripts (dev, build, test) and direct dependencies your app needs.",
        },
        shortExample: '"scripts": { "dev": "next dev" }',
        commonMistake: {
          es: "Borrar package.json o olvidar correr npm install tras clonar un proyecto nuevo.",
          en: "Deleting package.json or forgetting npm install after cloning a repo.",
        },
      },
      {
        id: "lockfile_tok",
        symbol: "package-lock.json",
        name: { es: "Lockfile (versiones exactas)", en: "Lockfile (exact versions)" },
        purpose: {
          es: "Congela la versión exacta de cada paquete y sus sub-dependencias para evitar sorpresas.",
          en: "Freezes the exact version of every package and sub-dependency for reproducible builds.",
        },
        shortExample: '"resolved": "https://registry.npmjs.org/..."',
        commonMistake: {
          es: "Agregar package-lock.json a .gitignore y terminar con versiones distintas en producción.",
          en: "Ignoring package-lock.json and ending up with mismatched versions in production.",
        },
      },
      {
        id: "node_mods",
        symbol: "node_modules/",
        name: { es: "Carpeta descargada", en: "Downloaded folder" },
        purpose: {
          es: "Alberga miles de archivos de librerías. Se reconstruye en segundos con npm install.",
          en: "Stores thousands of library files. Rebuilt cleanly with npm install.",
        },
        shortExample: "node_modules/  # en .gitignore",
        commonMistake: {
          es: "Subir node_modules/ a GitHub o copiarlo por USB en vez de compartir el lockfile.",
          en: "Committing node_modules/ to GitHub instead of sharing the lockfile.",
        },
      },
      {
        id: "py_pip",
        symbol: "venv + pip",
        name: { es: "Equivalente en Python", en: "Python equivalent" },
        purpose: {
          es: "venv aísla las librerías de cada proyecto y pip install instala desde requirements.txt.",
          en: "venv isolates packages per project and pip install reads requirements.txt.",
        },
        shortExample: "python -m venv .venv\npip install -r requirements.txt",
        commonMistake: {
          es: "Instalar todo globalmente y romper otro proyecto antiguo de Python.",
          en: "Installing everything globally and breaking an older Python project.",
        },
      },
    ],
    interactiveSnippet: {
      language: "bash",
      caption: {
        es: "Toca cada pieza para ubicar el rol de npm, lockfile, node_modules y pip.",
        en: "Tap each piece to see how npm, lockfiles, node_modules, and pip fit together.",
      },
      lines: [
        [{ text: "# JS / Node.js" }],
        [{ text: "npm install   # lee " }, { text: "package.json", tokenId: "pkg_json" }, { text: " y " }, { text: "package-lock.json", tokenId: "lockfile_tok" }],
        [{ text: "# genera la carpeta pesada: " }, { text: "node_modules/", tokenId: "node_mods" }],
        [{ text: "# Python: " }, { text: "python -m venv .venv && pip install -r requirements.txt", tokenId: "py_pip" }],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador: instalar en local vs. en servidor / Python",
        en: "Comparator: local install vs. server / Python",
      },
      subtitle: {
        es: "Los mismos conceptos en el ecosistema JavaScript y Python.",
        en: "The same workflow across JavaScript and Python.",
      },
      items: [
        {
          id: "npm-install-ci",
          label: { es: "npm install vs npm ci", en: "npm install vs npm ci" },
          statusBadge: "npm",
          inputTitle: { es: "Comandos más usados", en: "Common commands" },
          inputCode: `# Para desarrollar o agregar un paquete
npm install zod

# En servidores (Vercel / CI) para copia exacta
npm ci`,
          outputTitle: { es: "Qué actualiza cada uno", en: "What each updates" },
          outputCode: `npm install zod  -> actualiza package.json + lockfile + node_modules/
npm ci           -> borra node_modules/ e instala EXACTO lo del lockfile`,
          note: {
            es: "Antes de instalar un paquete nuevo, revisa que el nombre esté bien escrito para evitar copias falsas.",
            en: "Always double-check package spelling before installing to avoid typosquatted fakes.",
          },
        },
        {
          id: "pip-venv",
          label: { es: "Python venv + pip", en: "Python venv + pip" },
          statusBadge: "pip",
          inputTitle: { es: "Aislar un proyecto Python", en: "Isolate a Python project" },
          inputCode: `python -m venv .venv
pip install requests
pip freeze > requirements.txt`,
          outputTitle: { es: "Qué subir a Git", en: "What goes to Git" },
          outputCode: `SÍ subir: requirements.txt
NO subir: .venv/ (va en .gitignore)`,
          note: {
            es: ".venv cumple exactamente el mismo papel que node_modules/: se regenera cuando hace falta.",
            en: ".venv plays the exact same role as node_modules/: regenerate it anytime.",
          },
        },
      ],
    },
    relatedModules: [
      {
        moduleId: "terminal-without-fear",
        reason: {
          es: "Verifica siempre con pwd en qué carpeta estás antes de correr npm install.",
          en: "Check pwd first so npm install runs inside the project folder.",
        },
      },
      {
        moduleId: "basic-security-backups",
        reason: {
          es: "Repasa las señales de alerta para no instalar paquetes sospechosos.",
          en: "Review red flags so you skip suspicious packages.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "Cuando subes tu proyecto de Next.js a GitHub, ¿qué archivos/carpetas de dependencias SÍ debes incluir?",
        en: "When pushing a Next.js project to GitHub, which dependency files SHOULD be committed?",
      },
      options: [
        { es: "package.json y package-lock.json (ignorando node_modules/).", en: "package.json and package-lock.json (ignoring node_modules/)." },
        { es: "Solo la carpeta node_modules/ completa.", en: "Only the full node_modules/ folder." },
        { es: "Ninguno: Vercel adivina las librerías solo.", en: "None: Vercel guesses dependencies automatically." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Exacto: con package.json y package-lock.json cualquiera reconstruye node_modules/ exacto sin subir miles de archivos.",
        en: "Correct: package.json and package-lock.json rebuild node_modules/ identically without bloating Git.",
      },
    },
  },

  // 31. Ramas, commits y cómo volver atrás en Git sin miedo
  {
    id: "git-branches-undo-worktrees-conflicts",
    order: 31,
    block: 9,
    estimatedMinutes: 10,
    level: "practical",
    title: {
      es: "Ramas, commits y cómo volver atrás en Git sin miedo",
      en: "Branches, commits, and undoing in Git without fear",
    },
    subtitle: {
      es: "Deshacer con restore/revert, trabajar en paralelo con worktrees y leer conflictos sin pánico.",
      en: "Undo safely with restore/revert, use worktrees for parallel tasks, and read merge conflicts calmly.",
    },
    summary: {
      es: "Da el siguiente paso tras los comandos básicos de Git: aprende a deshacer cambios con seguridad, usar git worktree sin perder avances y resolver marcadores de conflicto.",
      en: "Go beyond Git basics: undo safely, juggle branches cleanly with git worktree, and resolve conflict markers calmly.",
    },
    plainExplanation: {
      es: [
        "En el Bloque 6 viste status, add, commit, branch y merge. El verdadero superpoder que quita el miedo a Git es saber volver atrás sin perder trabajo: si aún no hiciste commit, 'git restore archivo' descarta ese cambio; si el error ya está en un commit compartido, 'git revert <hash>' crea un commit nuevo que deshace el anterior sin borrar la historia.",
        "También encontrarás dos situaciones muy reales en equipos o al usar agentes: los worktrees (una copia de trabajo aparte de otra rama para trabajar en paralelo sin mezclar cambios) y los conflictos de fusión. Cuando dos ramas editan la misma línea, Git dibuja marcadores <<<<<<<, ======= y >>>>>>> para pedirte que decidas con calma qué líneas conservar.",
      ],
      en: [
        "Block 6 covered status, add, commit, branch, and merge. Real confidence comes from knowing how to undo safely: before a commit, 'git restore file' discards local edits; after a shared commit, 'git revert <hash>' adds a new commit that cleanly reverses it without rewriting history.",
        "You will also meet two real-world features: git worktree (separate folders checked out on different branches so parallel edits never collide) and merge conflicts. When two branches edit the same line, Git places <<<<<<<, =======, and >>>>>>> markers so you can calmly choose which lines stay.",
      ],
    },
    keyTakeaways: {
      es: [
        "Antes de deshacer a lo grande, corre git status y git log --oneline -5 para ver dónde estás.",
        "Prefiere git revert sobre git reset --hard cuando los commits ya se subieron a GitHub.",
        "Un conflicto en Git NO significa que rompiste el proyecto: solo borra los marcadores y deja el texto correcto.",
      ],
      en: [
        "Run git status and git log --oneline -5 before undoing anything major.",
        "Prefer git revert over git reset --hard for commits already pushed to GitHub.",
        "A Git conflict does NOT break your repo: pick the right lines, remove the markers, and commit.",
      ],
    },
    anatomyTokens: [
      {
        id: "git_restore",
        symbol: "git restore",
        name: { es: "Descartar edición local", en: "Discard local edit" },
        purpose: {
          es: "Regresa un archivo modificado (sin commit todavía) a la última foto guardada.",
          en: "Restores an uncommitted modified file back to the last committed snapshot.",
        },
        shortExample: "git restore src/app/page.tsx",
        commonMistake: {
          es: "Usarlo sin revisar git diff antes y perder un cambio útil que querías guardar.",
          en: "Running it without checking git diff first and losing wanted work.",
        },
      },
      {
        id: "git_revert",
        symbol: "git revert",
        name: { es: "Deshacer sin borrar historia", en: "Safe undo commit" },
        purpose: {
          es: "Crea un commit nuevo que aplica el cambio inverso al commit indicado.",
          en: "Creates a new commit that safely reverses a previous commit.",
        },
        shortExample: "git revert 3a1f9c2",
        commonMistake: {
          es: "Usar git reset --hard en main después de haber hecho git push.",
          en: "Running git reset --hard on main after pushing to GitHub.",
        },
      },
      {
        id: "git_worktree",
        symbol: "git worktree",
        name: { es: "Dos ramas en carpetas aparte", en: "Parallel branch folders" },
        purpose: {
          es: "Permite abrir otra rama en una segunda carpeta compartiendo el mismo repositorio.",
          en: "Lets you check out another branch in a second folder sharing the same repo history.",
        },
        shortExample: "git worktree list",
        commonMistake: {
          es: "Editar archivos en la carpeta del worktree creyendo que estás tocando main.",
          en: "Editing inside a worktree folder thinking you are directly changing main.",
        },
      },
      {
        id: "git_conflict",
        symbol: "<<<<<<< HEAD",
        name: { es: "Marcador de conflicto", en: "Conflict marker" },
        purpose: {
          es: "Delimita tu versión actual (arriba de =======) y la versión entrante (abajo).",
          en: "Shows your current lines (above =======) vs incoming lines (below).",
        },
        shortExample: "<<<<<<< HEAD\ntu texto\n=======\notro texto\n>>>>>>> rama",
        commonMistake: {
          es: "Dejar los signos <<<<<<< o >>>>>>> dentro del archivo y hacer commit así.",
          en: "Leaving <<<<<<< or >>>>>>> lines inside the file and committing them.",
        },
      },
    ],
    interactiveSnippet: {
      language: "bash",
      caption: {
        es: "Toca cada comando o marcador para manejar cambios y conflictos con calma.",
        en: "Tap each command or marker to navigate undos and conflicts calmly.",
      },
      lines: [
        [{ text: "git restore archivo.ts   # ", tokenId: "git_restore" }, { text: "solo sin commit" }],
        [{ text: "git revert 3a1f9c2       # ", tokenId: "git_revert" }, { text: "seguro en GitHub" }],
        [{ text: "git worktree list        # ", tokenId: "git_worktree" }, { text: "ver carpetas activas" }],
        [{ text: "<<<<<<< HEAD", tokenId: "git_conflict" }, { text: " ... ======= ... >>>>>>> rama" }],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador: deshacer seguro y resolver un conflicto",
        en: "Comparator: safe undo and resolving a conflict",
      },
      subtitle: {
        es: "Dos escenarios cotidianos que antes daban miedo.",
        en: "Two everyday scenarios that used to feel scary.",
      },
      items: [
        {
          id: "undo-options",
          label: { es: "revert vs reset --hard", en: "revert vs reset --hard" },
          statusBadge: "undo",
          inputTitle: { es: "Cuándo usar cada uno", en: "When to use each" },
          inputCode: `# Seguro (deja historial limpio en main / GitHub)
git revert <hash-del-commit>

# Riesgoso (borra cambios locales sin pedir permiso)
git reset --hard`,
          outputTitle: { es: "Efecto en tu proyecto", en: "Effect on your repo" },
          outputCode: `revert       -> agrega 1 commit nuevo que deshace el fallo
reset --hard -> elimina cambios no guardados (evítalo si dudas)`,
          note: {
            es: "Si no estás seguro de un comando destructivo, haz antes una rama de respaldo: git branch respaldo.",
            en: "When unsure about an undo, create a safety branch first: git branch backup.",
          },
        },
        {
          id: "conflict-resolve",
          label: { es: "Leer un conflicto", en: "Read a conflict" },
          statusBadge: "conflict",
          inputTitle: { es: "Qué escribe Git en el archivo", en: "What Git writes" },
          inputCode: `<<<<<<< HEAD
const nombre = "Kubo";
=======
const nombre = "CodeLearn";
>>>>>>> rama-vieja`,
          outputTitle: { es: "Archivo limpio después de elegir", en: "Clean file after picking" },
          outputCode: `const nombre = "Kubo";
// Luego corres:
// git add archivo.ts
// git commit`,
          note: {
            es: "Borra las 3 líneas de marcadores (<<<, ===, >>>), prueba el código y guarda el merge.",
            en: "Delete the 3 marker lines (<<<, ===, >>>), test the code, and commit the merge.",
          },
        },
      ],
    },
    relatedModules: [
      {
        moduleId: "terminal-and-git",
        reason: {
          es: "Repasa git status, add, commit, branch y merge si necesitas las bases.",
          en: "Review status, add, commit, branch, and merge for the basics.",
        },
      },
      {
        moduleId: "basic-security-backups",
        reason: {
          es: "Combina ramas con respaldos antes de hacer refactors grandes.",
          en: "Combine branches with backups before big refactors.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "Ya subiste un commit con un bug a la rama main en GitHub. ¿Cuál es la forma más segura de deshacerlo sin borrar historial?",
        en: "You already pushed a buggy commit to main on GitHub. What is the safest way to undo it without erasing history?",
      },
      options: [
        { es: "git revert <hash> (crea un commit nuevo que deshace el cambio).", en: "git revert <hash> (creates a new commit reversing it)." },
        { es: "git reset --hard y forzar el borrado.", en: "git reset --hard and force-rewrite." },
        { es: "Borrar la carpeta .git completa.", en: "Delete the entire .git folder." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Correcto: git revert mantiene la historia intacta y permite revertir incluso si otros ya descargaron ese commit.",
        en: "Correct: git revert keeps history intact and works cleanly even if others pulled that commit.",
      },
    },
  },

  // 32. Claves privadas y .env.local: conectar APIs e IA sin filtrarlas
  {
    id: "private-keys-env-local-apis-ai",
    order: 32,
    block: 9,
    estimatedMinutes: 9,
    level: "practical",
    title: {
      es: "Claves privadas y .env.local: conectar APIs e IA sin filtrarlas",
      en: "Private keys and .env.local: connecting APIs and AI without leaks",
    },
    subtitle: {
      es: "Diferencia entre NEXT_PUBLIC_* y claves solo del servidor, proxy de APIs y límites de gasto.",
      en: "NEXT_PUBLIC_* vs server-only secrets, API proxy routes, and cost quotas.",
    },
    summary: {
      es: "Aprende a conectar un Tutor IA o Supabase usando rutas backend (/api/tutor), variables privadas en .env.local y límites de uso para proteger tu factura.",
      en: "Connect AI tutors or Supabase safely through backend routes (/api/tutor), server-only env vars, and usage quotas.",
    },
    plainExplanation: {
      es: [
        "En Next.js (y frameworks modernos) hay una regla crítica: todo lo que empieza con NEXT_PUBLIC_ termina incrustado en el navegador y cualquiera puede verlo con F12. Por eso ahí SOLO van valores diseñados para ser públicos (como la URL del proyecto o la anon key protegida por RLS).",
        "Las claves privadas de pago o administración (como la clave del proveedor de IA o service_role) jamás llevan NEXT_PUBLIC_. Se guardan en .env.local en tu PC y en las variables de entorno del panel de Vercel. El navegador llama a tu propia ruta /api/tutor, y es tu servidor quien valida la sesión, revisa la cuota diaria y habla con la IA usando la clave oculta.",
      ],
      en: [
        "In Next.js and similar frameworks, anything starting with NEXT_PUBLIC_ gets bundled straight into the browser where anyone can inspect it. Only values designed to be public (like a project URL or RLS-protected anon key) belong there.",
        "Private billing or admin keys (like an AI provider key or service_role) must NEVER carry NEXT_PUBLIC_. Store them in .env.local locally and in Vercel's Environment Variables in production. Your browser calls /api/tutor, and your server checks the session, enforces quotas, and calls the AI secretly.",
      ],
    },
    keyTakeaways: {
      es: [
        "NEXT_PUBLIC_* = visible para todo el mundo en el navegador.",
        "Claves privadas (IA, service_role) = solo en servidor, nunca en componentes de cliente.",
        "Agrega siempre validación de sesión + límite de peticiones antes de llamar a una API de pago.",
      ],
      en: [
        "NEXT_PUBLIC_* = publicly visible inside the browser bundle.",
        "Private keys (AI, service_role) = server-only, never inside client components.",
        "Always check auth + rate limits before calling a paid upstream API.",
      ],
    },
    anatomyTokens: [
      {
        id: "next_public_var",
        symbol: "NEXT_PUBLIC_*",
        name: { es: "Variable pública", en: "Public variable" },
        purpose: {
          es: "Viaja al navegador durante el build. Úsala únicamente para datos públicos protegidos por reglas.",
          en: "Shipped to the browser during build. Use only for safe public config.",
        },
        shortExample: "NEXT_PUBLIC_SUPABASE_URL=https://ejemplo.supabase.co",
        commonMistake: {
          es: "Poner NEXT_PUBLIC_OPENAI_KEY y regalar tu clave privada a cualquiera que abra la web.",
          en: "Naming a paid secret NEXT_PUBLIC_AI_KEY and exposing it to every visitor.",
        },
      },
      {
        id: "server_only_var",
        symbol: "TUTOR_API_KEY",
        name: { es: "Clave solo del servidor", en: "Server-only secret" },
        purpose: {
          es: "Solo existe dentro de rutas API / servidor; el navegador nunca recibe su valor.",
          en: "Accessible only inside server/API routes; never sent to browsers.",
        },
        shortExample: "TUTOR_API_KEY=sk-ejemplo-no-real",
        commonMistake: {
          es: "Intentar leerla en un componente con 'use client' o pegarla fija en el código.",
          en: "Reading it in a 'use client' component or hardcoding it in source code.",
        },
      },
      {
        id: "api_proxy",
        symbol: "/api/tutor",
        name: { es: "Puente seguro (proxy)", en: "Secure API proxy" },
        purpose: {
          es: "Recibe la pregunta del navegador, verifica sesión y cuota, y consulta a la IA desde el servidor.",
          en: "Receives browser requests, checks session & quota, and calls the AI server-side.",
        },
        shortExample: 'fetch("/api/tutor", { method: "POST", ... })',
        commonMistake: {
          es: "Llamar directamente desde el navegador a un proveedor de IA de pago.",
          en: "Calling a paid AI provider straight from client-side browser JavaScript.",
        },
      },
      {
        id: "vercel_env",
        symbol: "Vercel Env Vars",
        name: { es: "Variables en producción", en: "Production env vars" },
        purpose: {
          es: "Como .env.local no se sube a GitHub, cargas esas mismas variables en el panel privado de Vercel.",
          en: "Since .env.local stays out of Git, you add those same variables in Vercel's dashboard.",
        },
        shortExample: "Settings -> Environment Variables -> Redeploy",
        commonMistake: {
          es: "Agregar una variable en Vercel y olvidar hacer Redeploy para que tome efecto.",
          en: "Adding a variable in Vercel and forgetting to trigger a Redeploy.",
        },
      },
    ],
    interactiveSnippet: {
      language: "bash",
      caption: {
        es: "Toca cada línea para distinguir qué puede ir al navegador y qué jamás debe salir del servidor.",
        en: "Tap each line to tell public browser config apart from server-only secrets.",
      },
      lines: [
        [{ text: "# Archivo .env.local (ignorado por Git, valores ficticios)" }],
        [{ text: "NEXT_PUBLIC_SUPABASE_URL=https://ejemplo.supabase.co", tokenId: "next_public_var" }],
        [{ text: "TUTOR_API_KEY=sk-ejemplo-no-real", tokenId: "server_only_var" }],
        [{ text: "# Flujo seguro: Navegador -> " }, { text: "/api/tutor", tokenId: "api_proxy" }, { text: " -> Proveedor IA" }],
        [{ text: "# En la nube: replica las variables en " }, { text: "Vercel Env Vars", tokenId: "vercel_env" }],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador: fuga accidental vs. proxy seguro",
        en: "Comparator: accidental leak vs. safe proxy",
      },
      subtitle: {
        es: "Así protege Kubo las llamadas al Tutor IA.",
        en: "How Kubo protects AI tutor calls.",
      },
      items: [
        {
          id: "proxy-flow",
          label: { es: "Navegador → /api/tutor", en: "Browser → /api/tutor" },
          statusBadge: "seguro",
          inputTitle: { es: "Petición desde la pantalla", en: "Client request" },
          inputCode: `POST /api/tutor
{ "lessonId": "...", "userMessage": "Dame una pista" }
// La clave NUNCA viaja en el navegador`,
          outputTitle: { es: "Validación dentro del servidor", en: "Server-side checks" },
          outputCode: `1. Valida formato (Zod) y tamaño
2. Verifica sesión del usuario
3. Descuenta cuota atómica (RPC en BD)
4. Llama al proveedor con TUTOR_API_KEY`,
          note: {
            es: "Aunque alguien abra DevTools, jamás verá tu clave privada ni podrá saltarse la cuota.",
            en: "Even with DevTools open, visitors can never see your secret key or bypass quotas.",
          },
        },
        {
          id: "public-vs-private",
          label: { es: "NEXT_PUBLIC_ vs privada", en: "NEXT_PUBLIC_ vs private" },
          statusBadge: "env",
          inputTitle: { es: "Con NEXT_PUBLIC_", en: "With NEXT_PUBLIC_" },
          inputCode: `NEXT_PUBLIC_TUTOR_KEY=sk-ejemplo-no-real
// ❌ ¡Empaquetada en el JS público!`,
          outputTitle: { es: "Sin NEXT_PUBLIC_", en: "Without NEXT_PUBLIC_" },
          outputCode: `TUTOR_API_KEY=sk-ejemplo-no-real
// ✅ Solo existe en process.env del servidor`,
          note: {
            es: "Si una variable de verdad es secreta, nunca debe llevar el prefijo NEXT_PUBLIC_.",
            en: "If a value is truly secret, never give it the NEXT_PUBLIC_ prefix.",
          },
        },
      ],
    },
    relatedModules: [
      {
        moduleId: "basic-security-backups",
        reason: {
          es: "Repasa .gitignore y qué hacer si subiste una clave por error.",
          en: "Review .gitignore and how to rotate a leaked key.",
        },
      },
      {
        moduleId: "frontend-backend-api-db",
        reason: {
          es: "Conecta esta regla con la separación entre Frontend y Backend.",
          en: "Tie this rule back to the Frontend/Backend boundary.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "En Next.js, ¿qué ocurre si nombras tu clave privada de pago como NEXT_PUBLIC_AI_KEY en .env.local?",
        en: "In Next.js, what happens if you name a paid API key NEXT_PUBLIC_AI_KEY in .env.local?",
      },
      options: [
        { es: "Se incrusta en el código que descarga el navegador y cualquiera puede verla.", en: "It gets bundled into browser JS where any visitor can inspect it." },
        { es: "Se encripta automáticamente para siempre.", en: "It is automatically encrypted forever." },
        { es: "Solo funciona en modo oscuro.", en: "It only runs in dark mode." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Exacto: el prefijo NEXT_PUBLIC_ hace pública la variable en el cliente. Las claves privadas van sin ese prefijo y solo se leen en rutas de servidor.",
        en: "Correct: NEXT_PUBLIC_ exposes the variable to clients. Keep private keys unprefixed and server-only.",
      },
    },
  },

  // 33. Bases de datos relacionales desde cero (tablas, filas, IDs y relaciones)
  {
    id: "relational-databases-tables-rows-ids",
    order: 33,
    block: 9,
    estimatedMinutes: 9,
    level: "practical",
    title: {
      es: "Bases de datos relacionales desde cero (tablas, filas, IDs y relaciones)",
      en: "Relational databases from scratch (tables, rows, IDs, and relations)",
    },
    subtitle: {
      es: "Tablas, columnas, filas, claves primarias y foráneas: organiza tus datos sin repetirlos.",
      en: "Tables, columns, rows, primary keys, and foreign keys: organize data without duplication.",
    },
    summary: {
      es: "Comprende cómo guarda información una base de datos como PostgreSQL/Supabase usando tablas relacionadas mediante IDs únicos en lugar de hojas de cálculo desordenadas.",
      en: "Understand how PostgreSQL/Supabase stores structured data across linked tables using unique IDs instead of messy duplicate spreadsheets.",
    },
    plainExplanation: {
      es: [
        "Una base de datos relacional (como PostgreSQL, usada por Supabase) se parece a varias hojas de Excel conectadas entre sí, pero muchísimo más rápidas y seguras. Cada hoja es una tabla (ej. profiles, learning_progress), cada columna define un tipo de dato (texto, número, fecha) y cada fila es un registro real.",
        "Para conectar tablas sin copiar el nombre y correo de la persona mil veces, usamos IDs: la clave primaria (Primary Key) identifica de forma única a cada fila (como una cédula o DNI), y la clave foránea (Foreign Key, ej. user_id) apunta al ID de otra tabla. Así un solo usuario puede tener 38 filas de progreso vinculadas a su perfil.",
      ],
      en: [
        "A relational database (like PostgreSQL inside Supabase) works like linked spreadsheets that are far faster and safer. Each sheet is a table (profiles, learning_progress), each column enforces a data type, and each row is one record.",
        "Instead of repeating a user's name and email on 38 rows, tables link with IDs: a Primary Key uniquely identifies each row (like a passport number), and a Foreign Key (user_id) points to a row in another table. One profile cleanly owns many progress rows.",
      ],
    },
    keyTakeaways: {
      es: [
        "Tabla = categoría; columna = atributo con tipo fijo; fila = un registro individual.",
        "Clave primaria (PK) = identificador único e irrepetible de cada fila.",
        "Clave foránea (FK) = referencia al ID de otra tabla para crear relaciones 1-a-muchos.",
      ],
      en: [
        "Table = entity type; column = typed field; row = one record.",
        "Primary Key (PK) = unique identifier for each row.",
        "Foreign Key (FK) = link to another table's ID to build 1-to-many relations.",
      ],
    },
    anatomyTokens: [
      {
        id: "db_table",
        symbol: "TABLE profiles",
        name: { es: "Tabla", en: "Table" },
        purpose: {
          es: "Agrupa registros del mismo tipo (usuarios, progreso, borradores) con columnas fijas.",
          en: "Groups records of the same kind (users, progress, drafts) under fixed columns.",
        },
        shortExample: "CREATE TABLE public.profiles (...)",
        commonMistake: {
          es: "Guardar datos no relacionados (ej. perfil + 38 lecciones) en una sola columna de texto.",
          en: "Stuffing unrelated lists into one giant text column.",
        },
      },
      {
        id: "db_pk",
        symbol: "PRIMARY KEY",
        name: { es: "Clave primaria (PK)", en: "Primary Key (PK)" },
        purpose: {
          es: "Garantiza que no haya dos filas con el mismo identificador (uuid, id o combinación user_id + lesson_id).",
          en: "Guarantees every row has a unique identifier (uuid, id, or composite key).",
        },
        shortExample: "PRIMARY KEY (user_id, lesson_id)",
        commonMistake: {
          es: "Usar el nombre de pila como ID único (dos personas pueden llamarse 'Ana').",
          en: "Using first name as a unique ID (two users can share the name 'Ana').",
        },
      },
      {
        id: "db_fk",
        symbol: "REFERENCES",
        name: { es: "Clave foránea (FK)", en: "Foreign Key (FK)" },
        purpose: {
          es: "Enlaza una fila con un registro real de otra tabla e impide crear datos 'huérfanos'.",
          en: "Links a row to a real record in another table, preventing orphan rows.",
        },
        shortExample: "user_id uuid REFERENCES auth.users(id)",
        commonMistake: {
          es: "Guardar un user_id inventado que no existe en la tabla principal.",
          en: "Storing a made-up user_id that doesn't exist in the parent table.",
        },
      },
      {
        id: "db_row",
        symbol: "ROW (fila)",
        name: { es: "Fila o registro", en: "Row / record" },
        purpose: {
          es: "Cada entrada individual guardada en la tabla (por ejemplo, un módulo completado por Ana).",
          en: "One concrete entry stored in the table (e.g. one module completed by Ana).",
        },
        shortExample: "(u-101, 'fundamentals::symbols-map', 'completed')",
        commonMistake: {
          es: "Confundir columna (tipo de dato) con fila (un registro guardado).",
          en: "Confusing columns (fields) with rows (stored records).",
        },
      },
    ],
    interactiveSnippet: {
      language: "sql",
      caption: {
        es: "Toca cada pieza de esta tabla simplificada inspirada en Kubo.",
        en: "Tap each piece of this simplified Kubo-style table.",
      },
      lines: [
        [{ text: "CREATE TABLE ", }, { text: "learning_progress", tokenId: "db_table" }, { text: " (" }],
        [{ text: "  user_id uuid " }, { text: "REFERENCES auth.users(id)", tokenId: "db_fk" }, { text: "," }],
        [{ text: "  lesson_id text NOT NULL," }],
        [{ text: "  status text NOT NULL," }],
        [{ text: "  " }, { text: "PRIMARY KEY (user_id, lesson_id)", tokenId: "db_pk" }],
        [{ text: "); -- cada avance es una " }, { text: "fila", tokenId: "db_row" }],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador: todo en una hoja vs. tablas relacionadas",
        en: "Comparator: flat sheet vs. related tables",
      },
      subtitle: {
        es: "Por qué los IDs evitan incoherencias cuando cambias un correo o nombre.",
        en: "Why IDs prevent drift when a user updates their email or name.",
      },
      items: [
        {
          id: "flat-vs-rel",
          label: { es: "Cambio de nombre", en: "Name change" },
          statusBadge: "1 → N",
          inputTitle: { es: "❌ Sin relaciones (todo repetido)", en: "❌ Flat table (duplicated)" },
          inputCode: `Ana | ana@x.com | modulo-1 | completed
Ana | ana@x.com | modulo-2 | completed
// Si Ana cambia su correo, hay que editar 38 filas`,
          outputTitle: { es: "✅ Con PK y FK", en: "✅ With PK & FK" },
          outputCode: `profiles:          u-1 | Ana | ana-nueva@x.com
learning_progress: u-1 | modulo-1 | completed
                   u-1 | modulo-2 | completed
// Cambias 1 sola fila en profiles`,
          note: {
            es: "Esa es la magia de las relaciones: cada dato importante vive en un solo lugar.",
            en: "That is the power of relations: each core fact lives in exactly one place.",
          },
        },
        {
          id: "composite-pk",
          label: { es: "Clave compuesta", en: "Composite key" },
          statusBadge: "PK",
          inputTitle: { es: "Evitar duplicados por usuario", en: "Prevent duplicates" },
          inputCode: `PRIMARY KEY (user_id, lesson_id)`,
          outputTitle: { es: "Qué garantiza la BD", en: "What DB guarantees" },
          outputCode: `Ana puede completar 'symbols-map' 1 vez (sin filas repetidas)
Luis también puede tener su propia fila para 'symbols-map'`,
          note: {
            es: "Además, hace muy rápidas las búsquedas por usuario y lección.",
            en: "It also keeps per-user lesson lookups blazingly fast.",
          },
        },
      ],
    },
    relatedModules: [
      {
        moduleId: "frontend-backend-api-db",
        reason: {
          es: "Ubica la base de datos dentro del flujo Frontend → API → BD.",
          en: "Place the database inside the Frontend → API → DB flow.",
        },
      },
      {
        moduleId: "nested-data-and-real-json",
        reason: {
          es: "Compara objetos JSON con filas y columnas relacionales.",
          en: "Contrast nested JSON objects with relational rows and columns.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "En una tabla learning_progress, ¿para qué sirve la columna user_id marcada como clave foránea (Foreign Key)?",
        en: "In a learning_progress table, what is the purpose of a user_id Foreign Key?",
      },
      options: [
        { es: "Para conectar cada fila de progreso con el usuario dueño sin repetir su correo ni nombre.", en: "To link each progress row to its owning user without duplicating name or email." },
        { es: "Para cambiar el color del tema oscuro.", en: "To change the dark mode theme color." },
        { es: "Para ocultar archivos en GitHub.", en: "To hide files from GitHub." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Correcto: la clave foránea garantiza que cada fila apunte a un usuario real y evita duplicar sus datos.",
        en: "Correct: the foreign key links every row to a real user and eliminates duplicate profile data.",
      },
    },
  },

  // 34. SQL básico para entender qué guarda tu app (SELECT, INSERT, UPDATE, DELETE)
  {
    id: "basic-sql-select-insert-update-delete",
    order: 34,
    block: 9,
    estimatedMinutes: 10,
    level: "practical",
    title: {
      es: "SQL básico para entender qué guarda tu app (SELECT, INSERT, UPDATE, DELETE)",
      en: "Basic SQL to understand what your app saves (SELECT, INSERT, UPDATE, DELETE)",
    },
    subtitle: {
      es: "Las 4 palabras que leen y cambian datos — y por qué WHERE es tu cinturón de seguridad.",
      en: "The 4 keywords that read and write data—and why WHERE is your seatbelt.",
    },
    summary: {
      es: "Aprende a leer y escribir consultas SQL básicas en el SQL Editor de Supabase: SELECT con filtros, INSERT, UPDATE y DELETE seguros usando WHERE.",
      en: "Read and write everyday SQL queries in Supabase's SQL Editor: SELECT with filters, INSERT, UPDATE, and safe DELETE with WHERE.",
    },
    plainExplanation: {
      es: [
        "SQL es el idioma con el que le haces preguntas directas a una base de datos relacional. Se lee casi como inglés sencillo y casi todo el trabajo diario gira en torno a 4 verbos (conocidos como CRUD): SELECT (leer), INSERT (crear), UPDATE (actualizar) y DELETE (borrar).",
        "La regla de oro de supervivencia con SQL es sagrada: JAMÁS corras un UPDATE o un DELETE sin una cláusula WHERE. Sin WHERE, la base de datos asume que quieres cambiar o borrar TODAS las filas de la tabla. Haz primero un SELECT con ese mismo WHERE para comprobar qué filas coinciden.",
      ],
      en: [
        "SQL is the language you use to ask a relational database direct questions. It reads almost like plain English, built around 4 verbs (CRUD): SELECT (read), INSERT (create), UPDATE (modify), and DELETE (remove).",
        "The golden safety rule of SQL is non-negotiable: NEVER run UPDATE or DELETE without a WHERE clause. Without WHERE, the database updates or wipes EVERY row in the table. Always preview matching rows with SELECT first.",
      ],
    },
    keyTakeaways: {
      es: [
        "CRUD en SQL: SELECT (leer), INSERT (crear), UPDATE (editar), DELETE (borrar).",
        "WHERE filtra qué filas se ven o se modifican — sin WHERE afectas toda la tabla.",
        "Usa LIMIT 10 al explorar tablas grandes para inspeccionar rápido sin saturar la vista.",
      ],
      en: [
        "CRUD in SQL: SELECT (read), INSERT (create), UPDATE (edit), DELETE (delete).",
        "WHERE filters which rows are affected—without WHERE you touch the whole table.",
        "Add LIMIT 10 while exploring large tables for quick, readable checks.",
      ],
    },
    anatomyTokens: [
      {
        id: "sql_select",
        symbol: "SELECT",
        name: { es: "Leer datos", en: "Read data" },
        purpose: {
          es: "Consulta columnas y filas sin modificar nada. Ideal para verificar cambios y depurar.",
          en: "Reads columns and rows without modifying anything. Great for verification.",
        },
        shortExample: "SELECT lesson_id, status FROM learning_progress LIMIT 10;",
        commonMistake: {
          es: "Usar SELECT * en tablas enormes en producción trayendo columnas pesadas innecesarias.",
          en: "Using SELECT * in production on huge tables pulling unneeded columns.",
        },
      },
      {
        id: "sql_where",
        symbol: "WHERE",
        name: { es: "Filtro obligatorio en cambios", en: "Safety filter" },
        purpose: {
          es: "Elige únicamente las filas que cumplen la condición.",
          en: "Limits the query strictly to rows matching your condition.",
        },
        shortExample: "WHERE status = 'completed'",
        commonMistake: {
          es: "Ejecutar UPDATE o DELETE olvidando el WHERE y alterar toda la tabla.",
          en: "Running UPDATE or DELETE without WHERE and overwriting every row.",
        },
      },
      {
        id: "sql_insert",
        symbol: "INSERT INTO",
        name: { es: "Agregar fila nueva", en: "Create new row" },
        purpose: {
          es: "Inserta un nuevo registro indicando qué columnas y valores vas a guardar.",
          en: "Adds a new row by listing target columns and their values.",
        },
        shortExample: "INSERT INTO notas (titulo) VALUES ('Hola');",
        commonMistake: {
          es: "No coincidir la cantidad de columnas con la cantidad de valores.",
          en: "Mismatching the number of listed columns and provided values.",
        },
      },
      {
        id: "sql_update_delete",
        symbol: "UPDATE / DELETE",
        name: { es: "Editar o borrar", en: "Edit or remove" },
        purpose: {
          es: "UPDATE cambia campos de filas existentes; DELETE las elimina definitivamente.",
          en: "UPDATE edits existing rows; DELETE removes them permanently.",
        },
        shortExample: "UPDATE notas SET titulo = 'Listo' WHERE id = 1;",
        commonMistake: {
          es: "Olvidar probar primero la misma condición con SELECT.",
          en: "Skipping a SELECT dry-run with the same WHERE condition first.",
        },
      },
    ],
    interactiveSnippet: {
      language: "sql",
      caption: {
        es: "Toca cada verbo SQL para leer un ejemplo cotidiano de consulta.",
        en: "Tap each SQL keyword to inspect an everyday query.",
      },
      lines: [
        [{ text: "SELECT", tokenId: "sql_select" }, { text: " lesson_id, status FROM learning_progress " }, { text: "WHERE status = 'completed'", tokenId: "sql_where" }, { text: ";" }],
        [{ text: "INSERT INTO", tokenId: "sql_insert" }, { text: " learning_progress (lesson_id, status) VALUES ('symbols-map', 'in_progress');" }],
        [{ text: "UPDATE", tokenId: "sql_update_delete" }, { text: " learning_progress SET status = 'completed' " }, { text: "WHERE lesson_id = 'symbols-map'", tokenId: "sql_where" }, { text: ";" }],
        [{ text: "DELETE", tokenId: "sql_update_delete" }, { text: " FROM learning_progress " }, { text: "WHERE lesson_id = 'borrador-test'", tokenId: "sql_where" }, { text: ";" }],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador: consulta SQL segura vs. consulta peligrosa",
        en: "Comparator: safe SQL vs. dangerous SQL",
      },
      subtitle: {
        es: "Cómo revisar tus datos en Supabase sin llevarte sustos.",
        en: "How to inspect Supabase data without accidents.",
      },
      items: [
        {
          id: "sql-preview",
          label: { es: "Probar antes con SELECT", en: "Preview with SELECT" },
          statusBadge: "SELECT",
          inputTitle: { es: "Paso 1: mirar qué filas coinciden", en: "Step 1: check matching rows" },
          inputCode: `SELECT user_id, lesson_id, status
FROM public.learning_progress
WHERE status = 'completed'
ORDER BY updated_at DESC
LIMIT 5;`,
          outputTitle: { es: "Resultado (solo lectura)", en: "Result (read-only)" },
          outputCode: `| lesson_id                  | status    |
|----------------------------|-----------|
| fundamentals::symbols-map  | completed |
// Nada fue modificado`,
          note: {
            es: "SELECT nunca daña datos: úsalo siempre que quieras confirmar cómo se guarda algo.",
            en: "SELECT never mutates data: use it anytime to confirm what is stored.",
          },
        },
        {
          id: "sql-where-safety",
          label: { es: "Con vs sin WHERE", en: "With vs without WHERE" },
          statusBadge: "WHERE",
          inputTitle: { es: "❌ Peligroso (sin WHERE)", en: "❌ Dangerous (no WHERE)" },
          inputCode: `DELETE FROM public.learning_progress;
-- ¡Borra las filas de TODOS los usuarios!`,
          outputTitle: { es: "✅ Seguro (con WHERE)", en: "✅ Safe (with WHERE)" },
          outputCode: `DELETE FROM public.learning_progress
WHERE user_id = 'u-101' AND lesson_id = 'prueba';
-- Solo borra 1 fila exacta`,
          note: {
            es: "En el SQL Editor de Supabase puedes desactivar errores verificando siempre el WHERE antes de pulsar Run.",
            en: "Always double-check your WHERE clause before hitting Run in Supabase SQL Editor.",
          },
        },
      ],
    },
    interactiveLab: "sql_crud_lab",
    relatedModules: [
      {
        moduleId: "relational-databases-tables-rows-ids",
        reason: {
          es: "Repasa tablas, filas, claves primarias y foráneas.",
          en: "Review tables, rows, primary keys, and foreign keys.",
        },
      },
      {
        moduleId: "frontend-backend-api-db",
        reason: {
          es: "Ve cómo el Backend ejecuta estas consultas cuando llega un GET o POST.",
          en: "See how the Backend runs these queries on GET and POST.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "Antes de ejecutar un DELETE o UPDATE en una base de datos real, ¿qué debes asegurarte de incluir?",
        en: "Before running a DELETE or UPDATE on a real database, what must you always include?",
      },
      options: [
        { es: "Una cláusula WHERE precisa (idealmente probada antes con SELECT).", en: "A precise WHERE clause (ideally previewed first with SELECT)." },
        { es: "Un comentario que diga 'por favor no borres todo'.", en: "A comment saying 'please do not delete everything'." },
        { es: "Quitar los punto y coma del final.", en: "Removing the trailing semicolon." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Exacto: sin WHERE, SQL modifica o borra todas las filas de la tabla sin preguntar.",
        en: "Exact: without WHERE, SQL updates or deletes every row in the table.",
      },
    },
  },

  // 35. Cuentas vs. permisos: sesiones, cookies y RLS explicado fácil
  {
    id: "accounts-sessions-cookies-and-rls",
    order: 35,
    block: 9,
    estimatedMinutes: 10,
    level: "practical",
    title: {
      es: "Cuentas vs. permisos: sesiones, cookies y RLS explicado fácil",
      en: "Accounts vs. permissions: sessions, cookies, and RLS made simple",
    },
    subtitle: {
      es: "Quién eres (autenticación) vs. qué puedes tocar (autorización + Row Level Security).",
      en: "Who you are (authentication) vs. what you can touch (authorization + Row Level Security).",
    },
    summary: {
      es: "Distingue sesiones y cookies seguras HttpOnly, entiende por qué RLS es tu guardia de fila en Supabase y por qué los contadores sensibles deben escribirse solo vía RPC controlada.",
      en: "Understand HttpOnly session cookies, how Supabase RLS guards every row, and why sensitive counters belong inside controlled RPC functions.",
    },
    plainExplanation: {
      es: [
        "En seguridad hay dos preguntas distintas: Autenticación responde '¿quién eres?' (ej. iniciaste sesión y el servidor te entrega una cookie de sesión HttpOnly que el navegador adjunta en cada petición). Autorización responde '¿qué tienes permiso de ver o editar?' (aunque estés logueado, no puedes leer los datos de otra persona).",
        "En Supabase/PostgreSQL, esa autorización vive directo en la base de datos gracias a RLS (Row Level Security): imagina un candado invisible en cada fila que revisa 'auth.uid() = user_id'. Y para datos delicados como el límite diario del Tutor IA, ni siquiera dejas que el usuario modifique su propia fila: usas una función RPC atómica (SECURITY DEFINER) que valida y suma 1 en el servidor.",
      ],
      en: [
        "Security asks two separate questions: Authentication asks 'who are you?' (signing in gives you an HttpOnly session cookie sent automatically by the browser). Authorization asks 'what are you allowed to touch?' (being logged in never grants access to someone else's rows).",
        "In Supabase/PostgreSQL, authorization lives right inside the database via RLS (Row Level Security): an invisible lock on every row checking 'auth.uid() = user_id'. For sensitive counters like daily AI tutor quotas, users shouldn't even edit their own row—use an atomic SECURITY DEFINER RPC function instead.",
      ],
    },
    keyTakeaways: {
      es: [
        "Autenticación = identificar quién eres; Autorización = decidir qué filas puedes leer o editar.",
        "Las cookies HttpOnly protegen tu sesión porque JavaScript del navegador no puede leerlas.",
        "Activa RLS en toda tabla de usuarios y usa RPC controlada para contadores o límites.",
      ],
      en: [
        "Authentication = who you are; Authorization = what rows you may access.",
        "HttpOnly cookies protect sessions because client JS cannot read them.",
        "Enable RLS on every user table and guard counters/quotas behind controlled RPCs.",
      ],
    },
    anatomyTokens: [
      {
        id: "cookie_http",
        symbol: "HttpOnly Cookie",
        name: { es: "Cookie de sesión segura", en: "Secure session cookie" },
        purpose: {
          es: "Guarda tu pase de sesión para que no tengas que escribir contraseña en cada clic, inaccesible para scripts JS.",
          en: "Holds your session pass across clicks while staying hidden from client JavaScript.",
        },
        shortExample: "Set-Cookie: sb-session=...; HttpOnly; Secure",
        commonMistake: {
          es: "Guardar tokens sensibles en localStorage donde cualquier script malicioso puede leerlos.",
          en: "Storing sensitive session tokens in localStorage readable by any script.",
        },
      },
      {
        id: "rls_enable",
        symbol: "ENABLE ROW LEVEL SECURITY",
        name: { es: "Activar RLS", en: "Enable RLS" },
        purpose: {
          es: "Enciende el escudo por fila: por defecto nadie lee ni escribe hasta que definas una política.",
          en: "Turns on row-level filtering: default-deny until explicit policies allow access.",
        },
        shortExample: "ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;",
        commonMistake: {
          es: "Crear una tabla nueva en Supabase y olvidar activar RLS.",
          en: "Creating a new Supabase table and forgetting to enable RLS.",
        },
      },
      {
        id: "rls_policy",
        symbol: "auth.uid() = user_id",
        name: { es: "Política por dueño", en: "Owner-only policy" },
        purpose: {
          es: "Asegura que cada persona vea y edite exclusivamente sus propias filas.",
          en: "Ensures each signed-in user sees and edits strictly their own rows.",
        },
        shortExample: "USING (auth.uid() = user_id)",
        commonMistake: {
          es: "Escribir USING (true) por prisa y dejar los datos de todos expuestos.",
          en: "Writing USING (true) in a hurry and exposing everyone's records.",
        },
      },
      {
        id: "sec_definer",
        symbol: "SECURITY DEFINER",
        name: { es: "Función RPC controlada", en: "Controlled RPC function" },
        purpose: {
          es: "Permite actualizar un contador sensible (como tutor_usage) sin darle al usuario permiso de borrarlo o reiniciarlo.",
          en: "Updates a sensitive counter (like tutor_usage) without letting users edit or reset it directly.",
        },
        shortExample: "SET search_path = ''",
        commonMistake: {
          es: "Dejar permisos EXECUTE abiertos a anon o PUBLIC en funciones privilegiadas.",
          en: "Leaving EXECUTE open to anon or PUBLIC on privileged functions.",
        },
      },
    ],
    interactiveSnippet: {
      language: "sql",
      caption: {
        es: "Toca cada regla para ver cómo RLS protege tus datos en Supabase.",
        en: "Tap each rule to see how RLS shields user data in Supabase.",
      },
      lines: [
        [{ text: "ALTER TABLE public.learning_progress " }, { text: "ENABLE ROW LEVEL SECURITY", tokenId: "rls_enable" }, { text: ";" }],
        [{ text: "CREATE POLICY own_rows ON public.learning_progress" }],
        [{ text: "  FOR SELECT TO authenticated USING (" }, { text: "auth.uid() = user_id", tokenId: "rls_policy" }, { text: ");" }],
        [{ text: "-- Sesión en navegador vía " }, { text: "HttpOnly Cookie", tokenId: "cookie_http" }],
        [{ text: "-- Contadores sensibles vía RPC " }, { text: "SECURITY DEFINER", tokenId: "sec_definer" }],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador: tabla con RLS vs. tabla desprotegida",
        en: "Comparator: RLS-protected vs. unprotected table",
      },
      subtitle: {
        es: "Qué pasa si Ana intenta pedir los datos de Luis cambiando el user_id en la petición.",
        en: "What happens if Ana requests Luis's rows by tampering with user_id.",
      },
      items: [
        {
          id: "rls-protection",
          label: { es: "Intento de leer datos ajenos", en: "Reading someone else's row" },
          statusBadge: "RLS",
          inputTitle: { es: "Petición de Ana pidiendo user_id de Luis", en: "Ana asks for Luis's user_id" },
          inputCode: `SELECT * FROM public.learning_progress
WHERE user_id = 'id-de-luis';`,
          outputTitle: { es: "Respuesta con RLS activo", en: "Response with RLS enabled" },
          outputCode: `auth.uid() ('id-de-ana') != 'id-de-luis'
-> 0 filas devueltas (protegido directo en BD)`,
          note: {
            es: "Incluso si hay un descuido en el Frontend, PostgreSQL bloquea la fuga desde la base.",
            en: "Even if the Frontend slips up, PostgreSQL blocks the leak at the source.",
          },
        },
        {
          id: "rpc-counter",
          label: { es: "Reiniciar cuota diaria", en: "Resetting daily quota" },
          statusBadge: "RPC",
          inputTitle: { es: "Usuario intenta editar tutor_usage", en: "User tries editing tutor_usage" },
          inputCode: `UPDATE public.tutor_usage SET requests_count = 0;`,
          outputTitle: { es: "Con migración 002 aplicada", en: "With migration 002 applied" },
          outputCode: `ERROR: permission denied for table tutor_usage
// Solo puede consumir +1 vía consume_tutor_usage()`,
          note: {
            es: "Justo ese patrón protege la cuota del Tutor IA en Kubo.",
            en: "That exact pattern protects Kubo's AI tutor quota.",
          },
        },
      ],
    },
    relatedModules: [
      {
        moduleId: "basic-sql-select-insert-update-delete",
        reason: {
          es: "Repasa SELECT, UPDATE y DELETE para leer políticas SQL con soltura.",
          en: "Review SELECT, UPDATE, and DELETE to read SQL policies easily.",
        },
      },
      {
        moduleId: "basic-security-backups",
        reason: {
          es: "Refuerza el cuidado de contraseñas con hash y secretos fuera de Git.",
          en: "Reinforce hashed passwords and secret hygiene.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "¿Qué garantiza Row Level Security (RLS) con USING (auth.uid() = user_id) en Supabase?",
        en: "What does Row Level Security (RLS) with USING (auth.uid() = user_id) guarantee in Supabase?",
      },
      options: [
        { es: "Que cada usuario autenticado solo pueda ver las filas cuyo dueño coincide con su propio ID.", en: "Each signed-in user can only see rows matching their own user ID." },
        { es: "Que cualquier persona sin cuenta pueda editar toda la base.", en: "Anyone without an account can edit the full database." },
        { es: "Que el sitio nunca necesite HTTPS.", en: "The site no longer needs HTTPS." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Exacto: RLS actúa como un filtro obligatorio en cada fila directo dentro de PostgreSQL.",
        en: "Exact: RLS enforces per-row ownership directly inside PostgreSQL.",
      },
    },
  },

  // 36. De localhost a internet: qué hacen GitHub, Vercel y el build
  {
    id: "localhost-to-internet-github-vercel-build",
    order: 36,
    block: 9,
    estimatedMinutes: 9,
    level: "practical",
    title: {
      es: "De localhost a internet: qué hacen GitHub, Vercel y el build",
      en: "From localhost to the Internet: what GitHub, Vercel, and the build do",
    },
    subtitle: {
      es: "Por qué npm run dev puede funcionar y npm run build fallar — y cómo se publica en HTTPS.",
      en: "Why npm run dev can pass while npm run build fails—and how HTTPS deploys work.",
    },
    summary: {
      es: "Sigue el viaje completo de un cambio desde tu PC hasta una URL real: git push a GitHub, npm run build en Vercel, Preview vs Production y rollback rápido.",
      en: "Follow a code change from your laptop to a live URL: git push to GitHub, npm run build on Vercel, Preview vs Production, and fast rollbacks.",
    },
    plainExplanation: {
      es: [
        "Tu proyecto pasa por tres estaciones para llegar al mundo: en tu PC pruebas rápido con npm run dev (modo desarrollo, indulgente y con recarga al vuelo). Cuando guardas un commit y haces git push, GitHub recibe el código actualizado en la nube como una bóveda central.",
        "Ahí entra Vercel: detecta el push, ejecuta npm run build (que revisa TODOS los tipos TypeScript, empaqueta y optimiza la app para producción) y si pasa sin errores publica una URL HTTPS. Si subes una rama de prueba te da una Preview URL; si subes a main reemplaza la app real en Producción. Si el build falla, Vercel protege tu sitio anterior sin tumbarlo.",
      ],
      en: [
        "Your code travels through three stations to reach real users: locally you iterate fast with npm run dev (lenient dev mode with hot reload). Pushing a commit sends your updated files to GitHub as the central vault.",
        "Vercel watches GitHub, runs npm run build (full TypeScript check, bundling, and optimization), and publishes an HTTPS URL only if it succeeds. Feature branches earn Preview URLs; main updates Production. If the build fails, your previous live site stays safely online.",
      ],
    },
    keyTakeaways: {
      es: [
        "Corre siempre npm run build en tu PC antes de hacer push: atrapa errores que npm run dev oculta.",
        "GitHub guarda el código; Vercel construye (build) y sirve la app en HTTPS.",
        "Preview URL = pruebas privadas en una rama; Production = URL real de tus usuarios.",
      ],
      en: [
        "Always run npm run build locally before pushing—it catches strict issues dev mode ignores.",
        "GitHub stores source code; Vercel builds and hosts the live HTTPS app.",
        "Preview URL = safe branch testing; Production = live site for real users.",
      ],
    },
    anatomyTokens: [
      {
        id: "cmd_push",
        symbol: "git push",
        name: { es: "Subir a GitHub", en: "Push to GitHub" },
        purpose: {
          es: "Envía tus commits locales a GitHub y despierta el despliegue automático en Vercel.",
          en: "Uploads your local commits to GitHub and triggers Vercel's automatic deploy.",
        },
        shortExample: "git push origin main",
        commonMistake: {
          es: "Hacer git push sin haber corrido typecheck/build y descubrir el error en el deploy.",
          en: "Pushing without running typecheck/build and discovering errors on deploy.",
        },
      },
      {
        id: "cmd_build",
        symbol: "npm run build",
        name: { es: "Construcción de producción", en: "Production build" },
        purpose: {
          es: "Compila, revisa TypeScript en todas las páginas y genera el paquete optimizado (y Service Worker).",
          en: "Compiles, typechecks every route, and outputs optimized assets (plus Service Worker).",
        },
        shortExample: "npm run build",
        commonMistake: {
          es: "Pensar que 'funciona en localhost' garantiza que el build de producción pasará.",
          en: "Assuming 'works in dev' guarantees a clean production build.",
        },
      },
      {
        id: "preview_url",
        symbol: "Preview URL",
        name: { es: "Enlace de prueba", en: "Preview URL" },
        purpose: {
          es: "Cada rama distinta de main genera una dirección temporal HTTPS para probar en celular sin afectar producción.",
          en: "Every non-main branch gets a temporary HTTPS link for phone testing without touching live users.",
        },
        shortExample: "https://kubo-git-feat.vercel.app",
        commonMistake: {
          es: "Probar cambios experimentales directo sobre main sin usar una rama primero.",
          en: "Testing risky changes straight on main instead of a branch preview.",
        },
      },
      {
        id: "prod_https",
        symbol: "Production HTTPS",
        name: { es: "App publicada", en: "Live production" },
        purpose: {
          es: "La dirección oficial con candado HTTPS que abre igual en computador y celular desde cualquier red.",
          en: "The official HTTPS URL accessible on desktop and mobile from any network.",
        },
        shortExample: "https://tu-app.vercel.app",
        commonMistake: {
          es: "Olvidar configurar las variables de entorno en Vercel al publicar por primera vez.",
          en: "Forgetting to configure env vars in Vercel on your first deploy.",
        },
      },
    ],
    interactiveSnippet: {
      language: "bash",
      caption: {
        es: "Toca cada paso del viaje desde tu computador hasta Internet.",
        en: "Tap each stage from your laptop out to the live Internet.",
      },
      lines: [
        [{ text: "npm run build          # ", tokenId: "cmd_build" }, { text: "valida todo en local" }],
        [{ text: "git push origin main   # ", tokenId: "cmd_push" }, { text: "sube commits a GitHub" }],
        [{ text: "# Rama extra  -> " }, { text: "Preview URL", tokenId: "preview_url" }, { text: " (pruebas seguras)" }],
        [{ text: "# Rama main   -> " }, { text: "Production HTTPS", tokenId: "prod_https" }, { text: " (app pública)" }],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador: npm run dev vs. npm run build",
        en: "Comparator: npm run dev vs. npm run build",
      },
      subtitle: {
        es: "Por qué siempre conviene validar el build antes de subir.",
        en: "Why running build before pushing saves deploy failures.",
      },
      items: [
        {
          id: "dev-vs-build",
          label: { es: "dev vs build", en: "dev vs build" },
          statusBadge: "build",
          inputTitle: { es: "Modo desarrollo (npm run dev)", en: "Dev mode (npm run dev)" },
          inputCode: `Compila solo la página que visitas
Permite 'unsafe-eval' solo en dev (Fast Refresh)
Service Worker PWA desactivado`,
          outputTitle: { es: "Modo producción (npm run build)", en: "Production build" },
          outputCode: `Revisa TODAS las páginas + TypeScript estricto
CSP estricta sin 'unsafe-eval'
Genera Service Worker offline y bundle optimizado`,
          note: {
            es: "Un error en una página que no abriste durante dev sí salta al correr npm run build.",
            en: "Errors in routes you didn't click during dev show up during npm run build.",
          },
        },
        {
          id: "failed-deploy",
          label: { es: "Si falla el deploy", en: "If a deploy fails" },
          statusBadge: "seguro",
          inputTitle: { es: "Build falla en Vercel", en: "Build fails on Vercel" },
          inputCode: `Type error: Property 'foo' does not exist`,
          outputTitle: { es: "Qué pasa con tus usuarios", en: "What users see" },
          outputCode: `Tu versión anterior sigue 100% online sin caerse.
Corriges el error local, pruebas npm run build y vuelves a hacer push.`,
          note: {
            es: "Los despliegues modernos son atómicos: nunca reemplazan la versión sana por una rota.",
            en: "Modern deploys are atomic: a broken build never replaces your healthy live app.",
          },
        },
      ],
    },
    interactiveLab: "deploy_pipeline_lab",
    relatedModules: [
      {
        moduleId: "internet-domains-ports-cache",
        reason: {
          es: "Conecta localhost:3000 con dominios reales y candado HTTPS.",
          en: "Connect localhost:3000 with real domains and HTTPS.",
        },
      },
      {
        moduleId: "private-keys-env-local-apis-ai",
        reason: {
          es: "Asegúrate de cargar las variables de servidor en Vercel antes de publicar.",
          en: "Remember to load server env vars in Vercel before launching.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "Estás a punto de hacer push a main en GitHub para que Vercel publique. ¿Qué pasa si el build de Vercel falla por un error de TypeScript?",
        en: "You push to main on GitHub to deploy on Vercel, and the build fails on a TypeScript error. What happens?",
      },
      options: [
        { es: "La versión anterior sana sigue publicada y el deploy fallido no la reemplaza.", en: "The previous healthy version stays live; the broken build never replaces it." },
        { es: "Se borra tu repositorio en GitHub.", en: "Your GitHub repository is deleted." },
        { es: "Todos los usuarios ven una página rota permanentemente.", en: "All users are stuck with a broken site permanently." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Correcto: los builds atómicos protegen producción y solo cambian el tráfico cuando el nuevo build termina bien.",
        en: "Correct: atomic deploys protect production and only switch traffic after a clean build.",
      },
    },
  },

  // 37. Depurar en el navegador: DevTools, Console, Network y caché PWA
  {
    id: "browser-debugging-devtools-network-pwa-cache",
    order: 37,
    block: 9,
    estimatedMinutes: 9,
    level: "practical",
    title: {
      es: "Depurar en el navegador: DevTools, Console, Network y caché PWA",
      en: "Browser debugging: DevTools, Console, Network, and PWA cache",
    },
    subtitle: {
      es: "Las 3 pestañas de F12 que resuelven 9 de cada 10 misterios: Console, Network y Application.",
      en: "The 3 F12 tabs that solve 9 out of 10 mysteries: Console, Network, and Application.",
    },
    summary: {
      es: "Usa DevTools (F12) con método: lee errores JS/CSP en Console, inspecciona códigos HTTP y JSON en Network, y revisa IndexedDB o Service Worker en Application.",
      en: "Use DevTools (F12) systematically: spot JS/CSP errors in Console, inspect HTTP statuses/JSON in Network, and check IndexedDB or Service Workers in Application.",
    },
    plainExplanation: {
      es: [
        "Cuando un botón no responde o un dato no aparece, no adivines a ciegas: abre DevTools pulsando F12 (o clic derecho → Inspeccionar). Con solo tres pestañas resuelves casi todo: Console te muestra errores rojos de JavaScript o bloqueos de seguridad (CSP); Network te deja ver cada llamada a API con su código (200, 401, 404, 500) y el JSON exacto que regresó.",
        "La tercera joya es la pestaña Application: ahí viven tus datos locales de IndexedDB, el manifest y el Service Worker de la PWA. Si acabas de cambiar un diseño o un favicon y ves la versión vieja, revisa si el Service Worker está reteniendo caché antigua o pulsa Ctrl + F5 / 'Update on reload'.",
      ],
      en: [
        "When a button freezes or data disappears, stop guessing and open DevTools with F12 (or right-click → Inspect). Three tabs solve almost everything: Console shows red JS or CSP errors; Network reveals every API call with its status (200, 401, 404, 500) and JSON payload.",
        "The third gem is the Application tab: it shows IndexedDB records, the manifest, and your PWA's Service Worker. Whenever an updated layout or favicon still looks old, check whether a Service Worker holds stale cache or hit Ctrl + F5 / 'Update on reload'.",
      ],
    },
    keyTakeaways: {
      es: [
        "Console (F12): errores de React, variables undefined y bloqueos CSP.",
        "Network: filtra por Fetch/XHR para revisar status HTTP, petición enviada y JSON devuelto.",
        "Application: inspecciona IndexedDB y el Service Worker cuando una PWA muestre caché vieja.",
      ],
      en: [
        "Console (F12): React errors, undefined values, and CSP blocks.",
        "Network: filter Fetch/XHR to inspect HTTP status, request body, and JSON response.",
        "Application: inspect IndexedDB and Service Worker when a PWA shows stale cache.",
      ],
    },
    anatomyTokens: [
      {
        id: "dt_console",
        symbol: "Console",
        name: { es: "Pestaña Console", en: "Console tab" },
        purpose: {
          es: "Muestra errores de JavaScript, advertencias de hidratación y bloqueos de políticas CSP.",
          en: "Displays JS errors, hydration warnings, and CSP policy blocks.",
        },
        shortExample: "Uncaught EvalError / TypeError",
        commonMistake: {
          es: "Intentar arreglar un botón 'congelado' sin abrir Console primero.",
          en: "Debugging a frozen button without checking Console first.",
        },
      },
      {
        id: "dt_network",
        symbol: "Network",
        name: { es: "Pestaña Network", en: "Network tab" },
        purpose: {
          es: "Enseña cada petición (fetch) con su estado HTTP, tiempo y respuesta JSON real.",
          en: "Logs every fetch request with HTTP status, latency, and actual JSON reply.",
        },
        shortExample: "POST /api/tutor -> 429 Too Many Requests",
        commonMistake: {
          es: "Suponer que la API falló sin mirar si devolvió 401, 404, 429 o 500.",
          en: "Guessing why an API failed without checking if it returned 401, 404, 429, or 500.",
        },
      },
      {
        id: "dt_application",
        symbol: "Application",
        name: { es: "Pestaña Application", en: "Application tab" },
        purpose: {
          es: "Permite ver tus tablas de IndexedDB, el manifest y actualizar/limpiar el Service Worker.",
          en: "Lets you inspect IndexedDB stores, manifest, and update/clear Service Workers.",
        },
        shortExample: "Application -> Storage -> IndexedDB",
        commonMistake: {
          es: "Borrar todos los datos del sitio sin exportar primero un respaldo JSON de tu progreso.",
          en: "Clearing all site data without exporting a JSON backup of local progress first.",
        },
      },
      {
        id: "dt_mobile",
        symbol: "Toggle Device (Ctrl+Shift+M)",
        name: { es: "Vista móvil", en: "Mobile viewport" },
        purpose: {
          es: "Simula pantallas pequeñas (360 px) para detectar botones cortados o scroll horizontal.",
          en: "Simulates narrow screens (360 px) to catch clipped buttons or horizontal overflow.",
        },
        shortExample: "360 × 800 px",
        commonMistake: {
          es: "Probar solo en monitor grande y descubrir en el celular que el menú se desborda.",
          en: "Testing only on desktop and discovering mobile overflow after launch.",
        },
      },
    ],
    interactiveSnippet: {
      language: "bash",
      caption: {
        es: "Checklist rápido de 30 segundos al abrir F12 (DevTools).",
        en: "A 30-second diagnostic checklist inside F12 (DevTools).",
      },
      lines: [
        [{ text: "1. " }, { text: "Console", tokenId: "dt_console" }, { text: "      -> ¿hay líneas rojas (JS / CSP)?" }],
        [{ text: "2. " }, { text: "Network", tokenId: "dt_network" }, { text: "      -> ¿código 200, 404, 429 o 500?" }],
        [{ text: "3. " }, { text: "Application", tokenId: "dt_application" }, { text: "  -> IndexedDB y caché del Service Worker" }],
        [{ text: "4. " }, { text: "Ctrl+Shift+M", tokenId: "dt_mobile" }, { text: " -> probar en ancho 360 px" }],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador: síntoma visible vs. pestaña que revela la causa",
        en: "Comparator: visible symptom vs. tab that reveals the cause",
      },
      subtitle: {
        es: "A dónde mirar primero según lo que ves en pantalla.",
        en: "Where to look first based on what broke.",
      },
      items: [
        {
          id: "frozen-ui",
          label: { es: "Botones congelados", en: "Frozen buttons" },
          statusBadge: "Console",
          inputTitle: { es: "Síntoma", en: "Symptom" },
          inputCode: `Haces clic en modo oscuro o idioma y no responde nada`,
          outputTitle: { es: "Pista exacta en Console", en: "Exact clue in Console" },
          outputCode: `Uncaught EvalError: CSP blocked 'unsafe-eval'
// React nunca terminó de hidratar la página`,
          note: {
            es: "Un solo error rojo al inicio puede congelar todos los botones interactivos de la pantalla.",
            en: "One red error at startup can freeze every interactive button on the page.",
          },
        },
        {
          id: "stale-pwa",
          label: { es: "Veo versión vieja", en: "Still seeing old version" },
          statusBadge: "Application",
          inputTitle: { es: "Síntoma", en: "Symptom" },
          inputCode: `Cambiaste el favicon o un color, pero sigue saliendo el anterior`,
          outputTitle: { es: "Dónde limpiarlo", en: "Where to refresh" },
          outputCode: `1. Recarga forzada: Ctrl + F5
2. DevTools -> Application -> Service Workers -> Update`,
          note: {
            es: "Los navegadores cachean favicons y archivos de PWA con fuerza para ahorrar datos.",
            en: "Browsers cache favicons and PWA assets aggressively to save bandwidth.",
          },
        },
      ],
    },
    relatedModules: [
      {
        moduleId: "internet-domains-ports-cache",
        reason: {
          es: "Repasa qué es la caché del navegador y para qué sirve Ctrl + F5.",
          en: "Review browser caching and why Ctrl + F5 forces a fresh fetch.",
        },
      },
      {
        moduleId: "design-for-real-people-pwa",
        reason: {
          es: "Conecta el Service Worker y los 44 px táctiles con la vista móvil de DevTools.",
          en: "Connect Service Workers and 44px targets with DevTools mobile view.",
        },
      },
      {
        moduleId: "async-await-loading-network-errors",
        reason: {
          es: "Mira las respuestas 404/500 que revisas con res.ok directo en Network.",
          en: "Inspect the exact 404/500 replies you guard with res.ok in Network.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "Una llamada fetch() no está cargando datos. ¿Qué pestaña de DevTools (F12) te muestra el código HTTP exacto (404, 429, 500) y el JSON de respuesta?",
        en: "A fetch() call isn't loading data. Which DevTools (F12) tab shows the exact HTTP status (404, 429, 500) and JSON reply?",
      },
      options: [
        { es: "Network (filtrando por Fetch/XHR).", en: "Network (filtering Fetch/XHR)." },
        { es: "Solo el administrador de tareas de Windows.", en: "Only Windows Task Manager." },
        { es: "La carpeta de descargas del computador.", en: "The computer's Downloads folder." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Exacto: Network registra cada petición con su cabecera, cuerpo enviado, código de estado y respuesta JSON.",
        en: "Exact: Network records each request's headers, payload, status code, and JSON response.",
      },
    },
  },

  // 38. Probar, pedir ayuda a una IA y lanzar tu primera versión (MVP)
  {
    id: "test-ai-workflow-and-launch-mvp",
    order: 38,
    block: 9,
    estimatedMinutes: 9,
    level: "practical",
    title: {
      es: "Probar, pedir ayuda a una IA y lanzar tu primera versión (MVP)",
      en: "Testing, working with AI, and shipping your first version (MVP)",
    },
    subtitle: {
      es: "Verifica con calma, colabora con IA sin ceder el control y publica algo pequeño que funcione.",
      en: "Verify calmly, collaborate with AI without losing control, and ship something small that works.",
    },
    summary: {
      es: "Cierra Fundamentos con un método real de lanzamiento: correr typecheck/test/build, probar en móvil/oscuro, revisar cambios propuestos por IA y lanzar tu MVP para iterar.",
      en: "Finish Fundamentals with a real shipping routine: run typecheck/test/build, test mobile/dark mode, review AI diffs, and launch your MVP.",
    },
    plainExplanation: {
      es: [
        "Un MVP (Producto Mínimo Viable) no es una app descuidada ni a medias: es la versión más pequeña y útil que ya resuelve el problema principal y puedes mostrarle a personas reales. Esperar a 'tener 100 funciones perfectas' es la forma más común de no publicar nunca.",
        "Antes de lanzar cada versión, sigue un ritual corto de 4 pasos: 1) corre typecheck, test y build; 2) prueba los flujos principales en celular y modo oscuro/claro; 3) confirma que .env.local no está en git status; y 4) si usaste una IA para ayudarte, revisa el diff (qué cambió), asegúrate de entenderlo y verifica cada afirmación ejecutando el proyecto.",
      ],
      en: [
        "An MVP (Minimum Viable Product) is not sloppy or broken: it is the smallest useful version that solves the core problem and reaches real users. Waiting for '100 perfect features' is the quickest way to never ship.",
        "Run a short 4-step launch ritual before every release: 1) run typecheck, test, and build; 2) test core flows on mobile and dark/light mode; 3) verify .env.local stays out of git status; and 4) whenever an AI helps write code, inspect the diff, understand it, and verify it by running the app.",
      ],
    },
    keyTakeaways: {
      es: [
        "Un MVP pequeño y funcional vale más que una idea gigante sin publicar.",
        "La tríada antes de hacer commit/push: typecheck + test + build (y revisión visual móvil/oscuro).",
        "Con IA: da contexto claro + restricciones concretas (no tocar .env ni BD) y revisa siempre el diff.",
      ],
      en: [
        "A small working MVP beats a giant unpublished idea.",
        "Pre-push trio: typecheck + test + build (plus mobile/dark visual check).",
        "With AI: share clear context + explicit constraints (don't touch .env/DB) and always inspect the diff.",
      ],
    },
    anatomyTokens: [
      {
        id: "mvp_scope",
        symbol: "MVP",
        name: { es: "Alcance mínimo útil", en: "Minimum useful scope" },
        purpose: {
          es: "Reúne solo lo esencial para que una persona pruebe tu idea hoy y te dé retroalimentación real.",
          en: "Includes just what is needed for someone to try your idea today and give real feedback.",
        },
        shortExample: "v1: leer + completar + guardar progreso",
        commonMistake: {
          es: "Sumar pagos, notificaciones y 10 extras antes de lanzar la primera versión usable.",
          en: "Adding billing, notifications, and 10 extras before shipping v1.",
        },
      },
      {
        id: "verify_trio",
        symbol: "typecheck / test / build",
        name: { es: "Verificación antes de lanzar", en: "Pre-launch checks" },
        purpose: {
          es: "Comprueba tipos, lógica automática y compilación de producción en menos de un minuto.",
          en: "Checks types, automated tests, and production bundling in under a minute.",
        },
        shortExample: "npm run typecheck; npm test; npm run build",
        commonMistake: {
          es: "Saltarse las pruebas porque 'solo cambié una línea'.",
          en: "Skipping checks because 'it was only one line'.",
        },
      },
      {
        id: "ai_prompt",
        symbol: "Contexto + Reglas",
        name: { es: "Pedir ayuda a una IA", en: "Prompting AI clearly" },
        purpose: {
          es: "Indica ruta, archivo, error exacto, resultado esperado y qué archivos NO debe tocar.",
          en: "Name the route, file, exact error, expected behavior, and off-limits files.",
        },
        shortExample: "No toques .env.local ni migraciones SQL; no hagas commit.",
        commonMistake: {
          es: "Pegar secretos reales o aceptar 15 archivos cambiados sin revisar git diff.",
          en: "Pasting live secrets or accepting 15 edited files without checking git diff.",
        },
      },
      {
        id: "git_review",
        symbol: "git status / diff",
        name: { es: "Revisión humana final", en: "Final human review" },
        purpose: {
          es: "Te confirma qué archivos se tocaron y que no se coló nada accidental antes del commit.",
          en: "Confirms which files changed and keeps accidental edits out of your commit.",
        },
        shortExample: "git status --short && git diff",
        commonMistake: {
          es: "Ejecutar git add . a ciegas sin mirar la lista de cambios.",
          en: "Blindly running git add . without reading the changed file list.",
        },
      },
    ],
    interactiveSnippet: {
      language: "bash",
      caption: {
        es: "Toca cada paso del ritual final para publicar tu MVP con tranquilidad.",
        en: "Tap each step in the final MVP launch ritual.",
      },
      lines: [
        [{ text: "# 1. Enfoca tu " }, { text: "MVP", tokenId: "mvp_scope" }, { text: " en lo esencial que funciona" }],
        [{ text: "# 2. Pide apoyo a IA con " }, { text: "Contexto + Reglas", tokenId: "ai_prompt" }],
        [{ text: "npm run typecheck; npm test; npm run build  # ", tokenId: "verify_trio" }, { text: "sin errores" }],
        [{ text: "git status --short && git diff              # ", tokenId: "git_review" }, { text: "sin .env.local" }],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador: lanzar a ciegas vs. lanzar con método MVP",
        en: "Comparator: shipping blindly vs. MVP routine",
      },
      subtitle: {
        es: "Así conviertes una idea en un producto real que puedes seguir mejorando.",
        en: "How you turn an idea into a live app you can keep improving.",
      },
      items: [
        {
          id: "ai-prompt-compare",
          label: { es: "Buen vs mal prompt", en: "Good vs weak prompt" },
          statusBadge: "IA",
          inputTitle: { es: "❌ Vago y riesgoso", en: "❌ Vague & risky" },
          inputCode: `"No funciona mi app, arréglala toda."
(+ pegando .env.local real)`,
          outputTitle: { es: "✅ Claro y acotado", en: "✅ Clear & bounded" },
          outputCode: `"En /fundamentals modo oscuro el botón activo tiene poco contraste.
No toques .env.local ni SQL. No hagas commit.
Al terminar ejecuta typecheck, test y build."`,
          note: {
            es: "Cuanto más concreto el objetivo y los límites, más limpia y segura será la solución.",
            en: "The clearer the goal and boundaries, the cleaner and safer the result.",
          },
        },
        {
          id: "mvp-release",
          label: { es: "Lista antes de publicar", en: "Pre-launch list" },
          statusBadge: "MVP",
          inputTitle: { es: "Comprobaciones mínimas", en: "Minimum checks" },
          inputCode: `1. typecheck + test + build en verde
2. Revisión en móvil (360 px) y modo oscuro/claro
3. git status sin secretos ni archivos extra
4. Variables privadas cargadas en Vercel`,
          outputTitle: { es: "Resultado al publicar", en: "Launch outcome" },
          outputCode: `App online en HTTPS lista para tus primeros usuarios.
Iteras con comentarios reales en vez de suponer.`,
          note: {
            es: "¡Felicitaciones! Completaste los 38 módulos de Fundamentos en Kubo.",
            en: "Congrats! You reached the end of all 38 Kubo Fundamentals modules.",
          },
        },
      ],
    },
    interactiveLab: "mvp_launch_lab",
    relatedModules: [
      {
        moduleId: "survival-tech-english-unblock",
        reason: {
          es: "Repasa qué copiar de un error al pedir ayuda a una IA.",
          en: "Review what error details to copy safely when asking AI.",
        },
      },
      {
        moduleId: "project-folder-map",
        reason: {
          es: "Revisa la separación de carpetas para seguir haciendo crecer tu MVP ordenado.",
          en: "Check folder separation to grow your MVP cleanly.",
        },
      },
      {
        moduleId: "localhost-to-internet-github-vercel-build",
        reason: {
          es: "Repasa el flujo GitHub → Build → Preview / Production en Vercel.",
          en: "Review the GitHub → Build → Preview / Production flow on Vercel.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "¿Cuál es la mejor definición de un MVP (Producto Mínimo Viable) listo para lanzar?",
        en: "Which best defines a launch-ready MVP (Minimum Viable Product)?",
      },
      options: [
        { es: "La versión más pequeña y funcional que ya resuelve el problema principal y pasó tus pruebas básicas.", en: "The smallest working version that solves the core problem and passes your basic checks." },
        { es: "Una idea en papel con 50 funciones pendientes que aún no compila.", en: "A paper plan with 50 unfinished features that does not build yet." },
        { es: "Subir el proyecto saltándose typecheck, pruebas y revisión de .env.local.", en: "Shipping while skipping typecheck, tests, and .env.local checks." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Exacto: lanzar un MVP pequeño y verificado te permite aprender de personas reales y mejorar paso a paso.",
        en: "Exact: shipping a small verified MVP lets you learn from real users and iterate steadily.",
      },
    },
  },
];
