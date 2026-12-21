import { z } from "zod";
import { LocalizedTextSchema } from "@/lib/contracts";

export const TechGlossaryCategorySchema = z.enum([
  "datos",
  "git",
  "web",
  "errores",
  "flujo",
]);
export type TechGlossaryCategory = z.infer<typeof TechGlossaryCategorySchema>;

export const TechGlossaryEntrySchema = z.object({
  id: z.string().min(1),
  term: z.string().min(1),
  pronunciation: z.string().min(1),
  category: TechGlossaryCategorySchema,
  meaning: LocalizedTextSchema,
  analogy: LocalizedTextSchema,
  example: z.string().min(1),
});
export type TechGlossaryEntry = z.infer<typeof TechGlossaryEntrySchema>;

export const TechGlossarySchema = z
  .array(TechGlossaryEntrySchema)
  .min(35)
  .max(80)
  .superRefine((entries, ctx) => {
    const seen = new Set<string>();
    entries.forEach((entry, index) => {
      if (seen.has(entry.id)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "id"],
          message: `Duplicate glossary term id "${entry.id}"`,
        });
      }
      seen.add(entry.id);
    });
  });

const RAW_SURVIVAL_TECH_GLOSSARY = [
  // Datos
  {
    id: "string",
    term: "string",
    pronunciation: "string",
    category: "datos",
    meaning: {
      es: "Texto literal entre comillas (palabras, frases o símbolos).",
      en: "Literal text inside quotes (words, sentences, or symbols).",
    },
    analogy: {
      es: "Un collar donde cada cuenta es una letra.",
      en: "A bead necklace where every bead is one character.",
    },
    example: '"Hola mundo"',
  },
  {
    id: "array",
    term: "array",
    pronunciation: "a-réi",
    category: "datos",
    meaning: {
      es: "Lista ordenada de elementos guardados bajo un mismo nombre.",
      en: "An ordered list of items stored under a single name.",
    },
    analogy: {
      es: "Un estante numerado empezando desde el 0.",
      en: "A numbered shelf starting at slot 0.",
    },
    example: '["café", "té", "agua"]',
  },
  {
    id: "object",
    term: "object",
    pronunciation: "ób-yect",
    category: "datos",
    meaning: {
      es: "Dato agrupado en pares etiqueta: valor.",
      en: "Data grouped into key: value pairs.",
    },
    analogy: {
      es: "Una ficha de contacto con nombre, teléfono y ciudad.",
      en: "A contact card with name, phone, and city.",
    },
    example: '{ nombre: "Ana", edad: 24 }',
  },
  {
    id: "boolean",
    term: "boolean",
    pronunciation: "bú-li-an",
    category: "datos",
    meaning: {
      es: "Valor que solo puede ser verdadero (true) o falso (false).",
      en: "A value that can only be true or false.",
    },
    analogy: {
      es: "Un interruptor de luz: encendido o apagado.",
      en: "A light switch: either on or off.",
    },
    example: "conectado = true",
  },
  {
    id: "integer",
    term: "integer (int)",
    pronunciation: "ín-te-yer",
    category: "datos",
    meaning: {
      es: "Número entero sin decimales.",
      en: "A whole number with no decimal part.",
    },
    analogy: {
      es: "Contar manzanas completas en una canasta.",
      en: "Counting whole apples in a basket.",
    },
    example: "vidas = 3",
  },
  {
    id: "variable",
    term: "variable",
    pronunciation: "vé-ri-a-bol",
    category: "datos",
    meaning: {
      es: "Nombre con el que guardas un dato para volver a usarlo.",
      en: "A name that holds a value so you can reuse it later.",
    },
    analogy: {
      es: "Una caja con etiqueta escrita en marcador.",
      en: "A storage box with a labeled sticker.",
    },
    example: 'ciudad = "Lima"',
  },
  {
    id: "undefined",
    term: "undefined",
    pronunciation: "an-di-fáind",
    category: "datos",
    meaning: {
      es: "Valor que todavía no fue asignado (existe la caja, pero está sin llenar).",
      en: "A value that has not been assigned yet.",
    },
    analogy: {
      es: "Pedir un cajón nuevo al que nadie le metió nada aún.",
      en: "Opening a brand-new drawer nobody filled yet.",
    },
    example: "let saludo; // undefined",
  },
  {
    id: "null",
    term: "null",
    pronunciation: "nol",
    category: "datos",
    meaning: {
      es: "Vacío puesto a propósito: significa 'no hay dato aquí'.",
      en: "An intentional empty value meaning 'nothing here'.",
    },
    analogy: {
      es: "Escribir 'sin foto' en un formulario de perfil.",
      en: "Marking a form field intentionally as 'no photo'.",
    },
    example: "fotoPerfil = null",
  },
  {
    id: "parse",
    term: "parse",
    pronunciation: "pars",
    category: "datos",
    meaning: {
      es: "Leer texto crudo y convertirlo en un dato ordenado (número, fecha o JSON).",
      en: "Read raw text and turn it into structured data (number, date, or JSON).",
    },
    analogy: {
      es: "Traducir una nota escrita a mano a una tabla limpia.",
      en: "Turning a handwritten receipt into a clean spreadsheet row.",
    },
    example: 'JSON.parse(\'{"ok":true}\')',
  },
  {
    id: "return",
    term: "return",
    pronunciation: "ri-térn",
    category: "datos",
    meaning: {
      es: "Entrega el resultado de una función y termina su ejecución.",
      en: "Hands back the result of a function and exits it.",
    },
    analogy: {
      es: "La licuadora que te devuelve el jugo servido en el vaso.",
      en: "A vending machine dropping your snack in the tray.",
    },
    example: "return precio * 1.19",
  },

  // Flujo y código
  {
    id: "function",
    term: "function",
    pronunciation: "fánk-shon",
    category: "flujo",
    meaning: {
      es: "Receta reutilizable con nombre que hace una tarea concreta.",
      en: "A named, reusable recipe that performs one task.",
    },
    analogy: {
      es: "El botón 'calentar 1 min' del microondas.",
      en: "The 'reheat 1 min' preset button on a microwave.",
    },
    example: "function saludar(nombre) { ... }",
  },
  {
    id: "parameter",
    term: "parameter",
    pronunciation: "pa-rá-me-ter",
    category: "flujo",
    meaning: {
      es: "Dato de entrada que espera una función entre paréntesis.",
      en: "An input value a function expects inside its parentheses.",
    },
    analogy: {
      es: "El espacio en blanco de una receta: 'agrega ___ cucharadas'.",
      en: "A blank in a recipe: 'add ___ spoons'.",
    },
    example: "function sumar(a, b)",
  },
  {
    id: "loop",
    term: "loop",
    pronunciation: "lup",
    category: "flujo",
    meaning: {
      es: "Bloque que se repite varias veces automáticamente.",
      en: "A block of code that repeats automatically.",
    },
    analogy: {
      es: "Repartir una carta en cada buzón del pasillo.",
      en: "Dropping one letter into every mailbox down a hall.",
    },
    example: "for (const item of lista) { ... }",
  },
  {
    id: "import",
    term: "import",
    pronunciation: "ím-port",
    category: "flujo",
    meaning: {
      es: "Trae código o herramientas ya escritas en otro archivo.",
      en: "Brings in code or helpers written in another file.",
    },
    analogy: {
      es: "Pedir prestada una herramienta de la caja del vecino.",
      en: "Borrowing a tool from the next room's toolbox.",
    },
    example: 'import { useState } from "react"',
  },
  {
    id: "export",
    term: "export",
    pronunciation: "éks-port",
    category: "flujo",
    meaning: {
      es: "Hace que una función o dato pueda usarse desde otros archivos.",
      en: "Makes a function or value available to other files.",
    },
    analogy: {
      es: "Poner un producto en la vitrina para que otros lo tomen.",
      en: "Placing an item on the counter so other rooms can use it.",
    },
    example: "export function calcularTotal() {}",
  },
  {
    id: "package",
    term: "package",
    pronunciation: "pá-kech",
    category: "flujo",
    meaning: {
      es: "Paquete de código listo que instalas para no reinventar la rueda.",
      en: "A ready-made bundle of code you install instead of rewriting.",
    },
    analogy: {
      es: "Comprar una salsa lista en lugar de moler cada tomate.",
      en: "Buying a ready-made toolkit instead of forging wrenches.",
    },
    example: "npm install lucide-react",
  },
  {
    id: "dependency",
    term: "dependency",
    pronunciation: "di-pén-den-si",
    category: "flujo",
    meaning: {
      es: "Otro paquete del que tu proyecto necesita para funcionar.",
      en: "Another package your project relies on to run.",
    },
    analogy: {
      es: "El café necesita agua caliente: sin agua no sale la taza.",
      en: "A bicycle needs chains and tires to actually roll.",
    },
    example: '"dependencies": { "next": "..." }',
  },
  {
    id: "build",
    term: "build",
    pronunciation: "bild",
    category: "flujo",
    meaning: {
      es: "Empaqueta y comprueba tu código para dejarlo listo para usuarios reales.",
      en: "Bundles and checks your code so it is ready for real users.",
    },
    analogy: {
      es: "Cocinar y emplatar el pedido antes de sacarlo al salón.",
      en: "Boxing and sealing the order before putting it on the truck.",
    },
    example: "npm run build",
  },
  {
    id: "deploy",
    term: "deploy",
    pronunciation: "di-plói",
    category: "flujo",
    meaning: {
      es: "Publicar tu app en Internet para que cualquiera pueda abrirla.",
      en: "Publishing your app online so anyone can visit it.",
    },
    analogy: {
      es: "Abrir las puertas de la tienda después de acomodar los estantes.",
      en: "Flipping the shop sign from Closed to Open.",
    },
    example: "Publicar en Vercel / Netlify",
  },
  {
    id: "env",
    term: "env (.env)",
    pronunciation: "enf / dot enf",
    category: "flujo",
    meaning: {
      es: "Variables de entorno: ajustes y claves secretas guardadas fuera del código.",
      en: "Environment variables: config and secrets kept outside source code.",
    },
    analogy: {
      es: "La llave de tu casa: no la pegas en la puerta ni la subes a redes.",
      en: "A house key stored in your safe, never taped to the front door.",
    },
    example: "API_KEY=secreto_privado",
  },
  {
    id: "path",
    term: "path",
    pronunciation: "paf",
    category: "flujo",
    meaning: {
      es: "Dirección exacta de una carpeta o archivo en el disco.",
      en: "The exact address of a folder or file on disk.",
    },
    analogy: {
      es: "La dirección postal: país, calle, edificio y apartamento.",
      en: "A street address: city, road, building, and apartment.",
    },
    example: "src/app/page.tsx",
  },
  {
    id: "root",
    term: "root",
    pronunciation: "rut",
    category: "flujo",
    meaning: {
      es: "La carpeta principal (base) desde donde cuelgan todas las demás.",
      en: "The top-level folder that holds everything else.",
    },
    analogy: {
      es: "La entrada principal del edificio donde empieza el directorio.",
      en: "The lobby directory where every floor branches out.",
    },
    example: "C:\\ o / en Linux/Mac",
  },
  {
    id: "render",
    term: "render",
    pronunciation: "rén-der",
    category: "flujo",
    meaning: {
      es: "Dibujar o actualizar en pantalla lo que el usuario ve.",
      en: "Drawing or updating what the user sees on screen.",
    },
    analogy: {
      es: "Pintar el escenario justo antes de subir el telón.",
      en: "Setting the stage and turning on the lights for the audience.",
    },
    example: "React vuelve a renderizar la lista",
  },

  // Git
  {
    id: "branch",
    term: "branch",
    pronunciation: "branch",
    category: "git",
    meaning: {
      es: "Copia paralela del proyecto para probar cambios sin dañar la principal.",
      en: "A parallel copy of your project for safe changes.",
    },
    analogy: {
      es: "Hacer una fotocopia de un dibujo antes de probar otro color.",
      en: "Drafting an edit on tracing paper before touching the original.",
    },
    example: "git switch -c prueba-color",
  },
  {
    id: "commit",
    term: "commit",
    pronunciation: "ko-mít",
    category: "git",
    meaning: {
      es: "Punto de guardado con mensaje en el historial de Git.",
      en: "A labeled save point in your Git history.",
    },
    analogy: {
      es: "Guardar partida en un videojuego con un nombre claro.",
      en: "Saving your game slot with a note of where you are.",
    },
    example: 'git commit -m "Agrega botón"',
  },
  {
    id: "merge",
    term: "merge",
    pronunciation: "merch",
    category: "git",
    meaning: {
      es: "Unir los cambios de una rama dentro de otra.",
      en: "Combine changes from one branch into another.",
    },
    analogy: {
      es: "Pasar en limpio los apuntes aprobados al cuaderno principal.",
      en: "Blending two recipe edits back into one master card.",
    },
    example: "git merge prueba-color",
  },

  // Web
  {
    id: "localhost",
    term: "localhost",
    pronunciation: "lóu-cal-joust",
    category: "web",
    meaning: {
      es: "Dirección que siempre apunta a tu propio computador (127.0.0.1).",
      en: "An address that always points to your own computer (127.0.0.1).",
    },
    analogy: {
      es: "Decir 'mi propia casa': si otro lo dice, apunta a la suya.",
      en: "Saying 'my house': on someone else's phone it means their house.",
    },
    example: "http://localhost:3000",
  },
  {
    id: "port",
    term: "port",
    pronunciation: "port",
    category: "web",
    meaning: {
      es: "Número de 'puerta' en una dirección para distinguir varios programas.",
      en: "A door number in an address that separates running services.",
    },
    analogy: {
      es: "El número de apartamento dentro del mismo edificio.",
      en: "The apartment number inside the same street address.",
    },
    example: ":3000 o :5432",
  },
  {
    id: "cache",
    term: "cache",
    pronunciation: "cash / ca-shé",
    category: "web",
    meaning: {
      es: "Copia rápida que guarda el navegador para no descargar todo de nuevo.",
      en: "A quick saved copy your browser keeps so pages load faster.",
    },
    analogy: {
      es: "Dejar el libro sobre la mesa en vez de ir a la biblioteca cada vez.",
      en: "Keeping a book on your desk instead of walking to the library.",
    },
    example: "Ctrl + F5 fuerza copia nueva",
  },
  {
    id: "fetch",
    term: "fetch",
    pronunciation: "fech",
    category: "web",
    meaning: {
      es: "Pedir datos a una dirección de Internet o API desde el código.",
      en: "Ask a URL or API for data from your code.",
    },
    analogy: {
      es: "Mandar un mensajero a buscar el menú del restaurante.",
      en: "Sending a courier to grab the latest menu.",
    },
    example: 'fetch("/api/cursos")',
  },
  {
    id: "request",
    term: "request",
    pronunciation: "ri-kuést",
    category: "web",
    meaning: {
      es: "Petición que tu navegador o app le envía al servidor.",
      en: "The message your browser or app sends to a server.",
    },
    analogy: {
      es: "La orden que le dictas al mesero en la mesa.",
      en: "The food order you hand to the waiter.",
    },
    example: "GET /perfil",
  },
  {
    id: "response",
    term: "response",
    pronunciation: "ris-póns",
    category: "web",
    meaning: {
      es: "Contestación que devuelve el servidor (datos o un aviso de error).",
      en: "The reply the server sends back (data or an error notice).",
    },
    analogy: {
      es: "El plato o la respuesta 'se agotó' que trae el mesero.",
      en: "The dish—or 'sold out' note—the waiter brings back.",
    },
    example: "200 OK · { ok: true }",
  },
  {
    id: "status",
    term: "status",
    pronunciation: "stéi-tus",
    category: "web",
    meaning: {
      es: "Código o estado que resume si algo salió bien o falló.",
      en: "A short code showing whether an action succeeded or failed.",
    },
    analogy: {
      es: "El semáforo: verde (200), amarillo (aviso), rojo (404/500).",
      en: "A traffic light: green (200 OK), red (404/500).",
    },
    example: "status: 404 Not Found",
  },

  // Errores
  {
    id: "bug",
    term: "bug",
    pronunciation: "bag",
    category: "errores",
    meaning: {
      es: "Fallo o comportamiento inesperado en un programa.",
      en: "A mistake or unexpected behavior in a program.",
    },
    analogy: {
      es: "Una receta que dice 'sal' donde debía decir 'azúcar'.",
      en: "A recipe typo that calls for salt instead of sugar.",
    },
    example: "El botón suma 2 en vez de 1",
  },
  {
    id: "timeout",
    term: "timeout",
    pronunciation: "táim-aut",
    category: "errores",
    meaning: {
      es: "Se acabó el tiempo de espera sin recibir respuesta.",
      en: "The waiting time ran out before a reply arrived.",
    },
    analogy: {
      es: "Llamar por teléfono y que suene hasta colgar solo.",
      en: "Calling a friend until voicemail finally cuts you off.",
    },
    example: "Error: request timeout (10s)",
  },
  {
    id: "refused",
    term: "refused",
    pronunciation: "ri-fiúst",
    category: "errores",
    meaning: {
      es: "La puerta existe, pero nadie respondió o rechazó la conexión.",
      en: "The destination rejected the connection or nothing listens there.",
    },
    analogy: {
      es: "Tocar la puerta de un local que está cerrado con llave.",
      en: "Knocking on a shop door while the lights are off.",
    },
    example: "ECONNREFUSED 127.0.0.1:3000",
  },
  {
    id: "syntax",
    term: "syntax",
    pronunciation: "sín-taks",
    category: "errores",
    meaning: {
      es: "Reglas de escritura del lenguaje (comillas, paréntesis, dos puntos).",
      en: "Grammar rules of a programming language.",
    },
    analogy: {
      es: "La ortografía y puntuación que hacen entendible una frase.",
      en: "Spelling and punctuation that make a sentence readable.",
    },
    example: "SyntaxError: missing )",
  },
  {
    id: "runtime",
    term: "runtime",
    pronunciation: "rán-taim",
    category: "errores",
    meaning: {
      es: "El momento en que el programa ya está corriendo (o el motor que lo ejecuta).",
      en: "The time when code is actively running (or the engine running it).",
    },
    analogy: {
      es: "La diferencia entre leer la partitura y tocar el concierto en vivo.",
      en: "Reading sheet music vs. actually playing the concert live.",
    },
    example: "Runtime error al dividir por 0",
  },
  {
    id: "console",
    term: "console",
    pronunciation: "cón-sol",
    category: "errores",
    meaning: {
      es: "Panel donde el programa imprime mensajes, pistas y errores.",
      en: "The panel where a program prints messages, hints, and errors.",
    },
    analogy: {
      es: "La libreta de notas donde el chef anota qué pasó en la cocina.",
      en: "The dashboard log where the machine writes what happened.",
    },
    example: 'console.log("Llegué aquí")',
  },
  {
    id: "crash",
    term: "crash",
    pronunciation: "crash",
    category: "errores",
    meaning: {
      es: "Cierre o detención brusca de una app por un fallo grave.",
      en: "An abrupt stop or close of an app due to a serious error.",
    },
    analogy: {
      es: "El automático de la luz salta para evitar daños mayores.",
      en: "A circuit breaker tripping so things stop safely.",
    },
    example: "La app se cerró inesperadamente",
  },

  // Bloque 8 — Código real del día a día
  {
    id: "pseudocode",
    term: "pseudocódigo (pseudocode)",
    pronunciation: "siu-do-cóud",
    category: "flujo",
    meaning: {
      es: "Borrador de pasos en lenguaje cotidiano antes de escribir código real.",
      en: "A plain-language draft of steps before writing real code.",
    },
    analogy: {
      es: "El boceto en servilleta antes de empezar a construir un mueble.",
      en: "A napkin sketch drawn before picking up any power tools.",
    },
    example: "SI subtotal <= 0 -> DEVOLVER 0",
  },
  {
    id: "coercion",
    term: "coercion (coerción)",
    pronunciation: "co-ér-shon",
    category: "datos",
    meaning: {
      es: "Conversión automática de un tipo de dato a otro (como número a texto).",
      en: "Automatic conversion from one data type to another (like number to text).",
    },
    analogy: {
      es: "Que un mesero asuma 'agua' cuando no dijiste qué bebida querías.",
      en: "A waiter guessing what drink you meant without asking first.",
    },
    example: '0 == "" // true en JS por coerción',
  },
  {
    id: "none",
    term: "None",
    pronunciation: "nan",
    category: "datos",
    meaning: {
      es: "Valor vacío explícito usado en Python y Rust (equivalente conceptual a null).",
      en: "Explicit empty value used in Python and Rust (similar in role to null).",
    },
    analogy: {
      es: "Un casillero etiquetado oficialmente como 'vacío por ahora'.",
      en: "A locker officially tagged 'empty for now'.",
    },
    example: "usuario = None",
  },
  {
    id: "json",
    term: "JSON",
    pronunciation: "yéi-son",
    category: "datos",
    meaning: {
      es: "Formato de texto ligero con llaves y comillas dobles para intercambiar datos en la web.",
      en: "Lightweight text format with braces and double quotes for web data exchange.",
    },
    analogy: {
      es: "La caja estándar de envíos que entienden todos los correos del mundo.",
      en: "A standard shipping box every postal service knows how to read.",
    },
    example: '{ "nombre": "Ana", "activo": true }',
  },
  {
    id: "try-catch",
    term: "try / catch / except",
    pronunciation: "trai / cach / ik-sépt",
    category: "errores",
    meaning: {
      es: "Bloque que intenta una operación riesgosa y atrapa errores sin cerrar la app.",
      en: "A block that attempts risky work and handles errors without crashing.",
    },
    analogy: {
      es: "Una red de seguridad debajo del trapecista.",
      en: "A safety net stretched beneath a trapeze artist.",
    },
    example: "try { JSON.parse(x); } catch (e) { ... }",
  },
  {
    id: "event",
    term: "event (evento)",
    pronunciation: "i-vént",
    category: "web",
    meaning: {
      es: "Aviso que dispara el navegador cuando la persona hace clic, escribe o envía un formulario.",
      en: "Signal fired by the browser when someone clicks, types, or submits a form.",
    },
    analogy: {
      es: "El timbre de la puerta que suena cuando alguien lo presiona.",
      en: "A doorbell ringing when a visitor presses it.",
    },
    example: "onSubmit={handleSubmit}",
  },
  {
    id: "state",
    term: "state (estado)",
    pronunciation: "stéit",
    category: "flujo",
    meaning: {
      es: "Datos vivos que recuerda la interfaz y que actualizan la pantalla al cambiar.",
      en: "Live data remembered by the UI that refreshes the screen when updated.",
    },
    analogy: {
      es: "El marcador de un partido: cada punto cambia lo que ve la tribuna.",
      en: "A live scoreboard: each point updates what the crowd sees.",
    },
    example: "const [cuenta, setCuenta] = useState(0);",
  },
  {
    id: "async-await",
    term: "async / await",
    pronunciation: "éi-sink / a-uéit",
    category: "web",
    meaning: {
      es: "Palabras clave para esperar tareas lentas (como fetch) sin congelar la pantalla.",
      en: "Keywords for waiting on slow work (like fetch) without freezing the screen.",
    },
    analogy: {
      es: "Pedir café y seguir leyendo hasta que te llamen por tu nombre.",
      en: "Ordering coffee and scrolling your phone until your name is called.",
    },
    example: 'const res = await fetch("/api/perfil");',
  },
  {
    id: "promise",
    term: "Promise (promesa)",
    pronunciation: "pró-mis",
    category: "web",
    meaning: {
      es: "Objeto que representa un resultado futuro: todavía pendiente, cumplido o rechazado.",
      en: "Object representing a future value: pending, fulfilled, or rejected.",
    },
    analogy: {
      es: "El localizador vibrador que te entregan al pedir comida.",
      en: "The buzzer pager handed to you after placing a food order.",
    },
    example: "Promise { <pending> }",
  },
  {
    id: "fallback",
    term: "fallback (respaldo)",
    pronunciation: "fól-bak",
    category: "errores",
    meaning: {
      es: "Plan B seguro que se muestra o devuelve cuando falta un dato o falla algo.",
      en: "Safe Plan B displayed or returned when data is missing or something fails.",
    },
    analogy: {
      es: "Tener una linterna cargada por si se corta la luz.",
      en: "Keeping a charged flashlight ready in case the power drops.",
    },
    example: 'perfil?.ciudad ?? "Sin ciudad"',
  },

  // Bloque 9 — Del código local a una app publicada
  {
    id: "lockfile",
    term: "lockfile (package-lock.json)",
    pronunciation: "lók-fail",
    category: "flujo",
    meaning: {
      es: "Archivo que congela las versiones exactas de cada librería instalada.",
      en: "File pinning the exact version of every installed package.",
    },
    analogy: {
      es: "La lista exacta de marcas que usaste en una receta para que siempre sepa igual.",
      en: "Listing the exact brands in a recipe so it tastes identical everywhere.",
    },
    example: "package-lock.json / npm ci",
  },
  {
    id: "worktree",
    term: "worktree (git worktree)",
    pronunciation: "uérk-tri",
    category: "git",
    meaning: {
      es: "Segunda carpeta vinculada al mismo repositorio para trabajar en otra rama sin mezclar archivos.",
      en: "A second working folder linked to the same repo for parallel branches.",
    },
    analogy: {
      es: "Tener dos escritorios con dos cuadernos distintos del mismo proyecto.",
      en: "Having two desks holding separate drafts of the same project.",
    },
    example: "git worktree list",
  },
  {
    id: "conflict",
    term: "conflict (conflicto Git)",
    pronunciation: "cón-flikt",
    category: "git",
    meaning: {
      es: "Aviso que aparece cuando dos ramas cambiaron exactamente la misma línea.",
      en: "Notice shown when two branches modified the exact same line.",
    },
    analogy: {
      es: "Dos editores proponiendo frases distintas para el mismo título.",
      en: "Two editors rewriting the same headline differently.",
    },
    example: "<<<<<<< HEAD ... ======= ... >>>>>>>",
  },
  {
    id: "primary-key",
    term: "primary key (clave primaria)",
    pronunciation: "prái-ma-ri ki",
    category: "datos",
    meaning: {
      es: "Identificador único e irrepetible de cada fila en una tabla de base de datos.",
      en: "Unique, non-repeating identifier for each row in a database table.",
    },
    analogy: {
      es: "El número de cédula o pasaporte que distingue a cada persona.",
      en: "A passport number uniquely identifying one person.",
    },
    example: "PRIMARY KEY (user_id, lesson_id)",
  },
  {
    id: "foreign-key",
    term: "foreign key (clave foránea)",
    pronunciation: "fó-ren ki",
    category: "datos",
    meaning: {
      es: "Columna que enlaza una fila con el ID único de otra tabla.",
      en: "Column linking a row to another table's unique ID.",
    },
    analogy: {
      es: "El número de socio anotado en cada boleta de préstamo.",
      en: "A member ID written on every library loan slip.",
    },
    example: "user_id REFERENCES auth.users(id)",
  },
  {
    id: "sql",
    term: "SQL",
    pronunciation: "es-kiú-el / sí-cuel",
    category: "datos",
    meaning: {
      es: "Lenguaje estándar para consultar, insertar, editar y borrar datos en tablas relacionales.",
      en: "Standard language to query, insert, update, and delete relational table rows.",
    },
    analogy: {
      es: "El formulario de preguntas exactas que entiende el archivador digital.",
      en: "Structured questions your digital filing cabinet answers instantly.",
    },
    example: "SELECT * FROM profiles LIMIT 5;",
  },
  {
    id: "rls",
    term: "RLS (Row Level Security)",
    pronunciation: "ar-el-es",
    category: "web",
    meaning: {
      es: "Reglas de seguridad por fila que deciden qué registros puede ver o cambiar cada usuario.",
      en: "Per-row database rules controlling which records each user may read or write.",
    },
    analogy: {
      es: "Un candado propio en cada casillero del gimnasio: tu llave solo abre el tuyo.",
      en: "A personal lock on every gym locker: your key only opens yours.",
    },
    example: "USING (auth.uid() = user_id)",
  },
  {
    id: "cookie",
    term: "cookie / sesión",
    pronunciation: "cú-ki",
    category: "web",
    meaning: {
      es: "Pequeño dato que guarda el navegador para recordar tu sesión iniciada (HttpOnly para seguridad).",
      en: "Small browser token remembering your signed-in session (HttpOnly for safety).",
    },
    analogy: {
      es: "La manilla del concierto que demuestra que ya mostraste tu entrada.",
      en: "A festival wristband proving you already checked in at the gate.",
    },
    example: "Set-Cookie: session=...; HttpOnly",
  },
  {
    id: "devtools",
    term: "DevTools (F12)",
    pronunciation: "def-tuls",
    category: "errores",
    meaning: {
      es: "Panel del navegador para leer errores (Console), peticiones (Network) y datos locales (Application).",
      en: "Browser inspector for Console errors, Network requests, and local Application storage.",
    },
    analogy: {
      es: "La caja de diagnóstico del mecánico que se conecta al auto para ver qué falla.",
      en: "A mechanic's diagnostic scanner plugged right into your web app.",
    },
    example: "F12 -> Console / Network / Application",
  },
  {
    id: "mvp",
    term: "MVP (Producto Mínimo Viable)",
    pronunciation: "em-vi-pi",
    category: "flujo",
    meaning: {
      es: "La versión más pequeña y funcional que ya resuelve el problema principal para lanzar pronto.",
      en: "The smallest working version that solves the core problem so you can launch early.",
    },
    analogy: {
      es: "Construir primero una bicicleta que ruede bien antes de diseñar el auto de lujo.",
      en: "Shipping a reliable bicycle first before building a luxury sports car.",
    },
    example: "v1 publicada en HTTPS para recibir feedback",
  },
] as const;

export const SURVIVAL_TECH_GLOSSARY: readonly TechGlossaryEntry[] =
  TechGlossarySchema.parse(RAW_SURVIVAL_TECH_GLOSSARY);

export const TECH_GLOSSARY_CATEGORY_LABELS: Readonly<
  Record<TechGlossaryCategory, { es: string; en: string }>
> = {
  datos: { es: "Datos", en: "Data" },
  git: { es: "Git", en: "Git" },
  web: { es: "Web y red", en: "Web & net" },
  errores: { es: "Errores", en: "Errors" },
  flujo: { es: "Código y flujo", en: "Code & flow" },
};
