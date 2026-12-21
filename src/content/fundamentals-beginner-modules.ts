import type { FundamentalsModule } from "./fundamentals-types";

// ---------------------------------------------------------------------------
// Bloque 0 — Antes de tu primera línea de código (órdenes 1..4)
// Bloque 7 — Criterio práctico, seguridad y diseño real (órdenes 17..20)
// ---------------------------------------------------------------------------

export const BLOCK_0_MODULES: readonly FundamentalsModule[] = [
  // 1. Tu computador por dentro (archivos, rutas y extensiones)
  {
    id: "computer-inside-files-paths",
    order: 1,
    block: 0,
    estimatedMinutes: 8,
    level: "basic",
    title: {
      es: "Tu computador por dentro (archivos, rutas y extensiones)",
      en: "Your computer inside (files, paths, and extensions)",
    },
    subtitle: {
      es: "Rutas, archivos ocultos, extensiones escondidas y qué hacen RAM, disco y procesador.",
      en: "Paths, hidden files, hidden extensions, and what RAM, disk, and CPU do.",
    },
    summary: {
      es: "Entiende la carpeta raíz, rutas absolutas vs. relativas, archivos que empiezan con punto (.env, .gitignore), extensiones ocultas en Windows y las analogías de RAM, disco y CPU.",
      en: "Understand root folders, absolute vs. relative paths, dot-files (.env, .gitignore), Windows hidden extensions, and RAM, disk, and CPU analogies.",
    },
    plainExplanation: {
      es: [
        "Antes de escribir código conviene entender dónde viven tus archivos. Imagina tu disco como un archivador gigante: la carpeta raíz (C:\\ en Windows o / en Mac/Linux) es el mueble principal donde nacen todas las carpetas. Una ruta absoluta es la dirección completa desde la calle (ej. C:\\proyectos\\mi-app\\notas.txt). Una ruta relativa es una indicación desde el cuarto donde ya estás parado (ej. ./notas.txt significa 'aquí mismo' y ../ sube un nivel).",
        "Algunas piezas importantes son invisibles a primera vista. Los archivos que empiezan con punto (.env, .gitignore) son archivos de configuración ocultos, como notas internas pegadas dentro del archivador. Además, Windows suele ocultar el .txt al final de los nombres para que se vean 'bonitos', lo que hace que mucha gente cree sin querer un archivo llamado app.js.txt pensando que es código.",
        "Cuando abres un programa, tres piezas trabajan en equipo: el disco (SSD/HDD) es el archivador donde todo queda guardado aunque apagues el PC; la RAM es tu escritorio temporal donde pones lo que estás usando ahora mismo; y el procesador (CPU) es la persona que lee las instrucciones y hace las cuentas a toda velocidad.",
      ],
      en: [
        "Before writing code, it helps to know where your files live. Think of your drive as a giant filing cabinet: the root folder (C:\\ on Windows or / on Mac/Linux) is the cabinet itself. An absolute path is the full street address (e.g. C:\\proyectos\\mi-app\\notes.txt). A relative path gives directions from the folder you are already standing in (e.g. ./notes.txt means 'right here' and ../ goes up one folder).",
        "Some important files stay out of sight at first glance. Files starting with a dot (.env, .gitignore) are hidden configuration files, like internal labels tucked inside a folder. Windows also hides known extensions like .txt by default, which tricks beginners into creating script.js.txt when they thought they created script.js.",
        "When you open a program, three parts team up: the disk (SSD/HDD) is the filing cabinet where files survive power-off; RAM is your workbench holding what you are actively using right now; and the CPU is the worker reading instructions and doing the math rapidly.",
      ],
    },
    keyTakeaways: {
      es: [
        "La carpeta raíz es el punto cero (C:\\ o /); desde allí cuelga todo tu sistema.",
        "Ruta absoluta = dirección completa; ruta relativa (./ o ../) = dirección desde donde estás parado.",
        "Los archivos con punto (.env, .gitignore) son configuraciones reales aunque el explorador los esconda.",
        "Activa 'Extensiones de nombre de archivo' en Windows para evitar dobles extensiones como script.js.txt.",
        "Analogía rápida: Disco = archivador permanente · RAM = escritorio temporal · CPU = quien ejecuta el trabajo.",
      ],
      en: [
        "The root folder is ground zero (C:\\ or /); every other folder hangs under it.",
        "Absolute path = full address; relative path (./ or ../) = directions from where you stand.",
        "Dot-files (.env, .gitignore) are real config files even if your file manager hides them.",
        "Turn on 'File name extensions' in Windows to avoid accidental script.js.txt files.",
        "Quick analogy: Disk = permanent filing cabinet · RAM = temporary desk · CPU = worker executing steps.",
      ],
    },
    anatomyTokens: [
      {
        id: "root_folder",
        symbol: "C:\\ o /",
        name: { es: "Carpeta raíz", en: "Root folder" },
        purpose: {
          es: "Es el nivel más alto del disco donde empiezan todas las demás carpetas.",
          en: "The top-level folder on a drive where all other folders live.",
        },
        shortExample: "C:\\proyectos\\mi-app\n/home/ana/proyectos",
        commonMistake: {
          es: "Guardar proyectos sueltos en el Escritorio o Descargas llenos de espacios y tildes.",
          en: "Dumping projects inside Desktop or Downloads with messy spaces in folder names.",
        },
      },
      {
        id: "abs_path",
        symbol: "C:\\proyectos\\...",
        name: { es: "Ruta absoluta", en: "Absolute path" },
        purpose: {
          es: "Da la ubicación completa desde la raíz. Funciona sin importar en qué carpeta estés.",
          en: "Gives the complete location from root. Works regardless of your current folder.",
        },
        shortExample: "C:\\proyectos\\kubo\\src\\app.js",
        commonMistake: {
          es: "Pegar una ruta absoluta de tu PC en el código: fallará en la computadora de otra persona.",
          en: "Hardcoding your personal absolute path in code: it breaks on anyone else's computer.",
        },
      },
      {
        id: "rel_path",
        symbol: "./archivo",
        name: { es: "Ruta relativa", en: "Relative path" },
        purpose: {
          es: "Señala un archivo partiendo de la carpeta actual. Un punto (.) es 'aquí'; dos puntos (..) es 'una carpeta arriba'.",
          en: "Points to a file from your current folder. One dot (.) means 'here'; two dots (..) means 'one folder up'.",
        },
        shortExample: "./notas.txt\n../imagenes/logo.png",
        commonMistake: {
          es: "Confundir ./ (misma carpeta) con ../ (carpeta padre) y recibir 'archivo no encontrado'.",
          en: "Mixing up ./ (same folder) and ../ (parent folder), triggering 'file not found'.",
        },
      },
      {
        id: "dot_file",
        symbol: ".env / .gitignore",
        name: { es: "Archivos ocultos (con punto)", en: "Hidden dot-files" },
        purpose: {
          es: "Archivos de configuración o secretos que empiezan con un punto para no llenar la vista normal.",
          en: "Config or secret files that start with a dot so they stay out of the way.",
        },
        shortExample: ".env.local\n.gitignore",
        commonMistake: {
          es: "Pensar que no existen porque el explorador no los muestra (en realidad sí están ahí).",
          en: "Assuming they do not exist just because the file explorer hides them.",
        },
      },
      {
        id: "hidden_ext",
        symbol: ".txt oculto",
        name: { es: "Extensión de archivo", en: "File extension" },
        purpose: {
          es: "Las últimas letras después del punto (.txt, .js, .py) le dicen al sistema qué programa abre el archivo.",
          en: "The letters after the last dot (.txt, .js, .py) tell the OS what kind of file it is.",
        },
        shortExample: "notas.txt -> texto\napp.js    -> JavaScript",
        commonMistake: {
          es: "Renombrar 'script' a 'script.js' con las extensiones ocultas y terminar con 'script.js.txt'.",
          en: "Renaming 'script' to 'script.js' while extensions are hidden, creating 'script.js.txt'.",
        },
      },
      {
        id: "ram_disk_cpu",
        symbol: "RAM / Disco / CPU",
        name: { es: "Las 3 piezas al ejecutar", en: "3 parts while running" },
        purpose: {
          es: "Disco guarda todo a largo plazo; RAM sostiene lo abierto ahora mismo; CPU ejecuta cada orden.",
          en: "Disk stores permanently; RAM holds open data right now; CPU executes each step.",
        },
        shortExample: "Disco (archivador) -> RAM (escritorio) -> CPU (cerebro)",
        commonMistake: {
          es: "Confundir 'espacio lleno' (Disco) con 'PC lento por muchas pestañas' (RAM).",
          en: "Confusing 'storage full' (Disk) with 'slow from too many open tabs' (RAM).",
        },
      },
    ],
    interactiveSnippet: {
      language: "bash",
      caption: {
        es: "Toca cada parte de este esquema de rutas y archivos de un proyecto real.",
        en: "Tap each part of this real project paths and files example.",
      },
      lines: [
        [
          { text: "C:\\proyectos\\", tokenId: "root_folder" },
          { text: "mi-app\\src\\app.js", tokenId: "abs_path" },
        ],
        [
          { text: "./src/app.js", tokenId: "rel_path" },
          { text: "   # ruta relativa desde mi-app" },
        ],
        [
          { text: ".env   .gitignore", tokenId: "dot_file" },
          { text: "   # ocultos con punto" },
        ],
        [
          { text: "script.js.txt", tokenId: "hidden_ext" },
          { text: "   # trampa si Windows oculta .txt" },
        ],
        [
          { text: "Disco -> RAM -> CPU", tokenId: "ram_disk_cpu" },
          { text: "   # camino al abrir una app" },
        ],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador: ruta absoluta vs. ruta relativa y extensiones",
        en: "Comparator: absolute vs. relative path and extensions",
      },
      subtitle: {
        es: "Compara lo que ve un principiante frente a lo que realmente lee tu computador.",
        en: "Compare what a beginner sees against what the computer actually reads.",
      },
      items: [
        {
          id: "abs-vs-rel",
          label: { es: "Absoluta vs. relativa", en: "Absolute vs. relative" },
          statusBadge: "rutas",
          inputTitle: { es: "Ruta absoluta (fija a tu PC)", en: "Absolute path (tied to your PC)" },
          inputCode: `C:\\proyectos\\mi-app\\datos\\lista.json
# Solo sirve si existe exactamente esa carpeta en C:\\`,
          outputTitle: { es: "Ruta relativa (portátil)", en: "Relative path (portable)" },
          outputCode: `# Si estás parado en C:\\proyectos\\mi-app:
./datos/lista.json
# Funciona igual en Windows, Mac y Linux`,
          note: {
            es: "Dentro de tus proyectos de código usa siempre rutas relativas para que funcionen en cualquier computador.",
            en: "Inside code projects prefer relative paths so they work on every computer.",
          },
        },
        {
          id: "windows-ext",
          label: { es: "Windows oculta .txt", en: "Windows hides .txt" },
          statusBadge: ".txt",
          inputTitle: { es: "Con extensiones ocultas", en: "With extensions hidden" },
          inputCode: `Lo que ves en Windows:  hola.js
Lo que es en realidad:  hola.js.txt`,
          outputTitle: { es: "Con extensiones visibles", en: "With extensions visible" },
          outputCode: `Ver -> Mostrar -> Extensiones de nombre de archivo
Ahora ves: hola.js.txt (y puedes borrar el .txt)`,
          note: {
            es: "Si un archivo no corre con node o python, revisa primero si terminó en .txt por accidente.",
            en: "If a file refuses to run with node or python, check whether it secretly ends in .txt.",
          },
        },
      ],
    },
    interactiveLab: "hardware_paths_lab",
    relatedModules: [
      {
        moduleId: "terminal-without-fear",
        reason: {
          es: "Practica moverte por estas mismas rutas con cd, dir y ls.",
          en: "Practice navigating these same paths with cd, dir, and ls.",
        },
      },
      {
        moduleId: "project-folder-map",
        reason: {
          es: "Ve cómo se organizan estas carpetas en un proyecto real.",
          en: "See how these folders are organized in a real project.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "Estás parado dentro de la carpeta mi-app y quieres abrir un archivo notas.txt que está ahí mismo. ¿Qué ruta es relativa?",
        en: "You are standing inside mi-app and want to open notas.txt right there. Which path is relative?",
      },
      options: [
        { es: "./notas.txt", en: "./notas.txt" },
        { es: "C:\\Users\\Ana\\Desktop\\mi-app\\notas.txt", en: "C:\\Users\\Ana\\Desktop\\mi-app\\notas.txt" },
        { es: "https://localhost:3000/notas.txt", en: "https://localhost:3000/notas.txt" },
      ],
      correctIndex: 0,
      explanation: {
        es: "Correcto: ./ significa 'en esta misma carpeta', así que ./notas.txt funciona sin importar en qué disco o computador esté el proyecto.",
        en: "Correct: ./ means 'inside this current folder', so ./notas.txt works no matter which computer holds the project.",
      },
    },
  },

  // 2. Cómo funciona Internet en la vida real (dominios, puertos y caché)
  {
    id: "internet-domains-ports-cache",
    order: 2,
    block: 0,
    estimatedMinutes: 9,
    level: "basic",
    title: {
      es: "Cómo funciona Internet en la vida real (dominios, puertos y caché)",
      en: "How the Internet really works (domains, ports, and cache)",
    },
    subtitle: {
      es: "IP, dominios, candado HTTPS, el :3000 de localhost y para qué sirve Ctrl + F5.",
      en: "IPs, domains, HTTPS padlock, :3000 on localhost, and why Ctrl + F5 exists.",
    },
    summary: {
      es: "Comprende direcciones IP, dominios (agenda telefónica DNS), HTTPS, por qué localhost:3000 falla en tu celular y qué hace la caché del navegador.",
      en: "Understand IP addresses, domains (DNS phonebook), HTTPS, why localhost:3000 fails on your phone, and how browser caching works.",
    },
    plainExplanation: {
      es: [
        "Cada computador conectado a Internet tiene un número único llamado dirección IP (como un número telefónico: 142.250.190.46). Como recordar números largos es imposible, inventamos los dominios (ej. google.com). El DNS es literalmente la agenda telefónica de Internet: traduces el nombre legible al número IP real para poder llamar.",
        "Cuando ves el candado HTTPS al lado de la dirección, significa que la charla entre tu navegador y el sitio viaja cifrada (como mandar una carta en un sobre sellado en vez de en una postal abierta que cualquiera en el Wi-Fi podría leer).",
        "Al programar en tu PC verás direcciones como http://localhost:3000. 'localhost' significa 'este mismo equipo' y ':3000' es la puerta (puerto) donde escucha tu app. Por eso ese enlace abre en tu computador pero falla en el celular: cuando el celular lee 'localhost', intenta buscar la app dentro del propio celular. Y si haces un cambio y no lo ves, suele ser la caché (una copia rápida guardada por el navegador); presiona Ctrl + F5 para pedir la versión fresca.",
      ],
      en: [
        "Every computer on the Internet has a numeric address called an IP (like a phone number: 142.250.190.46). Since memorizing numbers is hard, we use domains (like google.com). DNS acts like a phonebook: it turns the readable name into the real IP number.",
        "The HTTPS padlock means traffic between your browser and the site is encrypted—like putting a letter in a sealed envelope instead of writing it on an open postcard anyone on the Wi-Fi can read.",
        "When building locally you see URLs like http://localhost:3000. 'localhost' means 'this exact device' and ':3000' is the door (port) where your app listens. That is why it works on your laptop and fails on your phone: the phone interprets 'localhost' as itself. And when updates don't appear, the culprit is often browser cache; hit Ctrl + F5 to force a fresh copy.",
      ],
    },
    keyTakeaways: {
      es: [
        "IP = número real del servidor; Dominio = nombre fácil; DNS = agenda telefónica que los conecta.",
        "HTTPS cifra los datos en el camino para que nadie los espíe ni los altere.",
        "En localhost:3000, el :3000 es la puerta (puerto); localhost siempre apunta al propio aparato.",
        "Caché = copia rápida guardada para cargar veloz. Ctrl + F5 ignora la copia vieja y descarga de nuevo.",
      ],
      en: [
        "IP = server's numeric address; Domain = friendly name; DNS = phonebook linking them.",
        "HTTPS encrypts data in transit so nobody can read or tamper with it.",
        "In localhost:3000, :3000 is the port door; localhost always means the device reading the link.",
        "Cache = quick saved copy for speed. Ctrl + F5 skips stale cache and fetches fresh files.",
      ],
    },
    anatomyTokens: [
      {
        id: "ip_addr",
        symbol: "142.250.190.46",
        name: { es: "Dirección IP", en: "IP address" },
        purpose: {
          es: "Número único que identifica a un computador o servidor en la red.",
          en: "A unique number identifying a computer or server on the network.",
        },
        shortExample: "127.0.0.1 (tu propio PC)",
        commonMistake: {
          es: "Creer que tu IP pública nunca cambia o confundirla con la IP local del Wi-Fi (192.168.x.x).",
          en: "Confusing your local Wi-Fi IP (192.168.x.x) with your public Internet IP.",
        },
      },
      {
        id: "domain_dns",
        symbol: "ejemplo.com",
        name: { es: "Dominio y DNS", en: "Domain and DNS" },
        purpose: {
          es: "El dominio es el nombre fácil de recordar; el DNS lo traduce a la IP (como buscar un contacto por nombre).",
          en: "The domain is the friendly name; DNS translates it to an IP like a phonebook.",
        },
        shortExample: "kubo.app -> busca IP en DNS",
        commonMistake: {
          es: "Pensar que el dominio guarda la página: solo es el letrero que apunta al servidor.",
          en: "Thinking a domain stores the site: it is only the signpost pointing to a server.",
        },
      },
      {
        id: "https_lock",
        symbol: "https://",
        name: { es: "Candado HTTPS", en: "HTTPS padlock" },
        purpose: {
          es: "Cifra la información (contraseñas, formularios) mientras viaja por Internet.",
          en: "Encrypts data (passwords, forms) while traveling over the Internet.",
        },
        shortExample: "https://tu-app.com",
        commonMistake: {
          es: "Asumir que el candado garantiza que el sitio no sea una estafa: solo cifra el viaje.",
          en: "Assuming the padlock guarantees a site is trustworthy: it only encrypts the connection.",
        },
      },
      {
        id: "port_3000",
        symbol: "localhost:3000",
        name: { es: "Localhost y puerto :3000", en: "Localhost and port :3000" },
        purpose: {
          es: "localhost apunta a tu propio dispositivo y :3000 elige la puerta exacta de ese programa.",
          en: "localhost points to your own device and :3000 selects that program's specific door.",
        },
        shortExample: "http://localhost:3000 (web)\nlocalhost:5432 (base de datos)",
        commonMistake: {
          es: "Mandarte el link localhost:3000 por WhatsApp al celular y esperar que abra.",
          en: "Sending localhost:3000 to your phone and expecting it to open your laptop's server.",
        },
      },
      {
        id: "browser_cache",
        symbol: "Ctrl + F5",
        name: { es: "Caché y recarga forzada", en: "Cache and hard reload" },
        purpose: {
          es: "La caché guarda copias locales para ahorrar tiempo; Ctrl + F5 obliga al navegador a pedir lo más nuevo.",
          en: "Cache saves local copies for speed; Ctrl + F5 forces the browser to fetch the newest copy.",
        },
        shortExample: "F5: usa caché\nCtrl + F5: descarga de cero",
        commonMistake: {
          es: "Creer que rompiste tu código cuando en realidad estabas viendo la versión vieja en caché.",
          en: "Thinking your fix didn't work when the browser was just showing an old cached copy.",
        },
      },
    ],
    interactiveSnippet: {
      language: "http",
      caption: {
        es: "Toca cada pieza de la dirección web para entender qué pasa al presionar Enter.",
        en: "Tap each part of the web address to see what happens when you press Enter.",
      },
      lines: [
        [
          { text: "https://", tokenId: "https_lock" },
          { text: "ejemplo.com", tokenId: "domain_dns" },
          { text: "  ->  DNS devuelve " },
          { text: "142.250.190.46", tokenId: "ip_addr" },
        ],
        [
          { text: "http://" },
          { text: "localhost:3000", tokenId: "port_3000" },
          { text: "  ->  solo abre en este equipo" },
        ],
        [
          { text: "# ¿No ves tus cambios? Pulsa " },
          { text: "Ctrl + F5", tokenId: "browser_cache" },
        ],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador: en tu computador vs. en tu celular",
        en: "Comparator: on your computer vs. on your phone",
      },
      subtitle: {
        es: "Mira qué cambia cuando abres el mismo enlace desde dos aparatos distintos.",
        en: "See what changes when you open the exact same link on two devices.",
      },
      items: [
        {
          id: "localhost-phone",
          label: { es: "localhost:3000", en: "localhost:3000" },
          statusBadge: ":3000",
          inputTitle: { es: "En el computador que corre la app", en: "On the laptop running the app" },
          inputCode: `http://localhost:3000
-> El PC busca el puerto 3000 en sí mismo`,
          outputTitle: { es: "En tu celular", en: "On your phone" },
          outputCode: `http://localhost:3000
-> El celular se busca a SÍ MISMO
-> Error: ERR_CONNECTION_REFUSED`,
          note: {
            es: "Para probar desde el celular en el mismo Wi-Fi, necesitas la IP local del computador (ej. http://192.168.1.15:3000).",
            en: "To test from your phone on the same Wi-Fi, use the computer's local IP (e.g. http://192.168.1.15:3000).",
          },
        },
        {
          id: "f5-vs-ctrl-f5",
          label: { es: "F5 vs Ctrl + F5", en: "F5 vs Ctrl + F5" },
          statusBadge: "cache",
          inputTitle: { es: "Recarga normal (F5)", en: "Normal reload (F5)" },
          inputCode: `GET /estilos.css
-> El navegador reutiliza copia guardada (v1)`,
          outputTitle: { es: "Recarga forzada (Ctrl + F5)", en: "Hard reload (Ctrl + F5)" },
          outputCode: `GET /estilos.css (Cache-Control: no-cache)
-> Descarga la versión real más reciente (v2)`,
          note: {
            es: "En Mac, el atajo equivalente es Cmd + Shift + R.",
            en: "On Mac, the equivalent shortcut is Cmd + Shift + R.",
          },
        },
      ],
    },
    interactiveLab: "internet_simulator",
    relatedModules: [
      {
        moduleId: "frontend-backend-api-db",
        reason: {
          es: "Profundiza en qué viaja dentro de esa conexión: GET, POST, JSON y códigos 200/404/500.",
          en: "Go deeper into what travels over that connection: GET, POST, JSON, and 200/404/500.",
        },
      },
      {
        moduleId: "design-for-real-people-pwa",
        reason: {
          es: "Descubre cómo una PWA aprovecha la caché a tu favor para funcionar sin internet.",
          en: "Learn how a PWA uses caching on purpose to stay usable offline.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "Corriste tu proyecto web y se abrió en http://localhost:3000. ¿Por qué ese mismo enlace falla si lo abres en tu celular?",
        en: "Your web app opened at http://localhost:3000. Why does that exact link fail on your phone?",
      },
      options: [
        { es: "Porque localhost siempre apunta al propio aparato que abre el enlace (tu celular no tiene el servidor).", en: "Because localhost always points to the device opening the link (your phone isn't running the server)." },
        { es: "Porque el puerto 3000 está prohibido en teléfonos móviles.", en: "Because port 3000 is banned on mobile phones." },
        { es: "Porque falta activar la caché con Ctrl + F5 en el celular.", en: "Because you need Ctrl + F5 to enable cache on the phone." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Exacto: 'localhost' significa 'yo mismo'. El celular intentó buscar el programa dentro del propio celular y no encontró nada.",
        en: "Exactly: 'localhost' means 'myself'. Your phone looked for the server inside itself and found nothing.",
      },
    },
  },

  // 3. La terminal sin miedo (PowerShell, CMD y Bash)
  {
    id: "terminal-without-fear",
    order: 3,
    block: 0,
    estimatedMinutes: 8,
    level: "basic",
    title: {
      es: "La terminal sin miedo (PowerShell, CMD y Bash)",
      en: "The terminal without fear (PowerShell, CMD, and Bash)",
    },
    subtitle: {
      es: "Dónde estás parado, moverte entre carpetas, frenar con Ctrl + C y no mezclar comandos.",
      en: "Where you stand, moving between folders, stopping with Ctrl + C, and avoiding pasted typos.",
    },
    summary: {
      es: "Pierde el miedo a la pantalla negra: ubica tu carpeta actual, usa cd y dir/ls, limpia la pantalla, frena procesos con Ctrl + C y evita pegar dos comandos juntos.",
      en: "Lose the fear of the black window: check your current folder, use cd and dir/ls, clear the screen, stop processes with Ctrl + C, and avoid pasting two commands together.",
    },
    plainExplanation: {
      es: [
        "La terminal no es una pantalla peligrosa para hackers: es un chat de texto directo con tu computador. En Windows suele venir PowerShell (fondo azul o negro) y CMD (el clásico símbolo del sistema). En Mac, Linux y Git Bash se usa Bash. La idea es la misma en los tres: escribes una orden corta, pulsas Enter y lees la respuesta.",
        "La regla de oro antes de ejecutar cualquier cosa es mirar en qué carpeta estás parado (el texto antes del cursor o el comando pwd). Si corres un programa desde la carpeta equivocada, la terminal te dirá que no encuentra el archivo. Usa dir (CMD) o ls (PowerShell/Bash) para ver qué hay dentro, y cd nombre para entrar (cd .. para volver atrás).",
        "Dos salvavidas diarios: si un programa se queda corriendo sin terminar o se traba, pulsa Ctrl + C (es el freno de mano, no borra nada). Y cuando la pantalla esté llena de texto, escribe clear o cls para empezar en limpio. Además, ten cuidado de no pegar dos comandos distintos pegados en una misma línea (ej. cd mi-appnpm run dev): la terminal los leerá como una sola palabra rara y fallará.",
      ],
      en: [
        "The terminal is not a scary hacker screen: it is simply a text chat with your computer. On Windows you see PowerShell and CMD; on Mac, Linux, and Git Bash you see Bash. The workflow is identical: type one short instruction, hit Enter, read the reply.",
        "Rule #1 before running anything: check which folder you are standing in (the prompt text or pwd). Running a command from the wrong folder causes 'file not found'. Use dir (CMD) or ls (PowerShell/Bash) to list items, and cd folder to enter (cd .. to go back up).",
        "Two daily lifesavers: if a server keeps running or gets stuck, press Ctrl + C (it is the emergency brake, nothing gets deleted). When the screen gets noisy, type clear or cls. Also avoid accidentally pasting two commands glued on the same line (like cd my-appnpm run dev): the shell reads it as one broken word.",
      ],
    },
    keyTakeaways: {
      es: [
        "Antes de correr un comando, verifica en qué carpeta estás parado (mira el prompt o usa pwd).",
        "dir (CMD) y ls (PowerShell/Bash) listan archivos; cd entra a una carpeta; cd .. sube un nivel.",
        "Ctrl + C es tu freno de mano seguro para detener servidores o procesos en curso.",
        "clear / cls solo limpian la vista: no borran archivos ni deshacen cambios.",
        "Pega y ejecuta un comando por línea para evitar errores por comandos pegados.",
      ],
      en: [
        "Before running a command, check which folder you are in (read the prompt or run pwd).",
        "dir (CMD) and ls (PowerShell/Bash) list files; cd enters a folder; cd .. goes up one level.",
        "Ctrl + C is your safe brake to stop running servers or stuck commands.",
        "clear / cls only wipe the visual screen—they never delete files.",
        "Run one command per line so glued commands don't break.",
      ],
    },
    anatomyTokens: [
      {
        id: "prompt_where",
        symbol: "PS C:\\...>",
        name: { es: "Dónde estás parado", en: "Current location" },
        purpose: {
          es: "La línea antes del cursor te avisa en qué carpeta se ejecutará la próxima orden.",
          en: "The text before your cursor tells you which folder will receive the next command.",
        },
        shortExample: "PS C:\\proyectos\\mi-app> pwd",
        commonMistake: {
          es: "Ejecutar npm install desde C:\\Users\\TuNombre en vez de entrar primero a la carpeta del proyecto.",
          en: "Running npm install in your home folder instead of inside the project folder.",
        },
      },
      {
        id: "cd_list",
        symbol: "cd / dir / ls",
        name: { es: "Moverte y listar", en: "Move and list" },
        purpose: {
          es: "cd cambia de carpeta; dir (CMD) o ls (PowerShell/Bash) te muestran qué archivos hay dentro.",
          en: "cd changes folders; dir (CMD) or ls (PowerShell/Bash) shows what is inside.",
        },
        shortExample: "cd src\nls      # o dir en CMD\ncd ..",
        commonMistake: {
          es: "Escribir un nombre de carpeta con espacios sin ponerlo entre comillas: cd \"mi proyecto\".",
          en: "Forgetting quotes around folder names that contain spaces: cd \"my project\".",
        },
      },
      {
        id: "ctrl_c",
        symbol: "Ctrl + C",
        name: { es: "Detener proceso", en: "Stop process" },
        purpose: {
          es: "En la terminal, Ctrl + C no copia texto: frena de inmediato el programa que está corriendo.",
          en: "Inside the terminal, Ctrl + C doesn't copy text: it stops the running program right away.",
        },
        shortExample: "Pulsa Ctrl + C para salir de 'npm run dev'",
        commonMistake: {
          es: "Usar Ctrl + C queriendo copiar un error y cancelar sin querer el servidor.",
          en: "Hitting Ctrl + C to copy an error message and accidentally killing your server.",
        },
      },
      {
        id: "clear_cmd",
        symbol: "clear / cls",
        name: { es: "Limpiar pantalla", en: "Clear screen" },
        purpose: {
          es: "Despeja el texto acumulado para leer más cómodo el próximo comando.",
          en: "Clears old screen output so the next command is easier to read.",
        },
        shortExample: "clear  # PowerShell / Bash\ncls    # CMD / PowerShell",
        commonMistake: {
          es: "Temer que 'clear' borre tus archivos: solo limpia el texto visual.",
          en: "Worrying that 'clear' deletes files: it only wipes the screen text.",
        },
      },
      {
        id: "two_cmds_trap",
        symbol: "2 comandos juntos",
        name: { es: "Error de pegado doble", en: "Glued commands trap" },
        purpose: {
          es: "Al copiar y pegar sin espacio o salto de línea, dos órdenes se funden en una sola palabra inválida.",
          en: "Pasting without a newline fuses two commands into one invalid word.",
        },
        shortExample: "❌ cd srcnpm run dev\n✅ cd src   (Enter)\n✅ npm run dev",
        commonMistake: {
          es: "Pegar bloques enteros de internet sin leer cuántas líneas o comandos traen.",
          en: "Pasting giant multi-command snippets without checking each line first.",
        },
      },
    ],
    interactiveSnippet: {
      language: "bash",
      caption: {
        es: "Toca cada línea para recordar el uso seguro de la terminal antes de pasar a Git.",
        en: "Tap each line to review safe terminal habits before moving on to Git.",
      },
      lines: [
        [
          { text: "PS C:\\proyectos\\mi-app> ", tokenId: "prompt_where" },
          { text: "ls", tokenId: "cd_list" },
        ],
        [
          { text: "cd src", tokenId: "cd_list" },
          { text: "   # entra a src | cd .. regresa" },
        ],
        [
          { text: "clear", tokenId: "clear_cmd" },
          { text: "   # limpia la vista (cls en CMD)" },
        ],
        [
          { text: "^C", tokenId: "ctrl_c" },
          { text: "   # Ctrl + C frena un servidor" },
        ],
        [
          { text: "cd srcnpm run dev", tokenId: "two_cmds_trap" },
          { text: "   # ❌ evita pegarlos juntos" },
        ],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador: PowerShell, CMD y Bash",
        en: "Comparator: PowerShell, CMD, and Bash",
      },
      subtitle: {
        es: "La misma tarea básica en las tres terminales más comunes.",
        en: "The same everyday task across the three most common shells.",
      },
      items: [
        {
          id: "list-clear",
          label: { es: "Listar y limpiar", en: "List & clear" },
          statusBadge: "shell",
          inputTitle: { es: "CMD (clásico Windows)", en: "CMD (classic Windows)" },
          inputCode: `cd mi-app
dir
cls`,
          outputTitle: { es: "PowerShell y Bash", en: "PowerShell & Bash" },
          outputCode: `cd mi-app
ls
clear`,
          note: {
            es: "Si usas VS Code, su terminal integrada funciona igual con estos mismos comandos.",
            en: "If you use VS Code, its built-in terminal runs these exact same commands.",
          },
        },
        {
          id: "glued-error",
          label: { es: "Pegar 2 juntos", en: "Two glued commands" },
          statusBadge: "error común",
          inputTitle: { es: "❌ Dos comandos en una línea", en: "❌ Two commands glued" },
          inputCode: `cd mi-appnpm run dev
# Error: no existe el comando o ruta`,
          outputTitle: { es: "✅ Uno por uno (con Enter)", en: "✅ One by one (press Enter)" },
          outputCode: `cd mi-app
# (Enter)
npm run dev
# (Enter)`,
          note: {
            es: "Si quieres frenar el servidor que arrancaste con npm run dev, pulsa Ctrl + C.",
            en: "Whenever you want to stop the server started by npm run dev, press Ctrl + C.",
          },
        },
      ],
    },
    interactiveLab: "terminal_simulator",
    relatedModules: [
      {
        moduleId: "terminal-and-git",
        reason: {
          es: "Cuando ya te sientas cómodo aquí, aprende el flujo de Git (status, add, commit, branch, merge).",
          en: "Once you feel comfortable here, learn the Git workflow (status, add, commit, branch, merge).",
        },
      },
      {
        moduleId: "computer-inside-files-paths",
        reason: {
          es: "Repasa rutas absolutas y relativas (./ y ../) si te pierdes de carpeta.",
          en: "Review absolute and relative paths (./ and ../) if you ever get lost.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "Arrancaste una app con 'npm run dev' y la terminal se quedó ocupada mostrando mensajes. ¿Cómo la detienes de forma segura?",
        en: "You started an app with 'npm run dev' and the terminal stays busy printing logs. How do you stop it safely?",
      },
      options: [
        { es: "Pulsando Ctrl + C en la terminal.", en: "Pressing Ctrl + C inside the terminal." },
        { es: "Escribiendo 'clear' para borrar la app.", en: "Typing 'clear' to wipe the app." },
        { es: "Reiniciando el computador cada vez.", en: "Restarting the computer every time." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Correcto: Ctrl + C es el freno de mano de la terminal. Detiene el proceso activo al instante sin borrar ningún archivo.",
        en: "Correct: Ctrl + C is the terminal's emergency brake. It stops the running process immediately without deleting files.",
      },
    },
  },

  // 4. Inglés técnico de supervivencia y cómo destrabarte solo
  {
    id: "survival-tech-english-unblock",
    order: 4,
    block: 0,
    estimatedMinutes: 10,
    level: "basic",
    title: {
      es: "Inglés técnico de supervivencia y cómo destrabarte solo",
      en: "Survival tech English and how to unblock yourself",
    },
    subtitle: {
      es: "Miniglosario buscable de 40 palabras clave, lectura de errores y uso crítico de IA.",
      en: "Searchable 40-word glossary, reading errors step by step, and verifying AI answers.",
    },
    summary: {
      es: "Domina el inglés mínimo que aparece cada día en código y errores, aprende qué copiar al pedir ayuda a una IA (sin filtrar secretos) y cómo validar su respuesta.",
      en: "Master the daily English seen in code and errors, learn what to copy when asking an AI (without leaking secrets), and how to verify its output.",
    },
    plainExplanation: {
      es: [
        "No necesitas hablar inglés fluido para programar: casi siempre se repiten las mismas 40 palabras (string, array, branch, timeout, refused, undefined, build, deploy, cache, parse, render...). Si entiendes ese pequeño vocabulario y su pronunciación aproximada, los mensajes en pantalla dejan de parecer otro idioma.",
        "Cuando algo falla, no adivines ni cierres todo: aplica un método de 4 pasos. Primero respira y lee el tipo de error; segundo, busca el nombre del archivo y el número de línea; tercero, copia solo el mensaje útil + las líneas de código cercanas (¡nunca pegues contraseñas ni archivos .env!); y cuarto, cuando una IA te proponga una solución, compruébala siempre ejecutando, leyendo qué cambió y probando un caso real antes de aceptarla.",
      ],
      en: [
        "You don't need fluent English to code: roughly 40 words repeat endlessly (string, array, branch, timeout, refused, undefined, build, deploy, cache, parse, render...). Once you recognize that core set, screen messages stop feeling intimidating.",
        "When something breaks, follow a 4-step habit: 1) spot the error type, 2) find the file name and line number, 3) copy only the useful message plus nearby lines (never paste passwords or .env secrets!), and 4) whenever an AI suggests a fix, verify it by running it, checking what changed, and testing one real case before accepting it.",
      ],
    },
    keyTakeaways: {
      es: [
        "Con 40 palabras técnicas frecuentes entiendes la mayoría de mensajes diarios.",
        "Un error casi siempre es un mapa: tipo + explicación + archivo y línea exacta.",
        "Al pedir ayuda a una IA, copia el mensaje real y el bloque cercano, pero NUNCA pegues claves ni .env.",
        "La IA puede inventar opciones o rutas: prueba, lee el diff y confirma que no rompió otra cosa.",
      ],
      en: [
        "Just 40 common tech words unlock most daily error and UI messages.",
        "An error is almost always a map: type + message + exact file and line.",
        "When asking an AI, paste the error and nearby lines—NEVER paste secrets or .env values.",
        "AI can hallucinate paths or flags: run it, read what changed, and verify before accepting.",
      ],
    },
    anatomyTokens: [
      {
        id: "glossary_core",
        symbol: "40 palabras clave",
        name: { es: "Inglés técnico mínimo", en: "Core tech English" },
        purpose: {
          es: "Términos repetidos en consola, Git y web: string, array, branch, timeout, refused, build, deploy, render...",
          en: "Terms repeated in consoles, Git, and the web: string, array, branch, timeout, refused, build, deploy, render...",
        },
        shortExample: "refused = rechazado | timeout = se agotó el tiempo",
        commonMistake: {
          es: "Intentar traducir todo palabra por palabra en vez de reconocer los términos técnicos más usados.",
          en: "Translating word-for-word literally instead of recognizing common programming jargon.",
        },
      },
      {
        id: "error_4steps",
        symbol: "Paso 1 -> 4",
        name: { es: "Leer un error en pasos", en: "4-step error reading" },
        purpose: {
          es: "1) Tipo de fallo, 2) frase corta que explica qué pasó, 3) archivo y línea, 4) cambiar solo una cosa.",
          en: "1) Error type, 2) short cause sentence, 3) file & line number, 4) test one small change.",
        },
        shortExample: "TypeError: x is undefined (src/app.js:12)",
        commonMistake: {
          es: "Cambiar cinco archivos al azar cuando el error apunta a una sola línea.",
          en: "Randomly editing five files when the error points to one exact line.",
        },
      },
      {
        id: "ask_ai_safe",
        symbol: "Copiar sin secretos",
        name: { es: "Qué compartir con una IA", en: "What to paste into AI" },
        purpose: {
          es: "Incluye el comando que corriste, el mensaje exacto del error y las 10-20 líneas donde ocurrió.",
          en: "Include the command you ran, the exact error message, and the 10-20 lines around it.",
        },
        shortExample: "NO pegar: API_KEY=..., DATABASE_URL=..., contraseñas",
        commonMistake: {
          es: "Decir solo 'no funciona' o pegar todo tu archivo .env completo en el chat.",
          en: "Saying only 'it doesn't work' or pasting your full .env file into a chat.",
        },
      },
      {
        id: "verify_ai",
        symbol: "Comprobar antes",
        name: { es: "Verificar la respuesta", en: "Verify before accepting" },
        purpose: {
          es: "Antes de aceptar código de una IA: lee qué archivos toca, ejecútalo y prueba el caso que fallaba.",
          en: "Before accepting AI code: read which files it edits, run it, and re-test the failing case.",
        },
        shortExample: "1) Leer cambio  2) Ejecutar  3) Confirmar resultado",
        commonMistake: {
          es: "Copiar y pegar código sin entender ni probar si realmente resolvió el problema.",
          en: "Copy-pasting blindly without running or confirming it solved the issue.",
        },
      },
    ],
    interactiveSnippet: {
      language: "bash",
      caption: {
        es: "Toca cada pieza para recordar cómo destrabarte solo y pedir ayuda segura.",
        en: "Tap each piece to remember how to unblock yourself safely.",
      },
      lines: [
        [
          { text: "1) Palabras clave: " },
          { text: "timeout / refused / undefined", tokenId: "glossary_core" },
        ],
        [
          { text: "2) Método: " },
          { text: "tipo + mensaje + archivo:línea", tokenId: "error_4steps" },
        ],
        [
          { text: "3) Ayuda IA: " },
          { text: "pegar error + contexto (sin .env)", tokenId: "ask_ai_safe" },
        ],
        [
          { text: "4) Antes de aceptar: " },
          { text: "leer, ejecutar y probar", tokenId: "verify_ai" },
        ],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador: mal pedido vs. buen pedido a una IA",
        en: "Comparator: weak prompt vs. effective AI prompt",
      },
      subtitle: {
        es: "Mira cómo cambia la calidad de la ayuda cuando das las pistas correctas y cuidas tus datos.",
        en: "See how much better help gets when you share the right clues safely.",
      },
      items: [
        {
          id: "ai-prompt-quality",
          label: { es: "Pedir ayuda a una IA", en: "Asking an AI" },
          statusBadge: "IA segura",
          inputTitle: { es: "❌ Poco útil o inseguro", en: "❌ Unhelpful or unsafe" },
          inputCode: `"Me salió error, arregla mi código."
+ pega archivo .env con contraseñas reales`,
          outputTitle: { es: "✅ Claro y seguro", en: "✅ Clear and safe" },
          outputCode: `Al ejecutar 'npm run dev' sale:
Error: connect ECONNREFUSED 127.0.0.1:5432
Uso Windows + PowerShell. ¿Qué verifico primero?`,
          note: {
            es: "Dar el comando, el error exacto y tu sistema ahorra vueltas y protege tus claves privadas.",
            en: "Sharing the command, exact error, and OS saves time and protects your secrets.",
          },
        },
        {
          id: "verify-step",
          label: { es: "Después de la respuesta", en: "After getting a fix" },
          statusBadge: "verificar",
          inputTitle: { es: "❌ Aceptar a ciegas", en: "❌ Accept blindly" },
          inputCode: `Reemplazar 200 líneas sin leerlas ni correr el programa`,
          outputTitle: { es: "✅ Comprobación rápida", en: "✅ Quick verification" },
          outputCode: `1. ¿Solo cambia lo necesario?
2. ¿Corre sin errores (build / prueba)?
3. ¿Entiendo en 1 frase por qué fallaba?`,
          note: {
            es: "Si no entiendes un cambio, pide a la IA que lo explique con una analogía sencilla antes de guardarlo.",
            en: "If a fix feels unclear, ask the AI to explain it with a simple analogy before keeping it.",
          },
        },
      ],
    },
    interactiveLab: "tech_english_glossary",
    relatedModules: [
      {
        moduleId: "reading-errors-tracebacks",
        reason: {
          es: "Practica lectura real de tracebacks en Python, JavaScript y Rust.",
          en: "Practice reading real tracebacks in Python, JavaScript, and Rust.",
        },
      },
      {
        moduleId: "basic-security-backups",
        reason: {
          es: "Aprende qué archivos y claves jamás debes compartir ni subir a GitHub.",
          en: "Learn which files and secrets you must never share or push to GitHub.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "Vas a pedir ayuda a una IA por un error de conexión. ¿Qué SÍ debes copiar?",
        en: "You are about to ask an AI about a connection error. What SHOULD you copy?",
      },
      options: [
        { es: "El comando que ejecutaste y el mensaje exacto del error (sin claves ni .env).", en: "The command you ran and the exact error message (without keys or .env)." },
        { es: "Todo el contenido de tu archivo .env.local con tus contraseñas.", en: "The full contents of your .env.local file with real passwords." },
        { es: "Solo la frase 'no sirve nada'.", en: "Only the phrase 'nothing works'." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Correcto: el comando + el error exacto dan toda la pista técnica sin exponer jamás tus secretos privados.",
        en: "Correct: the command + exact error give the full clue without ever exposing your private secrets.",
      },
    },
  },
];

export const BLOCK_7_MODULES: readonly FundamentalsModule[] = [
  // 17. Trampas típicas de los datos (antes de programar)
  {
    id: "data-traps-before-coding",
    order: 17,
    block: 7,
    estimatedMinutes: 9,
    level: "practical",
    title: {
      es: "Trampas típicas de los datos (antes de programar)",
      en: "Common data traps (before coding)",
    },
    subtitle: {
      es: "Contar desde 0, \"5\" + \"5\" vs 5 + 5, mayúsculas y dolores de cabeza con fechas.",
      en: "Counting from 0, \"5\" + \"5\" vs 5 + 5, letter casing, and date/timezone surprises.",
    },
    summary: {
      es: "Prueba en vivo las 4 trampas más frecuentes en programación: índice 0, concatenación de texto vs. suma numérica, sensibilidad a mayúsculas y zonas horarias.",
      en: "Test live the 4 most common data traps: zero indexing, string concatenation vs. addition, case sensitivity, and timezones.",
    },
    plainExplanation: {
      es: [
        "Casi todos los lenguajes cuentan posiciones desde el 0 porque el índice mide 'cuántos pasos me muevo desde el inicio': el primer elemento está a 0 pasos de distancia. Por eso una lista de 3 elementos ocupa las casillas 0, 1 y 2.",
        "Otro clásico es mezclar texto con números. Si un formulario te entrega \"5\" (entre comillas, es texto) y haces \"5\" + \"5\", JavaScript los pega formando \"55\" en lugar de sumar 10. Además, para la computadora 'Ana' y 'ana' son palabras totalmente distintas si no las conviertes a minúsculas antes de comparar.",
        "Por último, las fechas traen dos sorpresas: formato (03/07 puede ser 3 de julio o 7 de marzo) y zonas horarias (las 01:00 UTC del lunes todavía son domingo en América). Por eso en código serio se usa siempre el formato ISO AAAA-MM-DD y se guarda en UTC.",
      ],
      en: [
        "Nearly all languages start counting at 0 because an index measures 'how many steps from the start': the first item sits 0 steps away. So a 3-item list lives at slots 0, 1, and 2.",
        "Another classic trap is mixing text and numbers. If an input gives you \"5\" (quoted text) and you do \"5\" + \"5\", JavaScript glues them into \"55\" instead of adding to 10. Also, computers treat 'Ana' and 'ana' as completely different strings unless you normalize casing first.",
        "Finally, dates hide two traps: order (03/07 means July 3 or March 7 depending on country) and timezones (Monday 01:00 UTC is still Sunday evening in the Americas). That is why real software stores dates in ISO YYYY-MM-DD format and UTC.",
      ],
    },
    keyTakeaways: {
      es: [
        "El primer elemento de una lista suele estar en [0]; el último en [largo - 1].",
        "\"5\" + \"5\" pega texto (\"55\"); convierte primero con Number() o int() para sumar 10.",
        "Normaliza con .toLowerCase() / .lower() antes de comparar correos o nombres.",
        "Para fechas sin confusión usa ISO (2026-12-21) y piensa siempre en UTC vs. hora local.",
      ],
      en: [
        "The first item of a list is usually [0]; the last is [length - 1].",
        "\"5\" + \"5\" glues text (\"55\"); convert with Number() or int() first to get 10.",
        "Normalize with .toLowerCase() / .lower() before comparing emails or names.",
        "Use ISO dates (2026-12-21) and stay aware of UTC vs. local timezones.",
      ],
    },
    anatomyTokens: [
      {
        id: "zero_index",
        symbol: "lista[0]",
        name: { es: "Índice desde 0", en: "Zero-based index" },
        purpose: {
          es: "Indica cuántos saltos hay desde el inicio: 0 saltos es el primer elemento.",
          en: "Counts steps from the start: 0 steps lands on the first item.",
        },
        shortExample: '["A", "B", "C"][0]  // "A"',
        commonMistake: {
          es: "Pedir lista[3] en una lista de 3 elementos y obtener undefined o IndexError.",
          en: "Asking for list[3] on a 3-item list and hitting undefined or IndexError.",
        },
      },
      {
        id: "text_plus_text",
        symbol: '"5" + "5"',
        name: { es: "Texto vs. número", en: "Text vs. number" },
        purpose: {
          es: "Con comillas es texto: el signo + une letras. Sin comillas es número: el signo + suma.",
          en: "With quotes it is text: + glues characters. Without quotes it is a number: + adds.",
        },
        shortExample: '"5" + "5"  // "55"\n5 + 5      // 10',
        commonMistake: {
          es: "Tomar un precio escrito en un formulario sin convertirlo a número antes de sumar.",
          en: "Reading a price from a form input without converting it to a number before adding.",
        },
      },
      {
        id: "case_sens",
        symbol: '"Ana" != "ana"',
        name: { es: "Mayúsculas y minúsculas", en: "Case sensitivity" },
        purpose: {
          es: "Cada letra mayúscula y minúscula tiene un código interno distinto para la computadora.",
          en: "Uppercase and lowercase letters have different numeric codes to a computer.",
        },
        shortExample: '"Ana".toLowerCase() === "ana"  // true',
        commonMistake: {
          es: "Comparar correos escritos por usuarios sin pasarlos primero a minúsculas.",
          en: "Comparing user emails without converting them to lowercase first.",
        },
      },
      {
        id: "dates_tz",
        symbol: "UTC / ISO",
        name: { es: "Fechas y zonas horarias", en: "Dates and timezones" },
        purpose: {
          es: "Un mismo instante puede ser lunes en Madrid y domingo en Bogotá. ISO evita confundir día y mes.",
          en: "The same moment can be Monday in Madrid and Sunday in Bogota. ISO prevents day/month mix-ups.",
        },
        shortExample: "2026-12-21T02:00:00Z  // UTC",
        commonMistake: {
          es: "Leer '03/07/2026' sin saber si el sistema usa DD/MM o MM/DD.",
          en: "Reading '03/07/2026' without knowing whether the system expects DD/MM or MM/DD.",
        },
      },
    ],
    interactiveSnippet: {
      language: "javascript",
      caption: {
        es: "Toca cada trampa para ver por qué tantos bugs nacen aquí.",
        en: "Tap each trap to see why so many bugs start right here.",
      },
      lines: [
        [
          { text: 'const frutas = ["uva", "pera"]; frutas[0];', tokenId: "zero_index" },
        ],
        [
          { text: '"5" + "5" // "55"  vs  5 + 5 // 10', tokenId: "text_plus_text" },
        ],
        [
          { text: '"Ana" === "ana" // false', tokenId: "case_sens" },
        ],
        [
          { text: '"2026-12-21T02:00:00Z" // ISO + UTC', tokenId: "dates_tz" },
        ],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `frutas = ["uva", "pera"]
print("Primero [0]:", frutas[0])
print("Texto '5'+'5':", "5" + "5")
print("Número int:", int("5") + int("5"))
print("Mismo nombre:", "Ana".lower() == "ana")`,
        note: {
          es: "Python sí te protege de mezclar '5' + 5 (lanza TypeError en vez de adivinar).",
          en: "Python protects you from mixing '5' + 5 by raising a TypeError instead of guessing.",
        },
      },
      javascript: {
        code: `const frutas = ["uva", "pera"];
console.log("Primero [0]:", frutas[0]);
console.log("Texto '5'+'5':", "5" + "5");
console.log("Número:", Number("5") + Number("5"));
console.log("Mismo nombre:", "Ana".toLowerCase() === "ana");`,
        note: {
          es: "En JS, '5' + 5 convierte el 5 en texto y devuelve '55'. ¡Usa Number() explícitamente!",
          en: "In JS, '5' + 5 turns 5 into text and returns '55'. Always convert with Number()!",
        },
      },
      rust: {
        code: `fn main() {
    let frutas = ["uva", "pera"];
    let texto = format!("{}{}", "5", "5");
    let suma: i32 = "5".parse::<i32>().unwrap() + 5;
    println!("{} | {} | {} | {}", frutas[0], texto, suma, "Ana".to_lowercase() == "ana");
}`,
        note: {
          es: "Rust impide mezclar tipos antes siquiera de ejecutar el programa.",
          en: "Rust forbids mixing types before your program even runs.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Bloque 7 · Trampas típicas de los datos
frutas = ["uva", "pera", "mango"]
print("Índice 0 (primera):", frutas[0])
print("Índice 2 (última):", frutas[2])

print("Como texto '5' + '5':", "5" + "5")
print("Como número 5 + 5:", int("5") + int("5"))

print("'Ana' == 'ana':", "Ana" == "ana")
print("Normalizado:", "Ana".lower() == "ana".lower())
`,
        stdin: "",
      },
      javascript: {
        code: `// Bloque 7 · Trampas típicas de los datos
const frutas = ["uva", "pera", "mango"];
console.log("Índice 0 (primera):", frutas[0]);
console.log("Índice 2 (última):", frutas[2]);

console.log("Como texto '5' + '5':", "5" + "5");
console.log("Como número 5 + 5:", Number("5") + Number("5"));

console.log("'Ana' === 'ana':", "Ana" === "ana");
console.log("Normalizado:", "Ana".toLowerCase() === "ana".toLowerCase());
`,
        stdin: "",
      },
    },
    interactiveLab: "data_traps_lab",
    relatedModules: [
      {
        moduleId: "variables-types",
        reason: {
          es: "Repasa string, int, float y boolean si quieres ver los tipos con calma.",
          en: "Review string, int, float, and boolean for a closer look at types.",
        },
      },
      {
        moduleId: "collections-indexing",
        reason: {
          es: "Profundiza en listas, diccionarios e índices negativos.",
          en: "Go deeper into lists, dictionaries, and negative indexing.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "En JavaScript recibes dos valores desde un formulario: precio = \"5\" y envio = \"5\". ¿Qué devuelve precio + envio si olvidas convertirlos a número?",
        en: "In JavaScript a form gives you price = \"5\" and shipping = \"5\". What does price + shipping return if you forget to convert them?",
      },
      options: [
        { es: "\"55\" (texto unido, no sumado).", en: "\"55\" (glued text, not added)." },
        { es: "10 (número exacto).", en: "10 (exact number)." },
        { es: "5 (ignora el segundo valor).", en: "5 (ignores the second value)." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Correcto: ambos vienen entre comillas como texto (string), así que + los concatena en \"55\". Usa Number(precio) + Number(envio) para obtener 10.",
        en: "Correct: both are quoted strings, so + concatenates them into \"55\". Use Number(price) + Number(shipping) to get 10.",
      },
    },
  },

  // 18. Seguridad básica y cómo no perder tu trabajo
  {
    id: "basic-security-backups",
    order: 18,
    block: 7,
    estimatedMinutes: 9,
    level: "practical",
    title: {
      es: "Seguridad básica y cómo no perder tu trabajo",
      en: "Basic security and how not to lose your work",
    },
    subtitle: {
      es: "Qué nunca subir a GitHub, cómo actúa .gitignore, contraseñas con hash y respaldos.",
      en: "What never belongs on GitHub, how .gitignore protects you, password hashes, and backups.",
    },
    summary: {
      es: "Cuida tus secretos (.env.local), usa .gitignore como lista de 'no tocar', entiende por qué las contraseñas no se guardan legibles, detecta enlaces sospechosos y respalda antes de grandes cambios.",
      en: "Protect secrets (.env.local), treat .gitignore as a do-not-upload list, learn why passwords are hashed, spot red flags, and back up before big edits.",
    },
    plainExplanation: {
      es: [
        "Uno de los errores más caros al empezar es subir claves privadas o el archivo .env.local a GitHub. Aunque el repositorio sea 'privado' hoy o borres el archivo mañana, el historial de Git lo recuerda. Por eso existe .gitignore: es literalmente la lista de 'no tocar ni subir' (como dejar las llaves de tu casa fuera de la maleta antes de viajar).",
        "Cuando una app seria guarda tu contraseña, nunca la anota en texto legible como 'perro123'. La convierte con una fórmula de una sola vía (hash): es como licuar una fruta para verificar si es de fresa sin poder volver a armar la fruta entera. Además, aprende a desconfiar de paquetes con nombres parecidos a los populares o enlaces que prometen arreglar tu PC pidiéndote copiar comandos desconocidos.",
        "Y para no perder horas de esfuerzo: antes de un cambio grande, crea una rama nueva en Git, exporta un respaldo JSON (como el que ofrece esta misma app en Progreso) o guarda una copia fechada de tu carpeta.",
      ],
      en: [
        "One of the costliest beginner mistakes is pushing secret keys or .env.local to GitHub. Even if you delete the file later, Git history remembers it. That is why .gitignore exists: it is your 'do not touch or upload' list.",
        "Serious apps never store passwords as readable text like 'dog123'. They turn them into a one-way fingerprint (a hash)—like blending a strawberry so you can verify it's strawberry without reconstructing the berry. Also watch out for typosquatted packages or strangers asking you to paste mysterious commands.",
        "To avoid losing hours of work: before big edits, create a Git branch, export a JSON backup (like in this app's Progress page), or keep a dated folder copy.",
      ],
    },
    keyTakeaways: {
      es: [
        "Nunca subas .env, .env.local, claves API ni contraseñas a GitHub (si pasó, revoca la clave de inmediato).",
        ".gitignore actúa como portero: evita que archivos sensibles o pesados entren al commit.",
        "Las contraseñas reales se guardan como hash irreversible, nunca en texto plano.",
        "Señales de alerta: nombres de librerías raros, enlaces cortos sospechosos y comandos copiados a ciegas.",
        "Respaldo antes de cambios grandes: rama Git + commit limpio + copia externa/JSON.",
      ],
      en: [
        "Never push .env, .env.local, API keys, or passwords to GitHub (if leaked, rotate them immediately).",
        ".gitignore acts as a gatekeeper keeping sensitive or heavy files out of commits.",
        "Real passwords are stored as irreversible hashes, never plain text.",
        "Red flags: weird typosquatted package names, shady links, and blind terminal commands.",
        "Back up before big edits: Git branch + clean commit + external/JSON backup.",
      ],
    },
    anatomyTokens: [
      {
        id: "never_upload",
        symbol: ".env.local",
        name: { es: "Secretos fuera de Git", en: "Secrets out of Git" },
        purpose: {
          es: "Guarda llaves privadas solo en tu computador o panel seguro del hosting.",
          en: "Stores private keys only on your machine or your host's secret settings.",
        },
        shortExample: "SUPABASE_SERVICE_ROLE_KEY=... (¡NUNCA en Git!)",
        commonMistake: {
          es: "Borrar el secreto en un segundo commit pensando que desapareció del historial.",
          en: "Deleting a leaked key in a later commit assuming it vanished from Git history.",
        },
      },
      {
        id: "gitignore_list",
        symbol: ".gitignore",
        name: { es: "Lista de 'no tocar'", en: "Do-not-touch list" },
        purpose: {
          es: "Indica a Git qué archivos y carpetas ignorar siempre (secretos, node_modules, temporales).",
          en: "Tells Git which files and folders to ignore always (secrets, node_modules, temp files).",
        },
        shortExample: ".env\n.env.local\nnode_modules/\n.next/",
        commonMistake: {
          es: "Olvidar agregar .env.local antes del primer git add .",
          en: "Forgetting to list .env.local before running the very first git add .",
        },
      },
      {
        id: "password_hash",
        symbol: "hash(clave)",
        name: { es: "Contraseña ilegible (hash)", en: "Password hash" },
        purpose: {
          es: "Convierte la clave en una huella matemática única de la que nadie puede leer la palabra original.",
          en: "Turns the password into a one-way fingerprint nobody can reverse into the original word.",
        },
        shortExample: '"miClave" -> "$2b$12$k9X... (irreversible)"',
        commonMistake: {
          es: "Guardar contraseñas en un archivo Excel o tabla sin cifrar ni usar un servicio de auth.",
          en: "Storing passwords in plain text inside a table instead of hashing or using an auth service.",
        },
      },
      {
        id: "red_flags",
        symbol: "Señales de alerta",
        name: { es: "Cuidado con librerías y enlaces", en: "Package & link red flags" },
        purpose: {
          es: "Revisa que el nombre del paquete esté bien escrito, tenga uso real y no pida comandos raros.",
          en: "Check package spelling, real adoption, and avoid running mysterious copied commands.",
        },
        shortExample: "reac-router (falso) vs react-router (real)",
        commonMistake: {
          es: "Instalar el primer resultado sin revisar el autor ni el número de descargas.",
          en: "Installing the first typo result without checking author or downloads.",
        },
      },
    ],
    interactiveSnippet: {
      language: "bash",
      caption: {
        es: "Toca cada línea de un .gitignore básico y de buenas prácticas de seguridad.",
        en: "Tap each line of a starter .gitignore and basic safety checklist.",
      },
      lines: [
        [{ text: "# Lista de 'no subir a GitHub'" }],
        [{ text: ".env", tokenId: "never_upload" }],
        [{ text: ".env.local", tokenId: "never_upload" }],
        [{ text: "node_modules/", tokenId: "gitignore_list" }],
        [{ text: "# Claves siempre con " }, { text: "hash irreversible", tokenId: "password_hash" }],
        [{ text: "# Antes de instalar: revisa " }, { text: "señales de alerta", tokenId: "red_flags" }],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador: práctica riesgosa vs. práctica segura",
        en: "Comparator: risky habit vs. safe habit",
      },
      subtitle: {
        es: "Pequeños hábitos que te ahorran sustos y pérdida de trabajo.",
        en: "Small habits that prevent leaks and lost work.",
      },
      items: [
        {
          id: "env-vs-example",
          label: { es: ".env vs .env.example", en: ".env vs .env.example" },
          statusBadge: "secretos",
          inputTitle: { es: "❌ .env.local (NO subir)", en: "❌ .env.local (DO NOT upload)" },
          inputCode: `API_KEY=sk-live-987654321real
DB_PASS=miPasswordReal`,
          outputTitle: { es: "✅ .env.example (SÍ subir)", en: "✅ .env.example (SAFE to share)" },
          outputCode: `API_KEY=tu_clave_aqui
DB_PASS=tu_password_aqui`,
          note: {
            es: "El archivo de ejemplo enseña qué variables necesita el proyecto sin revelar ningún secreto.",
            en: "The example file documents required variables without leaking a single secret.",
          },
        },
        {
          id: "backup-before-big",
          label: { es: "Respaldar antes", en: "Back up first" },
          statusBadge: "respaldo",
          inputTitle: { es: "❌ Cambio grande sin red", en: "❌ Big edit with no net" },
          inputCode: `Borrar y reescribir 10 archivos directo en main`,
          outputTitle: { es: "✅ Cambio con respaldo", en: "✅ Edit with safety net" },
          outputCode: `git switch -c respaldo-cambios
git status
# + Exportar JSON en Progreso si hay datos locales`,
          note: {
            es: "Si algo sale mal en tu experimento, vuelves a main en un segundo sin perder nada.",
            en: "If your experiment breaks, you jump back to main in a second with nothing lost.",
          },
        },
      ],
    },
    interactiveLab: "security_checklist_lab",
    relatedModules: [
      {
        moduleId: "terminal-and-git",
        reason: {
          es: "Repasa git status, branch y commit para proteger cada avance.",
          en: "Review git status, branch, and commit to protect every step.",
        },
      },
      {
        moduleId: "frontend-backend-api-db",
        reason: {
          es: "Ve por qué las variables secretas solo deben leerse en el Backend.",
          en: "See why secret variables must only be read on the Backend.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "Subiste por accidente tu archivo .env.local con una clave secreta a un repositorio público de GitHub. ¿Cuál es el paso más importante?",
        en: "You accidentally pushed .env.local containing a secret key to a public GitHub repo. What is the most important step?",
      },
      options: [
        { es: "Revocar y cambiar esa clave de inmediato, y añadir .env.local a .gitignore.", en: "Revoke and rotate that key immediately, and add .env.local to .gitignore." },
        { es: "Solo borrar el archivo en el siguiente commit y seguir usando la misma clave.", en: "Just delete the file in the next commit and keep using the same key." },
        { es: "Cambiar el nombre de la carpeta en tu computador.", en: "Rename the folder on your computer." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Correcto: una vez expuesta en Git, considera la clave comprometida. Cámbiala primero y protege futuros commits con .gitignore.",
        en: "Correct: once exposed in Git, assume the key is compromised. Rotate it first and guard future commits with .gitignore.",
      },
    },
  },

  // 19. Diseño para personas reales (usabilidad, contraste y PWA)
  {
    id: "design-for-real-people-pwa",
    order: 19,
    block: 7,
    estimatedMinutes: 8,
    level: "practical",
    title: {
      es: "Diseño para personas reales (usabilidad, contraste y PWA)",
      en: "Design for real people (usability, contrast, and PWA)",
    },
    subtitle: {
      es: "Contraste legible, botones cómodos para el dedo, jerarquía visual y cómo funciona una PWA.",
      en: "Readable contrast, thumb-friendly buttons, visual hierarchy, and how a PWA works.",
    },
    summary: {
      es: "Aplica principios prácticos para que tu app se entienda y se toque bien en celular y PC: contraste letra/fondo, áreas táctiles ~44px, jerarquía y magia básica de una PWA.",
      en: "Apply practical habits so your app reads and taps well on phone and desktop: text/background contrast, ~44px tap targets, hierarchy, and simple PWA basics.",
    },
    plainExplanation: {
      es: [
        "Una app puede tener el mejor código del mundo, pero si el usuario no logra leer un botón o se equivoca al tocarlo en el celular, la abandona. El contraste mide qué tanto resalta la letra frente al fondo: texto blanco sobre un botón verde muy claro se pierde bajo el sol; texto oscuro o un fondo verde intenso (mínimo 4.5:1) se lee al instante.",
        "En pantalla táctil, el dedo es mucho menos preciso que la flecha del mouse. Por eso los botones cómodos miden al menos 44 px de alto y tienen aire alrededor. Además, la jerarquía visual ordena la atención: un solo título grande, un subtítulo suave y un botón principal destacado dicen qué hacer primero sin leer un manual.",
        "Finalmente, una PWA (Progressive Web App) es una página web con superpoderes: se puede instalar en la pantalla de inicio como una app normal y usa un pequeño ayudante en segundo plano (Service Worker) junto con almacenamiento local (IndexedDB) para seguir abriendo y guardando tu avance aunque te quedes sin internet.",
      ],
      en: [
        "An app can have flawless code, yet users leave if text is hard to read or buttons are frustrating to tap. Contrast measures how strongly text stands out from its background: white text on pale mint washes out in daylight; deep teal or dark text (4.5:1+ ratio) reads immediately.",
        "On phones, a thumb is much wider than a mouse cursor. Comfortable buttons are at least 44 px tall with breathing room. Visual hierarchy guides the eye: one clear title, a calmer subtitle, and one primary action show what to do first.",
        "Finally, a PWA (Progressive Web App) is a website with superpowers: it installs onto your home screen and pairs a background helper (Service Worker) with local storage (IndexedDB) so it keeps opening and saving progress even offline.",
      ],
    },
    keyTakeaways: {
      es: [
        "Contraste mínimo recomendado (WCAG AA): 4.5:1 para texto normal (evita blanco sobre tonos claros).",
        "Tamaño táctil cómodo en celular: alrededor de 44×44 px para tocar sin fallar.",
        "Jerarquía visual clara: 1 acción principal destacada por pantalla y buen espacio en blanco.",
        "PWA = web instalable + Service Worker (caché offline) + IndexedDB (datos guardados en el dispositivo).",
      ],
      en: [
        "Recommended minimum contrast (WCAG AA): 4.5:1 for normal text (avoid white on pale buttons).",
        "Comfortable mobile tap target: around 44×44 px so thumbs hit cleanly.",
        "Clear visual hierarchy: 1 main call-to-action per screen plus breathing room.",
        "PWA = installable web app + Service Worker (offline cache) + IndexedDB (local data).",
      ],
    },
    anatomyTokens: [
      {
        id: "contrast_ratio",
        symbol: "4.5:1 AA",
        name: { es: "Contraste legible", en: "Readable contrast" },
        purpose: {
          es: "Asegura que cualquier persona pueda leer la letra sin forzar la vista, incluso en modo oscuro o bajo el sol.",
          en: "Ensures anyone can read text comfortably in dark mode or bright daylight.",
        },
        shortExample: "#ffffff sobre #0f766e -> 5.4:1 ✅\n#ffffff sobre #86efac -> 1.4:1 ❌",
        commonMistake: {
          es: "Poner texto gris clarito o blanco sobre un botón pastel solo porque 'se ve delicado'.",
          en: "Using pale gray or white text over pastel buttons just because it looks trendy.",
        },
      },
      {
        id: "tap_target",
        symbol: "44px",
        name: { es: "Tamaño para el dedo", en: "Thumb tap target" },
        purpose: {
          es: "Es el área mínima recomendada para tocar botones y enlaces en celular sin rozar el de al lado.",
          en: "The recommended minimum area to tap mobile buttons cleanly without mis-taps.",
        },
        shortExample: "min-h-11 (44px) en Tailwind",
        commonMistake: {
          es: "Iconos de 20 px pegados uno al lado del otro que obligan a hacer zoom.",
          en: "Tiny 20 px icons packed side by side that force users to pinch-zoom.",
        },
      },
      {
        id: "visual_hierarchy",
        symbol: "Título > Texto > CTA",
        name: { es: "Jerarquía visual", en: "Visual hierarchy" },
        purpose: {
          es: "Usa tamaño, peso y color para que el ojo entienda en 2 segundos qué es lo más importante.",
          en: "Uses size, weight, and color so the eye spots what matters in 2 seconds.",
        },
        shortExample: "1 botón principal relleno + secundarios suaves",
        commonMistake: {
          es: "Pintar 5 botones distintos con el mismo color chillón compitiendo entre sí.",
          en: "Making 5 buttons equally loud so nothing feels like the main action.",
        },
      },
      {
        id: "pwa_offline",
        symbol: "Service Worker",
        name: { es: "PWA sin internet", en: "Offline PWA" },
        purpose: {
          es: "Guarda los archivos base de la web en caché para que la app abra aunque se caiga el Wi-Fi.",
          en: "Caches core app files locally so the app still opens when Wi-Fi drops.",
        },
        shortExample: "manifest.ts + sw.ts + IndexedDB",
        commonMistake: {
          es: "Creer que una PWA funciona mágicamente sin guardar primero sus datos en IndexedDB o caché.",
          en: "Expecting offline support to work magically without caching or IndexedDB.",
        },
      },
    ],
    interactiveSnippet: {
      language: "http",
      caption: {
        es: "Toca cada principio para ver cómo mejora una pantalla real para personas reales.",
        en: "Tap each principle to see how it improves a real interface.",
      },
      lines: [
        [{ text: "Contraste texto/fondo: ", }, { text: "mínimo 4.5:1 (WCAG AA)", tokenId: "contrast_ratio" }],
        [{ text: "Botones en celular:    " }, { text: "mínimo 44px de alto", tokenId: "tap_target" }],
        [{ text: "Orden de lectura:      " }, { text: "Título > Subtítulo > 1 CTA", tokenId: "visual_hierarchy" }],
        [{ text: "App instalable:        " }, { text: "Service Worker + IndexedDB", tokenId: "pwa_offline" }],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador: web tradicional vs. PWA cuidada",
        en: "Comparator: traditional site vs. thoughtful PWA",
      },
      subtitle: {
        es: "Lo que nota una persona real en su celular cuando cuidas usabilidad y modo offline.",
        en: "What a real person notices on mobile when usability and offline mode matter.",
      },
      items: [
        {
          id: "offline-behavior",
          label: { es: "Se cae el internet", en: "Internet drops" },
          statusBadge: "PWA",
          inputTitle: { es: "Web tradicional sin caché", en: "Traditional site" },
          inputCode: `Usuario abre la app en el bus sin señal:
-> Pantalla blanca / 'Sin conexión a Internet'`,
          outputTitle: { es: "PWA con Service Worker + IndexedDB", en: "PWA with Service Worker + IndexedDB" },
          outputCode: `Usuario abre la app sin señal:
-> Carga pantallas cacheadas y lee su progreso local
-> Sincroniza cuando vuelve la señal`,
          note: {
            es: "Justo así funciona Kubo: tus módulos y avances viven primero en IndexedDB.",
            en: "That is exactly how Kubo works: modules and progress live locally first.",
          },
        },
        {
          id: "contrast-tap",
          label: { es: "Contraste y tacto", en: "Contrast & tap" },
          statusBadge: "UX",
          inputTitle: { es: "❌ Difícil de usar", en: "❌ Hard to use" },
          inputCode: `Botón 24px alto, texto blanco sobre menta pálida (1.4:1)`,
          outputTitle: { es: "✅ Cómodo para todos", en: "✅ Comfortable for all" },
          outputCode: `Botón 44px alto, texto blanco sobre verde bosque (5.4:1)`,
          note: {
            es: "Si no puedes tocarlo cómodamente con el pulgar sosteniendo el celular con una mano, hazlo más grande.",
            en: "If you can't hit it comfortably with one thumb, make it taller.",
          },
        },
      ],
    },
    interactiveLab: "ux_pwa_lab",
    relatedModules: [
      {
        moduleId: "internet-domains-ports-cache",
        reason: {
          es: "Conecta la idea de caché del navegador con cómo una PWA la usa para responder offline.",
          en: "Connect browser caching with how a PWA leverages it offline.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "Estás diseñando un botón principal para celulares. ¿Qué combinación es más cómoda y legible?",
        en: "You are designing a primary button for phones. Which choice is easier to read and tap?",
      },
      options: [
        { es: "44 px de alto con alto contraste (ej. texto blanco sobre verde oscuro).", en: "44 px tall with strong contrast (e.g. white text on deep green)." },
        { es: "22 px de alto con texto blanco sobre verde muy claro.", en: "22 px tall with white text on pale green." },
        { es: "Ocultar el botón hasta que el usuario pase el mouse por encima.", en: "Hide the button until the user hovers a mouse." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Correcto: en celular no existe 'pasar el mouse'; 44 px de altura y buen contraste evitan errores y fatiga visual.",
        en: "Correct: mobile has no hover cursor; 44 px height and strong contrast prevent mis-taps and eye strain.",
      },
    },
  },

  // 20. Cómo se divide un proyecto real (mapa antes de construir)
  {
    id: "project-folder-map",
    order: 20,
    block: 7,
    estimatedMinutes: 9,
    level: "practical",
    title: {
      es: "Cómo se divide un proyecto real (mapa antes de construir)",
      en: "How a real project is split (map before building)",
    },
    subtitle: {
      es: "Separar interfaz (UI), reglas (lógica) y datos para evitar un único archivo gigante.",
      en: "Separate UI, logic rules, and data to avoid one giant tangled file.",
    },
    summary: {
      es: "Aprende el mapa de carpetas que usan los proyectos reales (components, lib, content/data) y prueba qué carpeta abrir ante cada cambio cotidiano.",
      en: "Learn the folder map real projects use (components, lib, content/data) and test which folder handles each everyday change.",
    },
    plainExplanation: {
      es: [
        "Cuando alguien hace su primer proyecto, suele poner todo en un solo archivo gigante de 2,000 líneas: botones, colores, cálculos y guardado de datos revueltos. Al principio parece rápido, pero cuando quieres cambiar una sola cosa tienes miedo de romper otras cinco.",
        "La solución es organizar tu proyecto como una casa: cada habitación tiene su función. En 'components/' (Interfaz/UI) va lo que la persona ve y toca; en 'lib/' (Lógica) van las reglas, validaciones y cálculos; y en 'content/' o 'storage/' (Datos) vive la información que se lee o se guarda. Así puedes cambiar el color de un botón sin tocar la base de datos, y ajustar una fórmula sin desarmar la pantalla.",
      ],
      en: [
        "Beginners often put everything into one 2,000-line file: buttons, colors, math, and database code all tangled together. It feels fast on day one, but soon changing one detail risks breaking five others.",
        "Think of a project like a house where each room has one job. 'components/' (UI) holds what users see and tap; 'lib/' (Logic) holds rules, validation, and calculations; and 'content/' or 'storage/' (Data) holds information being read or saved. Now you can restyle a button without risking the database, or fix a rule without breaking the layout.",
      ],
    },
    keyTakeaways: {
      es: [
        "Separar UI, Lógica y Datos evita archivos gigantes imposibles de mantener.",
        "Interfaz (components / app): botones, pantallas, colores y textos visibles.",
        "Lógica (lib): cálculos, validaciones, reglas de negocio y sincronización.",
        "Datos (content / storage / supabase): contenido, esquemas, IndexedDB y base de datos.",
        "Antes de crear código nuevo, dibuja en 1 minuto en qué carpeta irá cada pieza.",
      ],
      en: [
        "Splitting UI, Logic, and Data prevents giant unmaintainable files.",
        "UI (components / app): buttons, screens, colors, and visible text.",
        "Logic (lib): math, validations, business rules, and sync code.",
        "Data (content / storage / supabase): content, schemas, IndexedDB, and database.",
        "Before coding something new, spend 1 minute sketching which folder owns each piece.",
      ],
    },
    anatomyTokens: [
      {
        id: "ui_layer",
        symbol: "src/components/",
        name: { es: "Interfaz (UI)", en: "Interface (UI)" },
        purpose: {
          es: "Todo lo que el usuario ve y toca: tarjetas, menús, botones, formularios y colores.",
          en: "Everything the user sees and touches: cards, menus, buttons, forms, and colors.",
        },
        shortExample: "src/components/views/FundamentalsView.tsx",
        commonMistake: {
          es: "Meter consultas directas a la base de datos y cálculos largos dentro de un botón.",
          en: "Stuffing raw database queries and complex math directly inside a button component.",
        },
      },
      {
        id: "logic_layer",
        symbol: "src/lib/",
        name: { es: "Reglas y lógica", en: "Rules & logic" },
        purpose: {
          es: "Funciones puras que deciden, calculan, validan o sincronizan información sin preocuparse por colores.",
          en: "Pure functions that decide, calculate, validate, or sync data without caring about styling.",
        },
        shortExample: "src/lib/storage/cloud-sync.ts",
        commonMistake: {
          es: "Duplicar la misma regla o fórmula en tres pantallas diferentes.",
          en: "Copy-pasting the same rule or formula across three different screens.",
        },
      },
      {
        id: "data_layer",
        symbol: "content/ · storage/",
        name: { es: "Datos y contenido", en: "Data & content" },
        purpose: {
          es: "Guarda los textos de lecciones, archivos JSON, IndexedDB y el acceso a la base de datos.",
          en: "Holds lesson content, JSON files, IndexedDB persistence, and database access.",
        },
        shortExample: "src/content/fundamentals-guide.ts",
        commonMistake: {
          es: "Dejar textos o datos fijos repetidos a mano dentro de 10 componentes.",
          en: "Hardcoding counts or duplicate text across 10 separate components.",
        },
      },
      {
        id: "monolith_trap",
        symbol: "todo-en-uno.js",
        name: { es: "Trampa del archivo gigante", en: "Giant single-file trap" },
        purpose: {
          es: "Juntar UI + lógica + datos en un único archivo hace difícil encontrar errores o colaborar.",
          en: "Mixing UI + logic + data in one file makes finding bugs or collaborating painful.",
        },
        shortExample: "app.js (2,400 líneas mezcladas) ❌",
        commonMistake: {
          es: "Seguir agregando funciones al mismo archivo hasta que nadie se atreve a tocarlo.",
          en: "Keeping everything in one file until nobody dares edit it.",
        },
      },
    ],
    interactiveSnippet: {
      language: "bash",
      caption: {
        es: "Toca cada carpeta del mapa real de este proyecto para ver qué guarda.",
        en: "Tap each folder in this project's real map to see what lives inside.",
      },
      lines: [
        [{ text: "mi-proyecto/" }],
        [{ text: "├── src/components/   ", tokenId: "ui_layer" }, { text: "# qué ve la persona" }],
        [{ text: "├── src/lib/          ", tokenId: "logic_layer" }, { text: "# reglas y cálculos" }],
        [{ text: "├── src/content/      ", tokenId: "data_layer" }, { text: "# datos y módulos" }],
        [{ text: "└── ❌ todo-en-uno.js ", tokenId: "monolith_trap" }, { text: "# evita este caos" }],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador: 1 archivo gigante vs. capas ordenadas",
        en: "Comparator: 1 giant file vs. organized layers",
      },
      subtitle: {
        es: "Imagina que quieres cambiar la regla de puntuación de un módulo.",
        en: "Imagine you need to change how a module's progress score is calculated.",
      },
      items: [
        {
          id: "monolith-vs-split",
          label: { es: "Cambio de regla", en: "Changing a rule" },
          statusBadge: "mapa",
          inputTitle: { es: "❌ En un archivo gigante", en: "❌ Inside one giant file" },
          inputCode: `archivo-gigante.tsx (2,400 líneas)
- Colores en la línea 120
- Cálculo mezclado en la 650 y 1,400
- Riesgo alto de romper el diseño`,
          outputTitle: { es: "✅ En carpetas separadas", en: "✅ In separated folders" },
          outputCode: `Abres solo: src/lib/storage/fundamentals-progress.ts
- La UI sigue intacta en src/components/
- Los datos siguen intactos en src/content/`,
          note: {
            es: "Separar capas no es solo para empresas grandes: te ahorra tiempo incluso en proyectos personales.",
            en: "Separating layers isn't just for big teams—it saves time on solo projects too.",
          },
        },
        {
          id: "scale-example",
          label: { es: "Sumar módulos nuevos", en: "Adding new modules" },
          statusBadge: "escalar",
          inputTitle: { es: "❌ Números fijos en el código", en: "❌ Hardcoded totals" },
          inputCode: `<h1>Fundamentos (12 módulos)</h1>
// Tienes que buscar y editar 6 archivos a mano`,
          outputTitle: { es: "✅ Total calculado desde los datos", en: "✅ Computed from data" },
          outputCode: `<h1>Fundamentos ({modules.length} módulos)</h1>
// Agregas 1 módulo en content/ y todo se actualiza solo`,
          note: {
            es: "Por eso en Kubo los contadores de portada, bloques y Progreso leen el total real desde los datos.",
            en: "That is why Kubo calculates totals dynamically on Home, blocks, and Progress.",
          },
        },
      ],
    },
    interactiveLab: "project_map_lab",
    relatedModules: [
      {
        moduleId: "frontend-backend-api-db",
        reason: {
          es: "Conecta este mapa de carpetas con cómo viajan los datos entre Frontend, API y BD.",
          en: "Connect this folder map with how data moves across Frontend, API, and DB.",
        },
      },
      {
        moduleId: "computer-inside-files-paths",
        reason: {
          es: "Repasa rutas relativas (./ y ../) para importar archivos entre carpetas sin error.",
          en: "Review relative paths (./ and ../) to import cleanly across folders.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "En un proyecto ordenado en capas, quieres cambiar únicamente el color y tamaño de un botón sin tocar cálculos ni base de datos. ¿A qué carpeta vas primero?",
        en: "In an organized project, you only want to tweak a button's color and size without touching math or the database. Which folder do you open first?",
      },
      options: [
        { es: "Interfaz / UI (ej. src/components/).", en: "Interface / UI (e.g. src/components/)." },
        { es: "Migraciones SQL de la base de datos.", en: "Database SQL migrations." },
        { es: "El archivo .env.local de secretos.", en: "The .env.local secrets file." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Correcto: los botones y estilos viven en la capa de interfaz (UI), así tu cambio visual nunca pone en riesgo las reglas ni los datos.",
        en: "Correct: buttons and styles live in the UI layer, so a visual tweak never risks your rules or data.",
      },
    },
  },
];
