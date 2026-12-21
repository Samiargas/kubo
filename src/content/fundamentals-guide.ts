import { z } from "zod";
import { LocalizedTextSchema } from "@/lib/contracts";

// ---------------------------------------------------------------------------
// Zod Schemas & Types (browser-safe, zero Node-only imports)
// ---------------------------------------------------------------------------

export const FundamentalsLanguageSchema = z.enum([
  "python",
  "javascript",
  "rust",
]);
export type FundamentalsLanguage = z.infer<typeof FundamentalsLanguageSchema>;

export const FundamentalsSandboxLangSchema = z.enum(["python", "javascript"]);
export type FundamentalsSandboxLang = z.infer<
  typeof FundamentalsSandboxLangSchema
>;

export const FundamentalsLevelSchema = z.enum([
  "zero",
  "core",
  "pro_foundations",
]);
export type FundamentalsLevel = z.infer<typeof FundamentalsLevelSchema>;

export const FundamentalsAnatomyTokenSchema = z.object({
  id: z.string().min(1),
  symbol: z.string().min(1),
  name: LocalizedTextSchema,
  purpose: LocalizedTextSchema,
  shortExample: z.string().min(1),
  commonMistake: LocalizedTextSchema,
});
export type FundamentalsAnatomyToken = z.infer<
  typeof FundamentalsAnatomyTokenSchema
>;

export const FundamentalsInteractiveLinePartSchema = z.object({
  text: z.string(),
  tokenId: z.string().min(1).optional(),
});
export type FundamentalsInteractiveLinePart = z.infer<
  typeof FundamentalsInteractiveLinePartSchema
>;

export const FundamentalsSnippetLanguageSchema = z.enum([
  "python",
  "javascript",
  "rust",
  "bash",
  "http",
]);
export type FundamentalsSnippetLanguage = z.infer<
  typeof FundamentalsSnippetLanguageSchema
>;

export const FundamentalsInteractiveSnippetSchema = z.object({
  language: FundamentalsSnippetLanguageSchema,
  caption: LocalizedTextSchema,
  lines: z.array(z.array(FundamentalsInteractiveLinePartSchema).min(1)).min(1),
});
export type FundamentalsInteractiveSnippet = z.infer<
  typeof FundamentalsInteractiveSnippetSchema
>;

export const FundamentalsLanguageExampleSchema = z.object({
  code: z.string().min(1),
  note: LocalizedTextSchema,
  stdin: z.string().optional(),
});
export type FundamentalsLanguageExample = z.infer<
  typeof FundamentalsLanguageExampleSchema
>;

export const FundamentalsPracticalPairSchema = z.object({
  id: z.string().min(1),
  label: LocalizedTextSchema,
  inputTitle: LocalizedTextSchema,
  inputCode: z.string().min(1),
  outputTitle: LocalizedTextSchema,
  outputCode: z.string().min(1),
  statusBadge: z.string().min(1).optional(),
  note: LocalizedTextSchema,
});
export type FundamentalsPracticalPair = z.infer<
  typeof FundamentalsPracticalPairSchema
>;

export const FundamentalsComparatorSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("languages"),
    python: FundamentalsLanguageExampleSchema,
    javascript: FundamentalsLanguageExampleSchema,
    rust: FundamentalsLanguageExampleSchema,
  }),
  z.object({
    kind: z.literal("command_response"),
    title: LocalizedTextSchema,
    subtitle: LocalizedTextSchema,
    items: z.array(FundamentalsPracticalPairSchema).min(2),
  }),
]);
export type FundamentalsComparator = z.infer<
  typeof FundamentalsComparatorSchema
>;

export const FundamentalsSandboxPresetSchema = z.object({
  code: z.string().min(1),
  stdin: z.string().default(""),
});
export type FundamentalsSandboxPreset = z.infer<
  typeof FundamentalsSandboxPresetSchema
>;

const ModuleIdSchema = z
  .string()
  .min(1)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Must be lowercase kebab-case (a-z, 0-9, hyphens)",
  );

const LocalizedParagraphListSchema = z.object({
  es: z.array(z.string().min(1)).min(2),
  en: z.array(z.string().min(1)).min(2),
});

export const FundamentalsModuleSchema = z
  .object({
    id: ModuleIdSchema,
    order: z.number().int().min(1).max(99),
    estimatedMinutes: z.number().int().min(1).max(60),
    level: FundamentalsLevelSchema,
    title: LocalizedTextSchema,
    subtitle: LocalizedTextSchema,
    summary: LocalizedTextSchema,
    plainExplanation: LocalizedParagraphListSchema,
    keyTakeaways: LocalizedParagraphListSchema,
    anatomyTokens: z.array(FundamentalsAnatomyTokenSchema).min(3),
    interactiveSnippet: FundamentalsInteractiveSnippetSchema,
    comparator: FundamentalsComparatorSchema,
    sandboxPresets: z
      .object({
        python: FundamentalsSandboxPresetSchema,
        javascript: FundamentalsSandboxPresetSchema,
      })
      .optional(),
  })
  .superRefine((mod, ctx) => {
    const seenTokenIds = new Set<string>();
    mod.anatomyTokens.forEach((token, index) => {
      if (seenTokenIds.has(token.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["anatomyTokens", index, "id"],
          message: `Duplicate anatomy token id "${token.id}" in module "${mod.id}"`,
        });
      }
      seenTokenIds.add(token.id);
    });

    mod.interactiveSnippet.lines.forEach((parts, lineIdx) => {
      parts.forEach((part, partIdx) => {
        if (part.tokenId && !seenTokenIds.has(part.tokenId)) {
          ctx.addIssue({
            code: "custom",
            path: ["interactiveSnippet", "lines", lineIdx, partIdx, "tokenId"],
            message: `Unknown tokenId "${part.tokenId}" in module "${mod.id}"`,
          });
        }
      });
    });

    if (mod.comparator.kind === "languages" && !mod.sandboxPresets) {
      ctx.addIssue({
        code: "custom",
        path: ["sandboxPresets"],
        message: `Code module "${mod.id}" must provide python and javascript sandboxPresets`,
      });
    }

    if (mod.comparator.kind === "command_response") {
      const seenItemIds = new Set<string>();
      mod.comparator.items.forEach((item, itemIdx) => {
        if (seenItemIds.has(item.id)) {
          ctx.addIssue({
            code: "custom",
            path: ["comparator", "items", itemIdx, "id"],
            message: `Duplicate practical scenario id "${item.id}" in module "${mod.id}"`,
          });
        }
        seenItemIds.add(item.id);
      });
    }
  });

export type FundamentalsModule = z.infer<typeof FundamentalsModuleSchema>;

export const FundamentalsGuideSchema = z
  .array(FundamentalsModuleSchema)
  .min(12)
  .superRefine((modules, ctx) => {
    const seenIds = new Set<string>();
    modules.forEach((mod, index) => {
      if (seenIds.has(mod.id)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "id"],
          message: `Duplicate fundamentals module id "${mod.id}"`,
        });
      }
      seenIds.add(mod.id);
    });

    const sortedOrders = modules
      .map((m, idx) => ({ order: m.order, idx }))
      .sort((a, b) => a.order - b.order);

    sortedOrders.forEach((entry, expectedIdx) => {
      const expectedOrder = expectedIdx + 1;
      if (entry.order !== expectedOrder) {
        ctx.addIssue({
          code: "custom",
          path: [entry.idx, "order"],
          message: `Expected contiguous order ${expectedOrder}, received ${entry.order}`,
        });
      }
    });
  });

export type FundamentalsGuide = z.infer<typeof FundamentalsGuideSchema>;

// ---------------------------------------------------------------------------
// 9 Ordered Bilingual Modules (es / en)
// ---------------------------------------------------------------------------

const RAW_FUNDAMENTALS_GUIDE = [
  // 1. Mapa de símbolos y puntuación
  {
    id: "symbols-map",
    order: 1,
    estimatedMinutes: 8,
    level: "zero",
    title: {
      es: "Mapa de símbolos y puntuación",
      en: "Map of symbols and punctuation",
    },
    subtitle: {
      es: "Qué significa cada signo antes de escribir tu primera línea.",
      en: "What every sign means before you write your first line.",
    },
    summary: {
      es: "Aprende a distinguir paréntesis (), corchetes [], llaves {}, dos puntos :, punto y coma ;, comillas \" \", = vs ==, comentarios e indentación.",
      en: "Learn to tell apart parentheses (), brackets [], braces {}, colon :, semicolon ;, quotes \" \", = vs ==, comments, and indentation.",
    },
    plainExplanation: {
      es: [
        "Al leer código por primera vez, los símbolos parecen un idioma secreto. En realidad son solo signos de puntuación con una función muy concreta: agrupar cosas, separar ideas, guardar datos o marcar texto.",
        "La ventaja es que casi todos los lenguajes modernos (Python, JavaScript, Rust y muchos más) comparten la misma familia de símbolos. Cuando entiendes este mapa una vez, leer cualquier lenguaje resulta mucho más tranquilo.",
      ],
      en: [
        "When you read code for the first time, the symbols can look like a secret alphabet. In reality, they are simply punctuation marks with clear jobs: grouping things, separating ideas, storing data, or marking text.",
        "The best part is that most modern languages (Python, JavaScript, Rust, and more) share the same family of symbols. Learn this map once and every new language becomes much easier to read.",
      ],
    },
    keyTakeaways: {
      es: [
        "Los signos de apertura y cierre siempre vienen en pareja: (), [] y {}.",
        "Un solo = guarda un valor; dos == comparan si dos valores son iguales.",
        "Los comentarios son notas para personas: la computadora los ignora al ejecutar.",
        "En Python la indentación define qué líneas pertenecen a un bloque; en JavaScript y Rust ese papel lo cumplen las llaves {}.",
      ],
      en: [
        "Opening and closing symbols always come in pairs: (), [], and {}.",
        "A single = stores a value; double == checks whether two values are equal.",
        "Comments are notes for humans: the computer skips them while running.",
        "In Python indentation defines which lines belong to a block; in JavaScript and Rust braces {} do that job.",
      ],
    },
    anatomyTokens: [
      {
        id: "parens",
        symbol: "( )",
        name: {
          es: "Paréntesis",
          en: "Parentheses",
        },
        purpose: {
          es: "Sirven para llamar funciones (ejecutar una acción) y enviarles datos adentro, o para agrupar operaciones matemáticas.",
          en: "Used to call functions (run an action) and pass values inside, or to group math operations.",
        },
        shortExample: 'print("Hola")\n(2 + 3) * 4  # 20',
        commonMistake: {
          es: "Abrir un paréntesis y olvidar cerrarlo, o confundir () con [] al acceder a una lista.",
          en: "Opening a parenthesis and forgetting to close it, or confusing () with [] when indexing a list.",
        },
      },
      {
        id: "brackets",
        symbol: "[ ]",
        name: {
          es: "Corchetes",
          en: "Square brackets",
        },
        purpose: {
          es: "Crean listas ordenadas (colecciones) y también permiten leer un elemento por su posición (empezando en 0).",
          en: "Create ordered lists (arrays) and also read a single item by its position (starting at 0).",
        },
        shortExample: 'notas = [8, 9, 10]\nprimera = notas[0]  # 8',
        commonMistake: {
          es: "Pedir notas[3] en una lista de 3 elementos: las posiciones son 0, 1 y 2.",
          en: "Asking for notas[3] on a 3-item list: the positions are 0, 1, and 2.",
        },
      },
      {
        id: "braces",
        symbol: "{ }",
        name: {
          es: "Llaves",
          en: "Curly braces",
        },
        purpose: {
          es: "Agrupan pares clave-valor (diccionarios/objetos), incrustan variables en textos (f-strings) y, en JavaScript o Rust, encierran bloques de código.",
          en: "Group key-value pairs (dicts/objects), insert variables into strings (f-strings), and wrap code blocks in JavaScript or Rust.",
        },
        shortExample: 'usuario = {"nombre": "Ana"}\nprint(f"Hola {usuario[\'nombre\']}")',
        commonMistake: {
          es: "Usar llaves sin dos puntos al crear un diccionario o olvidar cerrar la llave en un bloque JS/Rust.",
          en: "Using braces without a colon when making a dictionary, or forgetting a closing brace in a JS/Rust block.",
        },
      },
      {
        id: "colon",
        symbol: ":",
        name: {
          es: "Dos puntos",
          en: "Colon",
        },
        purpose: {
          es: "En Python anuncia que empieza un bloque indentado (después de if, for, def) y en diccionarios separa cada clave de su valor.",
          en: "In Python it announces the start of an indented block (after if, for, def), and in dictionaries it separates each key from its value.",
        },
        shortExample: 'if activo:\n    perfil = {"rol": "estudiante"}',
        commonMistake: {
          es: "Olvidar los dos puntos al final de una línea con if, else, for, while o def en Python.",
          en: "Forgetting the colon at the end of an if, else, for, while, or def line in Python.",
        },
      },
      {
        id: "semicolon",
        symbol: ";",
        name: {
          es: "Punto y coma",
          en: "Semicolon",
        },
        purpose: {
          es: "Marca el final de una instrucción. En Rust es obligatorio; en JavaScript suele ser opcional aunque útil; en Python casi nunca se usa.",
          en: "Marks the end of a statement. In Rust it is required; in JavaScript it is mostly optional; in Python it is rarely used.",
        },
        shortExample: 'let edad = 25;\nlet saludo = "Hola";',
        commonMistake: {
          es: "Usar punto y coma en lugar de dos puntos (:) al escribir un diccionario o un if en Python.",
          en: "Typing a semicolon instead of a colon (:) in a Python dictionary or if statement.",
        },
      },
      {
        id: "quotes",
        symbol: '" "',
        name: {
          es: "Comillas",
          en: "Quotes",
        },
        purpose: {
          es: "Encierran texto literal (cadenas o strings) para que el lenguaje no lo confunda con un nombre de variable o un comando.",
          en: "Wrap literal text (strings) so the language does not confuse it with a variable name or command.",
        },
        shortExample: 'ciudad = "Bogotá"\nprint("Bienvenida")',
        commonMistake: {
          es: "Abrir con comilla doble \" y cerrar con simple ', u olvidar poner comillas alrededor de una palabra.",
          en: "Opening with a double quote \" and closing with a single quote ', or forgetting quotes around a word.",
        },
      },
      {
        id: "assign_vs_eq",
        symbol: "= vs ==",
        name: {
          es: "Asignar (=) vs comparar (==)",
          en: "Assign (=) vs compare (==)",
        },
        purpose: {
          es: "Un solo = guarda un valor dentro de una variable. Dos == preguntan si dos valores son iguales y devuelven verdadero o falso.",
          en: "A single = stores a value inside a variable. Double == asks whether two values are equal and returns true or false.",
        },
        shortExample: 'nivel = 3        # guardar\nif nivel == 3:   # comparar\n    print("¡Listo!")',
        commonMistake: {
          es: "Escribir if nivel = 3 en lugar de if nivel == 3 (en JavaScript además suele preferirse ===).",
          en: "Writing if nivel = 3 instead of if nivel == 3 (in JavaScript === is usually preferred).",
        },
      },
      {
        id: "comments",
        symbol: "# / //",
        name: {
          es: "Comentarios",
          en: "Comments",
        },
        purpose: {
          es: "Permiten escribir explicaciones humanas dentro del código. Python usa #; JavaScript y Rust usan //.",
          en: "Let you write human explanations inside code. Python uses #; JavaScript and Rust use //.",
        },
        shortExample: '# Python ignora esta línea\n// JavaScript y Rust ignoran esta línea',
        commonMistake: {
          es: "Escribir // para comentar en Python o # en JavaScript: cada lenguaje tiene su propio símbolo de comentario.",
          en: "Using // to comment in Python or # in JavaScript: each language has its own comment symbol.",
        },
      },
      {
        id: "indentation",
        symbol: "····",
        name: {
          es: "Indentación (sangría)",
          en: "Indentation",
        },
        purpose: {
          es: "Son los espacios al inicio de una línea. Ayudan a leer la estructura y, en Python, deciden exactamente qué líneas van dentro de cada bloque.",
          en: "Spaces at the start of a line. They make structure readable and, in Python, decide which lines belong inside each block.",
        },
        shortExample: 'if True:\n    print("Dentro del bloque")\nprint("Fuera del bloque")',
        commonMistake: {
          es: "Mezclar tabuladores y espacios, o usar 3 espacios en una línea y 4 en la siguiente en Python.",
          en: "Mixing tabs and spaces, or using 3 spaces on one line and 4 on the next in Python.",
        },
      },
    ],
    interactiveSnippet: {
      language: "python",
      caption: {
        es: "Toca cada símbolo resaltado para ver su papel en este programa corto.",
        en: "Tap each highlighted symbol to inspect its role in this short program.",
      },
      lines: [
        [
          { text: "# Nota para personas: no se ejecuta", tokenId: "comments" },
        ],
        [
          { text: "puntos " },
          { text: "=", tokenId: "assign_vs_eq" },
          { text: " " },
          { text: "[", tokenId: "brackets" },
          { text: "10, 20, 30" },
          { text: "]", tokenId: "brackets" },
        ],
        [
          { text: "perfil " },
          { text: "=", tokenId: "assign_vs_eq" },
          { text: " " },
          { text: "{", tokenId: "braces" },
          { text: '"nombre"', tokenId: "quotes" },
          { text: ":", tokenId: "colon" },
          { text: " " },
          { text: '"Ana"', tokenId: "quotes" },
          { text: "}", tokenId: "braces" },
        ],
        [
          { text: "if puntos" },
          { text: "[", tokenId: "brackets" },
          { text: "0" },
          { text: "]", tokenId: "brackets" },
          { text: " " },
          { text: "==", tokenId: "assign_vs_eq" },
          { text: " 10" },
          { text: ":", tokenId: "colon" },
        ],
        [
          { text: "    ", tokenId: "indentation" },
          { text: "print" },
          { text: "(", tokenId: "parens" },
          { text: '"Hola, "', tokenId: "quotes" },
          { text: ", perfil" },
          { text: "[", tokenId: "brackets" },
          { text: '"nombre"', tokenId: "quotes" },
          { text: "]", tokenId: "brackets" },
          { text: ")", tokenId: "parens" },
        ],
        [
          { text: "// En JS/Rust verás ; al final de una orden", tokenId: "comments" },
          { text: " ", },
          { text: ";", tokenId: "semicolon" },
        ],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `# Python usa sangría y dos puntos (:)
nombre = "Ana"
notas = [8, 9, 10]
perfil = {"curso": "Fundamentos"}

if notas[0] == 8:
    print(f"Hola {nombre}, primera nota: {notas[0]}")`,
        note: {
          es: "Python evita las llaves {} para bloques y casi no usa punto y coma (;): usa dos puntos (:) y 4 espacios de sangría.",
          en: "Python avoids braces {} for blocks and rarely uses semicolons (;): it relies on colons (:) and 4-space indentation.",
        },
      },
      javascript: {
        code: `// JavaScript usa llaves {} y suele usar ;
const nombre = "Ana";
const notas = [8, 9, 10];
const perfil = { curso: "Fundamentos" };

if (notas[0] === 8) {
  console.log(\`Hola \${nombre}, primera nota: \${notas[0]}\`);
}`,
        note: {
          es: "JavaScript pide paréntesis en el if (...), llaves {} para agrupar el bloque y suele usar === para comparar valor y tipo.",
          en: "JavaScript requires parentheses around if (...), braces {} for blocks, and commonly uses === to compare value and type.",
        },
      },
      rust: {
        code: `// Rust exige punto y coma (;) y llaves {}
fn main() {
    let nombre = "Ana";
    let notas = [8, 9, 10];

    if notas[0] == 8 {
        println!("Hola {}, primera nota: {}", nombre, notas[0]);
    }
}`,
        note: {
          es: "Rust usa llaves {} obligatorias, punto y coma (;) al final de las órdenes y no necesita paréntesis alrededor de la condición del if.",
          en: "Rust requires braces {} and semicolons (;) after statements, and does not need parentheses around an if condition.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Módulo 1: Mapa de símbolos y puntuación
nombre = "Ana"
notas = [8, 9, 10]
perfil = {"curso": "Fundamentos"}

# = guarda valores, == compara valores
if notas[0] == 8:
    print("Hola,", nombre)
    print("Primera nota:", notas[0])
    print("Curso:", perfil["curso"])
`,
        stdin: "",
      },
      javascript: {
        code: `// Módulo 1: Mapa de símbolos y puntuación
const nombre = "Ana";
const notas = [8, 9, 10];
const perfil = { curso: "Fundamentos" };

// = guarda valores, === compara valor y tipo
if (notas[0] === 8) {
  console.log("Hola,", nombre);
  console.log("Primera nota:", notas[0]);
  console.log("Curso:", perfil.curso);
}
`,
        stdin: "",
      },
    },
  },

  // 2. Variables y tipos de datos
  {
    id: "variables-types",
    order: 2,
    estimatedMinutes: 9,
    level: "zero",
    title: {
      es: "Variables y tipos de datos",
      en: "Variables and data types",
    },
    subtitle: {
      es: "Cómo nombrar cajas con información y qué clases de datos existen.",
      en: "How to label boxes of information and what kinds of data exist.",
    },
    summary: {
      es: "Comprende texto (string), números enteros y decimales, booleanos (verdadero/falso) y cómo convertir tipos sin sorpresas.",
      en: "Understand text (strings), whole and decimal numbers, booleans (true/false), and how to convert types safely.",
    },
    plainExplanation: {
      es: [
        "Una variable es una etiqueta con nombre que apunta a un dato guardado en memoria. En vez de repetir el número 42 o un nombre diez veces, lo guardas una vez con un nombre claro como edad o usuario.",
        "Cada dato tiene un tipo: no es lo mismo el texto \"25\" que el número 25. Los tipos básicos que verás todos los días son texto (string), número entero (int), número decimal (float) y booleano (true/false, solo dos opciones).",
      ],
      en: [
        "A variable is a named label pointing to a value in memory. Instead of repeating the number 42 or a name ten times, you store it once under a clear name like age or user.",
        "Every value has a type: the text \"25\" is not the same as the number 25. The core types you will see daily are text (string), whole number (int), decimal number (float), and boolean (true/false).",
      ],
    },
    keyTakeaways: {
      es: [
        "Elige nombres descriptivos (precio_total, esta_activo) en lugar de x o a.",
        "\"10\" + \"5\" une texto (\"105\"); 10 + 5 suma números (15).",
        "Python y JavaScript deducen el tipo automáticamente; Rust además comprueba los tipos antes de ejecutar.",
      ],
      en: [
        "Pick clear names (total_price, is_active) instead of vague letters like x or a.",
        "\"10\" + \"5\" joins text (\"105\"); 10 + 5 adds numbers (15).",
        "Python and JavaScript infer types at runtime; Rust also checks types strictly before running.",
      ],
    },
    anatomyTokens: [
      {
        id: "var_name",
        symbol: "edad",
        name: { es: "Nombre de variable", en: "Variable name" },
        purpose: {
          es: "Identifica el dato para poder leerlo o reutilizarlo más adelante.",
          en: "Labels the value so you can read or reuse it later.",
        },
        shortExample: "edad = 21\nprint(edad)",
        commonMistake: {
          es: "Usar espacios en el nombre (mi edad) o empezar con un número (1edad).",
          en: "Putting spaces in the name (my age) or starting with a digit (1age).",
        },
      },
      {
        id: "assign",
        symbol: "=",
        name: { es: "Operador de asignación", en: "Assignment operator" },
        purpose: {
          es: "Toma el resultado de la derecha y lo guarda bajo el nombre de la izquierda.",
          en: "Evaluates the right side and stores it under the name on the left.",
        },
        shortExample: "total = 10 + 5  # 15",
        commonMistake: {
          es: "Leerlo como una igualdad matemática fija en lugar de una orden de guardado.",
          en: "Reading it as a permanent math equality instead of a store instruction.",
        },
      },
      {
        id: "string_type",
        symbol: '"..."',
        name: { es: "Texto (string)", en: "Text (string)" },
        purpose: {
          es: "Guarda palabras, frases o símbolos entre comillas.",
          en: "Stores words, sentences, or symbols inside quotes.",
        },
        shortExample: 'mensaje = "Hola mundo"',
        commonMistake: {
          es: "Intentar sumar un número directamente a un texto en Python sin convertirlo primero.",
          en: "Trying to add a number directly to text in Python without converting it first.",
        },
      },
      {
        id: "number_type",
        symbol: "19.5",
        name: { es: "Número (entero / decimal)", en: "Number (int / float)" },
        purpose: {
          es: "Permite hacer cálculos reales. Los decimales usan punto (.), nunca coma.",
          en: "Lets you perform real math. Decimals always use a dot (.), never a comma.",
        },
        shortExample: "cantidad = 3\nprecio = 19.5",
        commonMistake: {
          es: "Escribir 19,5 con coma: en la mayoría de lenguajes la coma separa dos valores distintos.",
          en: "Writing 19,5 with a comma: most languages treat a comma as a separator between values.",
        },
      },
      {
        id: "boolean_type",
        symbol: "True / false",
        name: { es: "Booleano", en: "Boolean" },
        purpose: {
          es: "Solo tiene dos estados: verdadero o falso. Ideal para interruptores y decisiones.",
          en: "Has only two states: true or false. Ideal for switches and decisions.",
        },
        shortExample: "en_linea = True  # Python\nconst online = true; // JS/Rust",
        commonMistake: {
          es: "Escribir true en minúscula en Python (allí es True/False) o True en mayúscula en JavaScript.",
          en: "Writing lowercase true in Python (it must be True/False) or capitalized True in JavaScript.",
        },
      },
    ],
    interactiveSnippet: {
      language: "python",
      caption: {
        es: "Haz clic en cada pieza para distinguir nombres, asignación y tipos de datos.",
        en: "Click each piece to tell apart names, assignment, and data types.",
      },
      lines: [
        [
          { text: "edad", tokenId: "var_name" },
          { text: " " },
          { text: "=", tokenId: "assign" },
          { text: " " },
          { text: "21", tokenId: "number_type" },
        ],
        [
          { text: "precio", tokenId: "var_name" },
          { text: " " },
          { text: "=", tokenId: "assign" },
          { text: " " },
          { text: "19.5", tokenId: "number_type" },
        ],
        [
          { text: "nombre", tokenId: "var_name" },
          { text: " " },
          { text: "=", tokenId: "assign" },
          { text: " " },
          { text: '"Sofía"', tokenId: "string_type" },
        ],
        [
          { text: "en_linea", tokenId: "var_name" },
          { text: " " },
          { text: "=", tokenId: "assign" },
          { text: " " },
          { text: "True", tokenId: "boolean_type" },
        ],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `nombre = "Sofía"
edad = 21
precio = 19.5
en_linea = True

print(nombre, type(edad).__name__, int("10") + 5)`,
        note: {
          es: "Python deduce el tipo solo y usa True/False con mayúscula inicial. Para convertir texto a número usas int() o float().",
          en: "Python infers types automatically and capitalizes True/False. Use int() or float() to turn text into numbers.",
        },
      },
      javascript: {
        code: `const nombre = "Sofía";
let edad = 21;
const precio = 19.5;
const enLinea = true;

console.log(nombre, typeof edad, Number("10") + 5);`,
        note: {
          es: "Usa const cuando la variable no cambiará y let cuando sí. JavaScript convierte texto con Number(\"10\").",
          en: "Use const when a binding will not change and let when it will. Convert text with Number(\"10\").",
        },
      },
      rust: {
        code: `fn main() {
    let nombre: &str = "Sofía";
    let edad: i32 = 21;
    let precio: f64 = 19.5;
    let en_linea: bool = true;

    let suma: i32 = "10".parse::<i32>().unwrap() + 5;
    println!("{} {} {} {}", nombre, edad, precio, en_linea && suma == 15);
}`,
        note: {
          es: "En Rust las variables son inmutables por defecto (usa let mut si cambian) y puedes indicar tipos exactos como i32 o f64.",
          en: "In Rust bindings are immutable by default (add mut to change them) and you can state exact types like i32 or f64.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Módulo 2: Variables y tipos de datos
nombre = "Sofía"
edad = 21
precio = 19.5
en_linea = True

print("Nombre:", nombre, "| tipo:", type(nombre).__name__)
print("Edad:", edad, "| tipo:", type(edad).__name__)
print("Precio:", precio, "| tipo:", type(precio).__name__)
print("En línea:", en_linea, "| tipo:", type(en_linea).__name__)
print("Texto '10' + '5':", "10" + "5")
print("Número int('10') + 5:", int("10") + 5)
`,
        stdin: "",
      },
      javascript: {
        code: `// Módulo 2: Variables y tipos de datos
const nombre = "Sofía";
const edad = 21;
const precio = 19.5;
const enLinea = true;

console.log("Nombre:", nombre, "| tipo:", typeof nombre);
console.log("Edad:", edad, "| tipo:", typeof edad);
console.log("Precio:", precio, "| tipo:", typeof precio);
console.log("En línea:", enLinea, "| tipo:", typeof enLinea);
console.log("Texto '10' + '5':", "10" + "5");
console.log("Número Number('10') + 5:", Number("10") + 5);
`,
        stdin: "",
      },
    },
  },

  // 3. Operadores y expresiones lógicas
  {
    id: "operators-logic",
    order: 3,
    estimatedMinutes: 8,
    level: "zero",
    title: {
      es: "Operadores y expresiones lógicas",
      en: "Operators and logical expressions",
    },
    subtitle: {
      es: "Cómo calcular, comparar y combinar preguntas de sí o no.",
      en: "How to calculate, compare, and combine yes-or-no questions.",
    },
    summary: {
      es: "Domina operaciones aritméticas (+, -, *, /, %), comparaciones (==, !=, <, >) y conectores lógicos (and/&&, or/||, not/!).",
      en: "Master arithmetic (+, -, *, /, %), comparisons (==, !=, <, >), and logical connectors (and/&&, or/||, not/!).",
    },
    plainExplanation: {
      es: [
        "Una expresión es cualquier trozo de código que se resuelve en un único valor. Por ejemplo, 2 + 3 se resuelve en 5, y 18 >= 18 se resuelve en verdadero.",
        "Con los operadores lógicos puedes unir varias preguntas: «¿tiene entrada Y es mayor de edad?» usa and / &&; «¿es sábado O domingo?» usa or / ||; y «NO está lloviendo» usa not / !.",
      ],
      en: [
        "An expression is any piece of code that simplifies down to a single value. For example, 2 + 3 becomes 5, and 18 >= 18 becomes true.",
        "Logical operators combine multiple yes/no questions: 'has ticket AND is an adult?' uses and / &&; 'is Saturday OR Sunday?' uses or / ||; 'is NOT raining' uses not / !.",
      ],
    },
    keyTakeaways: {
      es: [
        "El operador % (módulo) devuelve el resto de una división: 10 % 2 es 0 (par).",
        "Usa paréntesis cuando combines and/or para dejar clara tu intención.",
        "Python usa palabras (and, or, not); JavaScript y Rust usan símbolos (&&, ||, !).",
      ],
      en: [
        "The % (modulo) operator returns the remainder after division: 10 % 2 is 0 (even).",
        "Use parentheses when mixing and/or so your intent is unmistakable.",
        "Python uses words (and, or, not); JavaScript and Rust use symbols (&&, ||, !).",
      ],
    },
    anatomyTokens: [
      {
        id: "modulo",
        symbol: "%",
        name: { es: "Resto (módulo)", en: "Remainder (modulo)" },
        purpose: {
          es: "Entrega lo que sobra tras dividir un número entre otro. Sirve mucho para saber si un número es par o impar.",
          en: "Gives what is left over after division. Very handy to check if a number is even or odd.",
        },
        shortExample: "10 % 2  # 0 (par)\n7 % 2   # 1 (impar)",
        commonMistake: {
          es: "Creer que % calcula un porcentaje: para el 20% multiplica por 0.20.",
          en: "Assuming % computes a percentage: for 20%, multiply by 0.20 instead.",
        },
      },
      {
        id: "comparison",
        symbol: ">= / !=",
        name: { es: "Comparación", en: "Comparison" },
        purpose: {
          es: "Compara dos valores y responde verdadero o falso (== igual, != distinto, < menor, >= mayor o igual).",
          en: "Compares two values and returns true or false (== equal, != not equal, < less, >= greater or equal).",
        },
        shortExample: "edad >= 18\nclave != \"1234\"",
        commonMistake: {
          es: "Escribir => en vez de >= : el orden siempre es el ángulo primero y el igual después.",
          en: "Writing => instead of >= : the angle bracket always comes before the equals sign.",
        },
      },
      {
        id: "logic_and",
        symbol: "and / &&",
        name: { es: "Y lógico (ambas ciertas)", en: "Logical AND (both true)" },
        purpose: {
          es: "Devuelve verdadero solo cuando la condición de la izquierda y la de la derecha se cumplen a la vez.",
          en: "Returns true only when both the left and right conditions are true.",
        },
        shortExample: "edad >= 18 and tiene_entrada",
        commonMistake: {
          es: "Usar & en vez de and/&& para combinar condiciones booleanas.",
          en: "Using a single & instead of and/&& for boolean conditions.",
        },
      },
      {
        id: "logic_or",
        symbol: "or / ||",
        name: { es: "O lógico (al menos una)", en: "Logical OR (at least one)" },
        purpose: {
          es: "Devuelve verdadero si se cumple cualquiera de las condiciones (o ambas).",
          en: "Returns true if either condition (or both) is true.",
        },
        shortExample: "es_admin or es_editor",
        commonMistake: {
          es: "Escribir dia == \"sábado\" or \"domingo\" (incorrecto): hay que repetir la comparación en ambos lados.",
          en: "Writing day == \"Sat\" or \"Sun\" (wrong): you must repeat the comparison on both sides.",
        },
      },
      {
        id: "logic_not",
        symbol: "not / !",
        name: { es: "Negación lógica", en: "Logical NOT" },
        purpose: {
          es: "Invierte un booleano: verdadero pasa a falso y falso pasa a verdadero.",
          en: "Flips a boolean: true becomes false and false becomes true.",
        },
        shortExample: "not bloqueado  # Python\n!bloqueado     // JS/Rust",
        commonMistake: {
          es: "Usar ! bloqueado en Python o not bloqueado en JavaScript.",
          en: "Using ! blocked in Python or not blocked in JavaScript.",
        },
      },
    ],
    interactiveSnippet: {
      language: "javascript",
      caption: {
        es: "Explora cómo se combinan aritmética, comparación y lógica.",
        en: "Explore how arithmetic, comparisons, and logic combine.",
      },
      lines: [
        [
          { text: "const esPar = (numero " },
          { text: "%", tokenId: "modulo" },
          { text: " 2) === 0;" },
        ],
        [
          { text: "const puedeEntrar = (edad " },
          { text: ">=", tokenId: "comparison" },
          { text: " 18) " },
          { text: "&&", tokenId: "logic_and" },
          { text: " (tieneEntrada " },
          { text: "||", tokenId: "logic_or" },
          { text: " esInvitado);" },
        ],
        [
          { text: "const accesoPermitido = puedeEntrar " },
          { text: "&&", tokenId: "logic_and" },
          { text: " " },
          { text: "!", tokenId: "logic_not" },
          { text: "bloqueado;" },
        ],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `edad = 20
tiene_entrada = True
bloqueado = False

es_par = (edad % 2) == 0
puede_entrar = edad >= 18 and tiene_entrada and not bloqueado
print(es_par, puede_entrar or False)`,
        note: {
          es: "Python se lee casi como una frase en inglés: and, or y not.",
          en: "Python reads almost like an English sentence: and, or, and not.",
        },
      },
      javascript: {
        code: `const edad = 20;
const tieneEntrada = true;
const bloqueado = false;

const esPar = (edad % 2) === 0;
const puedeEntrar = edad >= 18 && tieneEntrada && !bloqueado;
console.log(esPar, puedeEntrar || false);`,
        note: {
          es: "JavaScript usa &&, ||, ! y prefiere === / !== para evitar conversiones automáticas raras.",
          en: "JavaScript uses &&, ||, ! and prefers === / !== to avoid surprising automatic type coercion.",
        },
      },
      rust: {
        code: `fn main() {
    let edad = 20;
    let tiene_entrada = true;
    let bloqueado = false;

    let es_par = (edad % 2) == 0;
    let puede_entrar = edad >= 18 && tiene_entrada && !bloqueado;
    println!("{} {}", es_par, puede_entrar || false);
}`,
        note: {
          es: "Rust usa &&, ||, ! igual que JavaScript, pero exige que ambos lados sean booleanos reales.",
          en: "Rust uses &&, ||, ! like JavaScript, and strictly requires both sides to be real booleans.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Módulo 3: Operadores y expresiones lógicas
edad = 20
tiene_entrada = True
es_invitado = False
bloqueado = False

print("¿Edad par? (edad % 2 == 0):", edad % 2 == 0)
puede_entrar = (edad >= 18) and (tiene_entrada or es_invitado) and not bloqueado
print("¿Puede entrar?:", puede_entrar)
`,
        stdin: "",
      },
      javascript: {
        code: `// Módulo 3: Operadores y expresiones lógicas
const edad = 20;
const tieneEntrada = true;
const esInvitado = false;
const bloqueado = false;

console.log("¿Edad par? (edad % 2 === 0):", edad % 2 === 0);
const puedeEntrar = edad >= 18 && (tieneEntrada || esInvitado) && !bloqueado;
console.log("¿Puede entrar?:", puedeEntrar);
`,
        stdin: "",
      },
    },
  },

  // 4. Decisiones (if / elif / else)
  {
    id: "decisions-conditionals",
    order: 4,
    estimatedMinutes: 8,
    level: "core",
    title: {
      es: "Decisiones (if / elif / else)",
      en: "Decisions (if / elif / else)",
    },
    subtitle: {
      es: "Elegir un camino distinto según lo que ocurra en ese momento.",
      en: "Pick a different path based on what is true right now.",
    },
    summary: {
      es: "Usa if, elif / else if y else para controlar qué bloque se ejecuta y evita errores por orden incorrecto de condiciones.",
      en: "Use if, elif / else if, and else to control which branch runs and avoid ordering mistakes.",
    },
    plainExplanation: {
      es: [
        "Los programas toman decisiones de arriba hacia abajo. Primero prueban la condición del if; si es verdadera, ejecutan ese bloque y se saltan todos los demás.",
        "Si la primera falla, revisan los elif (en JS y Rust se escribe else if). El bloque else al final actúa como plan B cuando ninguna condición anterior se cumplió.",
      ],
      en: [
        "Programs make decisions from top to bottom. They test the if condition first; if it is true, they run that block and skip the rest.",
        "If the first test fails, they check each elif (written else if in JS and Rust). The final else block acts as a fallback when no earlier condition matched.",
      ],
    },
    keyTakeaways: {
      es: [
        "Coloca siempre la condición más específica o alta primero (por ejemplo >= 90 antes de >= 60).",
        "Solo se ejecuta una rama de toda la cadena if / elif / else.",
        "Python escribe elif; JavaScript y Rust escriben else if.",
      ],
      en: [
        "Put the strictest or highest condition first (for example >= 90 before >= 60).",
        "Only one branch runs in an if / elif / else chain.",
        "Python writes elif; JavaScript and Rust write else if.",
      ],
    },
    anatomyTokens: [
      {
        id: "if_kw",
        symbol: "if",
        name: { es: "Si (if)", en: "If" },
        purpose: {
          es: "Evalúa la primera condición. Si es verdadera, entra a su bloque.",
          en: "Checks the first condition. If true, enters its block.",
        },
        shortExample: 'if nota >= 90:\n    print("Excelente")',
        commonMistake: {
          es: "Poner una condición muy amplia primero (como >= 60 antes de >= 90) y tapar el caso de >= 90.",
          en: "Putting a broad check first (like >= 60 before >= 90), blocking the >= 90 branch.",
        },
      },
      {
        id: "elif_kw",
        symbol: "elif / else if",
        name: { es: "Si no, si... (elif)", en: "Else if (elif)" },
        purpose: {
          es: "Prueba una segunda (o tercera) alternativa solo cuando las anteriores fueron falsas.",
          en: "Tests an additional alternative only when earlier conditions were false.",
        },
        shortExample: 'elif nota >= 60:\n    print("Aprobado")',
        commonMistake: {
          es: "Escribir elseif todo junto o elif en JavaScript (donde es else if).",
          en: "Writing elseif as one word or using elif in JavaScript (where it is else if).",
        },
      },
      {
        id: "else_kw",
        symbol: "else",
        name: { es: "En caso contrario (else)", en: "Otherwise (else)" },
        purpose: {
          es: "No lleva condición: se ejecuta solo si ninguna opción anterior resultó verdadera.",
          en: "Takes no condition: runs only when none of the earlier branches matched.",
        },
        shortExample: 'else:\n    print("Necesita repaso")',
        commonMistake: {
          es: "Escribir una condición al lado de else (para eso existe elif / else if).",
          en: "Putting a condition after else (that is what elif / else if is for).",
        },
      },
      {
        id: "block_colon",
        symbol: ":",
        name: { es: "Inicio de bloque", en: "Block start" },
        purpose: {
          es: "Indica que en la siguiente línea empieza el código que pertenece a esa decisión.",
          en: "Signals that the indented lines below belong to that branch.",
        },
        shortExample: "if listo:\n    continuar()",
        commonMistake: {
          es: "Olvidar los dos puntos o no indentar la línea siguiente.",
          en: "Forgetting the colon or failing to indent the line underneath.",
        },
      },
    ],
    interactiveSnippet: {
      language: "python",
      caption: {
        es: "Toca cada palabra clave para seguir el recorrido de la decisión.",
        en: "Tap each keyword to trace the decision path.",
      },
      lines: [
        [{ text: "nota = 82" }],
        [
          { text: "if", tokenId: "if_kw" },
          { text: " nota >= 90" },
          { text: ":", tokenId: "block_colon" },
        ],
        [{ text: '    print("Excelente")' }],
        [
          { text: "elif", tokenId: "elif_kw" },
          { text: " nota >= 60" },
          { text: ":", tokenId: "block_colon" },
        ],
        [{ text: '    print("Aprobado")' }],
        [
          { text: "else", tokenId: "else_kw" },
          { text: ":", tokenId: "block_colon" },
        ],
        [{ text: '    print("Sigue practicando")' }],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `nota = 82

if nota >= 90:
    nivel = "Excelente"
elif nota >= 60:
    nivel = "Aprobado"
else:
    nivel = "Sigue practicando"

print(nivel)`,
        note: {
          es: "En Python no hacen falta paréntesis ni llaves, solo elif, : y sangría.",
          en: "Python needs no parentheses or braces, just elif, :, and indentation.",
        },
      },
      javascript: {
        code: `const nota = 82;
let nivel;

if (nota >= 90) {
  nivel = "Excelente";
} else if (nota >= 60) {
  nivel = "Aprobado";
} else {
  nivel = "Sigue practicando";
}

console.log(nivel);`,
        note: {
          es: "JavaScript envuelve cada condición entre paréntesis () y cada bloque entre llaves {}.",
          en: "JavaScript wraps each condition in parentheses () and each block in braces {}.",
        },
      },
      rust: {
        code: `fn main() {
    let nota = 82;

    let nivel = if nota >= 90 {
        "Excelente"
    } else if nota >= 60 {
        "Aprobado"
    } else {
        "Sigue practicando"
    };

    println!("{}", nivel);
}`,
        note: {
          es: "En Rust if es una expresión: puedes devolver el valor directo de cada rama y guardarlo en let nivel.",
          en: "In Rust if is an expression: each branch returns a value you can assign directly to let nivel.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Módulo 4: Decisiones (if / elif / else)
def clasificar(nota):
    if nota >= 90:
        return "Excelente"
    elif nota >= 60:
        return "Aprobado"
    else:
        return "Sigue practicando"

for puntaje in [95, 82, 48]:
    print(puntaje, "->", clasificar(puntaje))
`,
        stdin: "",
      },
      javascript: {
        code: `// Módulo 4: Decisiones (if / else if / else)
function clasificar(nota) {
  if (nota >= 90) {
    return "Excelente";
  } else if (nota >= 60) {
    return "Aprobado";
  } else {
    return "Sigue practicando";
  }
}

for (const puntaje of [95, 82, 48]) {
  console.log(puntaje, "->", clasificar(puntaje));
}
`,
        stdin: "",
      },
    },
  },

  // 5. Bucles (for, while, break, continue)
  {
    id: "loops-iteration",
    order: 5,
    estimatedMinutes: 10,
    level: "core",
    title: {
      es: "Bucles (for, while, break, continue)",
      en: "Loops (for, while, break, continue)",
    },
    subtitle: {
      es: "Repetir tareas sin copiar y pegar la misma línea mil veces.",
      en: "Repeat work without copying and pasting the same line a thousand times.",
    },
    summary: {
      es: "Elige entre for (recorrer una lista o rango) y while (repetir mientras algo siga cierto), y controla cada vuelta con break y continue.",
      en: "Choose between for (walk a list or range) and while (repeat while true), and steer each turn with break and continue.",
    },
    plainExplanation: {
      es: [
        "Un bucle repite un bloque de instrucciones. Usa for cuando ya sabes cuántos elementos vas a recorrer (por ejemplo, cada fruta de una lista). Usa while cuando repites hasta que una condición deje de cumplirse.",
        "Dentro del bucle tienes dos mandos de emergencia: continue salta el resto de la vuelta actual y pasa a la siguiente; break detiene todo el bucle de inmediato.",
      ],
      en: [
        "A loop repeats a block of instructions. Use for when you already have a collection or count to walk through. Use while when you repeat until a condition becomes false.",
        "Inside a loop you have two quick controls: continue skips the rest of the current turn and jumps to the next; break stops the entire loop immediately.",
      ],
    },
    keyTakeaways: {
      es: [
        "En un while, asegúrate de cambiar la variable de la condición para no crear un bucle infinito.",
        "continue omite solo la vuelta actual; break sale del bucle completo.",
        "En Rust existe además la palabra loop para bucles que salen con break.",
      ],
      en: [
        "In a while loop, make sure you update the condition variable so it never runs forever.",
        "continue skips only the current iteration; break exits the whole loop.",
        "Rust also provides the loop keyword for explicit loops exited with break.",
      ],
    },
    anatomyTokens: [
      {
        id: "for_kw",
        symbol: "for",
        name: { es: "Bucle for", en: "for loop" },
        purpose: {
          es: "Recorre uno por uno todos los elementos de una lista, texto o secuencia numérica.",
          en: "Steps through every item of a list, string, or number range one by one.",
        },
        shortExample: "for n in [1, 2, 3]:\n    print(n)",
        commonMistake: {
          es: "Modificar la lista mientras la recorres en el mismo bucle for.",
          en: "Adding or removing items from a list while looping over that same list.",
        },
      },
      {
        id: "while_kw",
        symbol: "while",
        name: { es: "Bucle while", en: "while loop" },
        purpose: {
          es: "Repite el bloque mientras la condición siga siendo verdadera.",
          en: "Keeps repeating the block as long as the condition remains true.",
        },
        shortExample: "i = 0\nwhile i < 3:\n    print(i)\n    i += 1",
        commonMistake: {
          es: "Olvidar incrementar o cambiar i: el programa queda atrapado para siempre.",
          en: "Forgetting to update i: the program loops forever.",
        },
      },
      {
        id: "continue_kw",
        symbol: "continue",
        name: { es: "Saltar vuelta (continue)", en: "Skip turn (continue)" },
        purpose: {
          es: "Interrumpe solo esta iteración y arranca de inmediato la siguiente.",
          en: "Stops only the current turn and immediately moves to the next item.",
        },
        shortExample: "if n == 2:\n    continue",
        commonMistake: {
          es: "Usar continue antes de actualizar el contador en un while (provoca bucle infinito).",
          en: "Calling continue before updating the counter in a while loop (causes an infinite loop).",
        },
      },
      {
        id: "break_kw",
        symbol: "break",
        name: { es: "Cortar bucle (break)", en: "Exit loop (break)" },
        purpose: {
          es: "Detiene el bucle al instante cuando ya encontraste lo que buscabas.",
          en: "Stops the loop right away once you have found what you need.",
        },
        shortExample: "if n == 5:\n    break",
        commonMistake: {
          es: "Confundir break (sale solo del bucle) con return (sale de toda la función).",
          en: "Confusing break (exits only the loop) with return (exits the whole function).",
        },
      },
    ],
    interactiveSnippet: {
      language: "python",
      caption: {
        es: "Toca for, continue, break y while para ver cómo cambia el flujo.",
        en: "Tap for, continue, break, and while to see how the flow changes.",
      },
      lines: [
        [
          { text: "for", tokenId: "for_kw" },
          { text: " n in [1, 2, 3, 4, 5]:" },
        ],
        [{ text: "    if n == 2:" }],
        [
          { text: "        " },
          { text: "continue", tokenId: "continue_kw" },
          { text: "  # salta el 2" },
        ],
        [{ text: "    if n == 5:" }],
        [
          { text: "        " },
          { text: "break", tokenId: "break_kw" },
          { text: "     # detiene en 5" },
        ],
        [{ text: "    print(n)" }],
        [{ text: "intentos = 0" }],
        [
          { text: "while", tokenId: "while_kw" },
          { text: " intentos < 2:" },
        ],
        [{ text: "    intentos += 1" }],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `for n in [1, 2, 3, 4, 5]:
    if n == 2:
        continue
    if n == 5:
        break
    print(n)

intentos = 0
while intentos < 2:
    intentos += 1
    print("intento", intentos)`,
        note: {
          es: "for n in lista es la forma más limpia de recorrer elementos en Python sin manejar índices a mano.",
          en: "for n in list is the cleanest way to walk items in Python without managing index counters manually.",
        },
      },
      javascript: {
        code: `for (const n of [1, 2, 3, 4, 5]) {
  if (n === 2) continue;
  if (n === 5) break;
  console.log(n);
}

let intentos = 0;
while (intentos < 2) {
  intentos += 1;
  console.log("intento", intentos);
}`,
        note: {
          es: "En JavaScript for...of recorre valores directamente; el for clásico (let i = 0; ...) da control por índice.",
          en: "In JavaScript for...of walks values directly; the classic for (let i = 0; ...) controls an index counter.",
        },
      },
      rust: {
        code: `fn main() {
    for n in [1, 2, 3, 4, 5] {
        if n == 2 {
            continue;
        }
        if n == 5 {
            break;
        }
        println!("{}", n);
    }

    let mut intentos = 0;
    while intentos < 2 {
        intentos += 1;
        println!("intento {}", intentos);
    }
}`,
        note: {
          es: "Rust requiere mut en intentos porque cambia en cada vuelta del while.",
          en: "Rust requires mut on intentos because its value changes on every turn of the while loop.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Módulo 5: Bucles (for, while, break, continue)
print("Recorriendo 1..5 (salta 2, corta en 5):")
for n in [1, 2, 3, 4, 5]:
    if n == 2:
        continue
    if n == 5:
        break
    print("  valor:", n)

print("Bucle while:")
intentos = 0
while intentos < 3:
    intentos += 1
    print("  intento", intentos)
`,
        stdin: "",
      },
      javascript: {
        code: `// Módulo 5: Bucles (for, while, break, continue)
console.log("Recorriendo 1..5 (salta 2, corta en 5):");
for (const n of [1, 2, 3, 4, 5]) {
  if (n === 2) continue;
  if (n === 5) break;
  console.log("  valor:", n);
}

console.log("Bucle while:");
let intentos = 0;
while (intentos < 3) {
  intentos += 1;
  console.log("  intento", intentos);
}
`,
        stdin: "",
      },
    },
  },

  // 6. Colecciones (listas [], diccionarios/objetos {} e índices)
  {
    id: "collections-indexing",
    order: 6,
    estimatedMinutes: 10,
    level: "core",
    title: {
      es: "Colecciones e índices",
      en: "Collections and indexing",
    },
    subtitle: {
      es: "Guardar muchos datos ordenados o por etiqueta.",
      en: "Store many values in order or by label.",
    },
    summary: {
      es: "Trabaja con listas [] (indexadas desde 0), diccionarios u objetos {} (clave → valor) y evita el clásico error de índice fuera de rango.",
      en: "Work with lists [] (zero-based index), dictionaries or objects {} (key → value), and avoid off-by-one index errors.",
    },
    plainExplanation: {
      es: [
        "Cuando tienes varios datos parecidos, crear fruta1, fruta2 y fruta3 no escala. Una lista ([]) guarda todos esos elementos en fila y los numera empezando siempre por el 0.",
        "Cuando los datos describen cosas distintas (como nombre, edad y ciudad de una persona), un diccionario u objeto ({}) es mucho más claro: buscas cada dato por su etiqueta en vez de recordar una posición numérica.",
      ],
      en: [
        "When you have many similar items, creating fruit1, fruit2, and fruit3 gets messy fast. A list ([]) keeps them in order and numbers them starting from 0.",
        "When values describe different attributes (like a person's name, age, and city), a dictionary or object ({}) is much clearer: you look up each value by its label instead of memorizing a position.",
      ],
    },
    keyTakeaways: {
      es: [
        "En una lista de N elementos, los índices válidos van de 0 a N - 1.",
        "Los diccionarios/objetos buscan por clave (usuario[\"nombre\"] o usuario.nombre).",
        "En Python las listas aceptan índices negativos: lista[-1] lee el último elemento.",
      ],
      en: [
        "In a list of N items, valid indexes run from 0 through N - 1.",
        "Dictionaries/objects look up values by key (user[\"name\"] or user.name).",
        "In Python lists allow negative indexes: list[-1] reads the last item.",
      ],
    },
    anatomyTokens: [
      {
        id: "list_literal",
        symbol: "[ , ]",
        name: { es: "Lista / arreglo", en: "List / array" },
        purpose: {
          es: "Guarda varios elementos en orden, separados por comas.",
          en: "Stores multiple values in order, separated by commas.",
        },
        shortExample: 'frutas = ["mango", "pera", "uva"]',
        commonMistake: {
          es: "Olvidar la coma entre dos elementos.",
          en: "Forgetting the comma between two items.",
        },
      },
      {
        id: "index_zero",
        symbol: "[0]",
        name: { es: "Índice base cero", en: "Zero-based index" },
        purpose: {
          es: "Lee el primer elemento. El índice indica cuántos pasos avanzar desde el inicio.",
          en: "Reads the first item. The index counts how many steps to move from the start.",
        },
        shortExample: 'frutas[0]  # "mango"\nfrutas[2]  # "uva"',
        commonMistake: {
          es: "Pedir frutas[3] cuando solo existen 3 elementos (IndexError en Python / undefined en JS).",
          en: "Asking for frutas[3] when there are only 3 items (IndexError in Python / undefined in JS).",
        },
      },
      {
        id: "dict_literal",
        symbol: "{ k: v }",
        name: { es: "Diccionario / objeto", en: "Dictionary / object" },
        purpose: {
          es: "Asocia etiquetas (claves) a valores para leer datos con significado claro.",
          en: "Maps labels (keys) to values so lookups are self-explanatory.",
        },
        shortExample: 'persona = {"nombre": "Leo", "edad": 24}',
        commonMistake: {
          es: "Usar = en lugar de : entre la clave y el valor.",
          en: "Using = instead of : between the key and its value.",
        },
      },
      {
        id: "key_lookup",
        symbol: '["clave"]',
        name: { es: "Acceso por clave", en: "Key lookup" },
        purpose: {
          es: "Recupera el valor guardado bajo esa etiqueta.",
          en: "Fetches the value stored under that label.",
        },
        shortExample: 'persona["edad"]  # 24',
        commonMistake: {
          es: "Pedir una clave que no existe sin comprobarlo primero (o escribirla con distinta mayúscula).",
          en: "Requesting a key that does not exist (or misspelling its capitalization).",
        },
      },
    ],
    interactiveSnippet: {
      language: "python",
      caption: {
        es: "Toca los corchetes, el índice [0] y las llaves para ver cómo se guardan y leen datos.",
        en: "Tap brackets, index [0], and braces to inspect how collections store and retrieve data.",
      },
      lines: [
        [
          { text: "frutas = " },
          { text: '["mango", "pera", "uva"]', tokenId: "list_literal" },
        ],
        [
          { text: "primera = frutas" },
          { text: "[0]", tokenId: "index_zero" },
        ],
        [
          { text: "persona = " },
          { text: '{"nombre": "Leo", "edad": 24}', tokenId: "dict_literal" },
        ],
        [
          { text: "print(primera, persona" },
          { text: '["nombre"]', tokenId: "key_lookup" },
          { text: ")" },
        ],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `frutas = ["mango", "pera", "uva"]
persona = {"nombre": "Leo", "edad": 24}

frutas.append("kiwi")
print(frutas[0], frutas[-1], persona["nombre"])`,
        note: {
          es: "Python ofrece .append() para añadir al final y acepta índices negativos como frutas[-1].",
          en: "Python provides .append() to add to the end and supports negative indexes like frutas[-1].",
        },
      },
      javascript: {
        code: `const frutas = ["mango", "pera", "uva"];
const persona = { nombre: "Leo", edad: 24 };

frutas.push("kiwi");
console.log(frutas[0], frutas.at(-1), persona.nombre);`,
        note: {
          es: "JavaScript usa .push(), .at(-1) para el último elemento y permite leer persona.nombre o persona[\"nombre\"].",
          en: "JavaScript uses .push(), .at(-1) for the last item, and lets you read persona.nombre or persona[\"nombre\"].",
        },
      },
      rust: {
        code: `use std::collections::HashMap;

fn main() {
    let mut frutas = vec!["mango", "pera", "uva"];
    frutas.push("kiwi");

    let mut persona = HashMap::new();
    persona.insert("nombre", "Leo");
    println!("{} {:?}", frutas[0], persona.get("nombre"));
}`,
        note: {
          es: "En Rust las listas que crecen se llaman Vec (vec![...]) y los diccionarios viven en HashMap.",
          en: "In Rust growable lists are called Vec (vec![...]) and key-value maps live in HashMap.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Módulo 6: Colecciones e índices
frutas = ["mango", "pera", "uva"]
frutas.append("kiwi")

persona = {"nombre": "Leo", "ciudad": "Quito"}

print("Total frutas:", len(frutas))
print("Índice 0:", frutas[0])
print("Última fruta:", frutas[-1])
print("Nombre:", persona["nombre"], "| Ciudad:", persona["ciudad"])
`,
        stdin: "",
      },
      javascript: {
        code: `// Módulo 6: Colecciones e índices
const frutas = ["mango", "pera", "uva"];
frutas.push("kiwi");

const persona = { nombre: "Leo", ciudad: "Quito" };

console.log("Total frutas:", frutas.length);
console.log("Índice 0:", frutas[0]);
console.log("Última fruta:", frutas.at(-1));
console.log("Nombre:", persona.nombre, "| Ciudad:", persona.ciudad);
`,
        stdin: "",
      },
    },
  },

  // 7. Funciones, parámetros, return y alcance (scope)
  {
    id: "functions-scope",
    order: 7,
    estimatedMinutes: 10,
    level: "core",
    title: {
      es: "Funciones, return y alcance (scope)",
      en: "Functions, return, and scope",
    },
    subtitle: {
      es: "Empaquetar lógica reutilizable con entradas y salidas claras.",
      en: "Package reusable logic with clear inputs and outputs.",
    },
    summary: {
      es: "Aprende a definir funciones, pasar parámetros, diferenciar print() de return y entender dónde vive cada variable (scope).",
      en: "Learn to define functions, pass parameters, tell print() apart from return, and understand where each variable lives (scope).",
    },
    plainExplanation: {
      es: [
        "Una función es una receta con nombre: recibe ingredientes (parámetros), hace un trabajo y opcionalmente entrega un resultado (return). Así no repites la misma lógica en diez sitios distintos.",
        "El alcance (scope) es el espacio donde existe una variable. Las variables creadas dentro de una función son locales a ella: cuando la función termina, no se filtran al resto del programa.",
      ],
      en: [
        "A function is a named recipe: it takes ingredients (parameters), performs work, and optionally hands back a result (return). That way you avoid duplicating logic everywhere.",
        "Scope is the area where a variable exists. Variables created inside a function stay local to it and do not leak out to the rest of your program.",
      ],
    },
    keyTakeaways: {
      es: [
        "print / console.log solo muestran texto en pantalla; return entrega un valor que puedes guardar o usar en otra operación.",
        "Una variable definida dentro de una función no existe fuera de ella (scope local).",
        "Al llamar una función sin return, en Python devuelve None y en JS devuelve undefined.",
      ],
      en: [
        "print / console.log only display text on screen; return hands back a value you can store or reuse.",
        "A variable created inside a function does not exist outside it (local scope).",
        "A function without return yields None in Python and undefined in JavaScript.",
      ],
    },
    anatomyTokens: [
      {
        id: "def_kw",
        symbol: "def / function / fn",
        name: { es: "Definición de función", en: "Function keyword" },
        purpose: {
          es: "Crea una función nueva. Python usa def, JavaScript function y Rust fn.",
          en: "Declares a new function. Python uses def, JavaScript uses function, and Rust uses fn.",
        },
        shortExample: "def saludar(nombre):\n    return f\"Hola {nombre}\"",
        commonMistake: {
          es: "Definir la función pero olvidar llamarla después con paréntesis ().",
          en: "Defining a function and forgetting to call it later with parentheses ().",
        },
      },
      {
        id: "param",
        symbol: "(precio, iva)",
        name: { es: "Parámetros", en: "Parameters" },
        purpose: {
          es: "Son las entradas que la función espera recibir cuando alguien la llama.",
          en: "The inputs a function expects to receive whenever it is called.",
        },
        shortExample: "calcular_total(100, 0.19)",
        commonMistake: {
          es: "Enviar los argumentos en distinto orden o con cantidad incorrecta.",
          en: "Passing arguments in the wrong order or passing too few/many.",
        },
      },
      {
        id: "local_scope",
        symbol: "impuesto",
        name: { es: "Variable local (scope)", en: "Local variable (scope)" },
        purpose: {
          es: "Vive únicamente dentro de la función. Protege al resto del programa de choques de nombres.",
          en: "Lives only inside the function, shielding the rest of the program from name clashes.",
        },
        shortExample: "def calcular(p):\n    impuesto = p * 0.19  # solo aquí\n    return p + impuesto",
        commonMistake: {
          es: "Intentar leer impuesto fuera de la función después de llamarla.",
          en: "Trying to read impuesto outside the function after calling it.",
        },
      },
      {
        id: "return_kw",
        symbol: "return",
        name: { es: "Retorno (return)", en: "Return" },
        purpose: {
          es: "Termina la función y devuelve el valor resultante al lugar desde donde fue llamada.",
          en: "Exits the function and sends the resulting value back to the caller.",
        },
        shortExample: "total = calcular_total(100, 0.19)",
        commonMistake: {
          es: "Usar print() en vez de return y luego sorprenderse de que total valga None o undefined.",
          en: "Using print() instead of return and then being surprised that total is None or undefined.",
        },
      },
    ],
    interactiveSnippet: {
      language: "python",
      caption: {
        es: "Inspecciona def, parámetros, variable local y return.",
        en: "Inspect def, parameters, local variable, and return.",
      },
      lines: [
        [
          { text: "def", tokenId: "def_kw" },
          { text: " calcular_total" },
          { text: "(precio, iva)", tokenId: "param" },
          { text: ":" },
        ],
        [
          { text: "    " },
          { text: "impuesto", tokenId: "local_scope" },
          { text: " = precio * iva" },
        ],
        [
          { text: "    " },
          { text: "return", tokenId: "return_kw" },
          { text: " precio + " },
          { text: "impuesto", tokenId: "local_scope" },
        ],
        [{ text: "total = calcular_total(100, 0.19)" }],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `def calcular_total(precio, iva):
    impuesto = precio * iva
    return precio + impuesto

total = calcular_total(100, 0.19)
print(total)  # 119.0`,
        note: {
          es: "En Python def define la función e impuesto solo existe dentro de ella.",
          en: "In Python def creates the function and impuesto exists only inside it.",
        },
      },
      javascript: {
        code: `function calcularTotal(precio, iva) {
  const impuesto = precio * iva;
  return precio + impuesto;
}

const total = calcularTotal(100, 0.19);
console.log(total); // 119`,
        note: {
          es: "JavaScript permite tanto function nombre() {} como funciones flecha (precio, iva) => ... con el mismo scope local.",
          en: "JavaScript supports both function declarations and arrow functions with the same local scope.",
        },
      },
      rust: {
        code: `fn calcular_total(precio: f64, iva: f64) -> f64 {
    let impuesto = precio * iva;
    precio + impuesto // retorno implícito sin ;
}

fn main() {
    let total = calcular_total(100.0, 0.19);
    println!("{}", total);
}`,
        note: {
          es: "Rust indica los tipos de entrada y salida (-> f64). La última línea sin ; se devuelve automáticamente.",
          en: "Rust states input and return types (-> f64). The last expression without ; is returned automatically.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Módulo 7: Funciones, return y alcance (scope)
def calcular_total(precio, iva):
    impuesto = precio * iva  # variable local (solo existe aquí)
    return precio + impuesto

resultado = calcular_total(100, 0.19)
print("Total con IVA:", resultado)
print("Doble del total:", resultado * 2)
`,
        stdin: "",
      },
      javascript: {
        code: `// Módulo 7: Funciones, return y alcance (scope)
function calcularTotal(precio, iva) {
  const impuesto = precio * iva; // variable local (solo existe aquí)
  return precio + impuesto;
}

const resultado = calcularTotal(100, 0.19);
console.log("Total con IVA:", resultado);
console.log("Doble del total:", resultado * 2);
`,
        stdin: "",
      },
    },
  },

  // 8. Cómo leer errores y tracebacks como profesional
  {
    id: "reading-errors-tracebacks",
    order: 8,
    estimatedMinutes: 9,
    level: "pro_foundations",
    title: {
      es: "Cómo leer errores y tracebacks",
      en: "How to read errors and tracebacks",
    },
    subtitle: {
      es: "Los mensajes rojos no son un regaño: son pistas exactas.",
      en: "Red error messages are not a scolding: they are exact clues.",
    },
    summary: {
      es: "Aprende el método profesional de 3 pasos para leer un traceback: tipo de error, mensaje y línea exacta donde ocurrió.",
      en: "Learn the 3-step professional habit for reading tracebacks: error type, message, and exact line number.",
    },
    plainExplanation: {
      es: [
        "Incluso quienes programan hace diez años ven errores todos los días. La diferencia está en leerlos con calma: un error siempre te dice qué salió mal y en qué línea ocurrió.",
        "En Python el rastro de llamadas (traceback) se lee de abajo hacia arriba: la última línea tiene el tipo y la explicación del fallo. En JavaScript el mensaje va arriba y la pila de llamadas debajo.",
      ],
      en: [
        "Even developers with ten years of experience see errors every day. The secret is reading them calmly: an error almost always tells you what went wrong and on which line.",
        "In Python read a traceback from the bottom up: the last line names the error type and explanation. In JavaScript the error message sits at the top and the call stack below it.",
      ],
    },
    keyTakeaways: {
      es: [
        "1) Busca el tipo (SyntaxError, NameError, TypeError, ReferenceError).",
        "2) Lee la explicación exacta que sigue al tipo.",
        "3) Mira el número de línea (y revisa también la línea anterior si es de sintaxis).",
        "Nunca cambies líneas al azar: lee la pista primero y haz un cambio pequeño.",
      ],
      en: [
        "1) Spot the error type (SyntaxError, NameError, TypeError, ReferenceError).",
        "2) Read the exact explanation right after the type.",
        "3) Check the line number (and the line just above it for syntax errors).",
        "Never change lines at random: read the clue first and test one small fix.",
      ],
    },
    anatomyTokens: [
      {
        id: "traceback_hdr",
        symbol: "Traceback",
        name: { es: "Rastro de llamadas", en: "Call stack / traceback" },
        purpose: {
          es: "Lista el camino de funciones que estaban activas justo cuando falló el programa.",
          en: "Lists the chain of functions that were running right when the program failed.",
        },
        shortExample: 'Traceback (most recent call last):\n  File "app.py", line 4',
        commonMistake: {
          es: "Asustarse por la longitud y dejar de leer antes de llegar a la última línea.",
          en: "Getting overwhelmed by the length and stopping before reading the bottom line.",
        },
      },
      {
        id: "line_number",
        symbol: "line 4",
        name: { es: "Archivo y línea", en: "File and line number" },
        purpose: {
          es: "Te lleva directo al lugar exacto del código donde el lenguaje se detuvo.",
          en: "Points straight to the line where the language stopped executing.",
        },
        shortExample: 'File "app.py", line 4, in dividir',
        commonMistake: {
          es: "En un SyntaxError, buscar solo en la línea marcada cuando el paréntesis faltaba en la línea anterior.",
          en: "On a SyntaxError, checking only the marked line when a closing parenthesis was missing one line earlier.",
        },
      },
      {
        id: "error_type",
        symbol: "ZeroDivisionError",
        name: { es: "Tipo de error", en: "Error type" },
        purpose: {
          es: "Clasifica el problema: sintaxis mal escrita, nombre desconocido, tipo incompatible o división entre cero.",
          en: "Names the category: bad syntax, unknown variable, mismatched type, or dividing by zero.",
        },
        shortExample: "NameError / TypeError / SyntaxError / ReferenceError",
        commonMistake: {
          es: "Ignorar el nombre del tipo e intentar adivinar qué parte falló.",
          en: "Skipping the error name and guessing randomly at what broke.",
        },
      },
      {
        id: "error_msg",
        symbol: "division by zero",
        name: { es: "Explicación concreta", en: "Concrete explanation" },
        purpose: {
          es: "Describe exactamente la causa del fallo en esa línea.",
          en: "Describes the exact cause of the failure on that line.",
        },
        shortExample: "TypeError: Cannot read properties of undefined",
        commonMistake: {
          es: "No fijarse en las comillas del mensaje que muestran el nombre o valor exacto culpable.",
          en: "Overlooking the quoted name or value inside the message that pinpoints the culprit.",
        },
      },
    ],
    interactiveSnippet: {
      language: "python",
      caption: {
        es: "Ejemplo real de traceback en Python. Toca cada parte para descifrarla.",
        en: "A real Python traceback example. Tap each part to decode it.",
      },
      lines: [
        [{ text: "Traceback (most recent call last):", tokenId: "traceback_hdr" }],
        [
          { text: '  File "app.py", ' },
          { text: "line 4", tokenId: "line_number" },
          { text: ", in dividir" },
        ],
        [{ text: "    return total / personas" }],
        [
          { text: "ZeroDivisionError", tokenId: "error_type" },
          { text: ": " },
          { text: "division by zero", tokenId: "error_msg" },
        ],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `# Python captura errores con try / except
def dividir(total, personas):
    try:
        return total / personas
    except ZeroDivisionError as err:
        return f"Error manejado: {err}"

print(dividir(100, 0))`,
        note: {
          es: "Lee los tracebacks de Python desde la última línea hacia arriba para encontrar rápido el error real.",
          en: "Read Python tracebacks from the bottom line upward to spot the real error fast.",
        },
      },
      javascript: {
        code: `// JavaScript captura errores con try / catch
function dividir(total, personas) {
  try {
    if (personas === 0) throw new Error("No se puede dividir entre 0");
    return total / personas;
  } catch (err) {
    return \`Error manejado: \${err.message}\`;
  }
}

console.log(dividir(100, 0));`,
        note: {
          es: "En JS, el tipo y mensaje van en la primera línea del error; dividir entre 0 da Infinity si no lo validas.",
          en: "In JS, the error type and message appear on the first line; dividing by 0 yields Infinity unless checked.",
        },
      },
      rust: {
        code: `// Rust evita sorpresas con Result<valor, error>
fn dividir(total: f64, personas: f64) -> Result<f64, &'static str> {
    if personas == 0.0 {
        return Err("No se puede dividir entre 0");
    }
    Ok(total / personas)
}

fn main() {
    println!("{:?}", dividir(100.0, 0.0));
}`,
        note: {
          es: "Rust modela los errores como valores normales (Ok o Err) para obligarte a pensar en el caso de fallo.",
          en: "Rust models errors as ordinary values (Ok or Err) so failure cases are handled explicitly.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Módulo 8: Cómo leer errores y tracebacks
def dividir(total, personas):
    return total / personas

try:
    print(dividir(100, 0))
except ZeroDivisionError as err:
    print("Tipo de error:", type(err).__name__)
    print("Mensaje:", err)

# Tip: quita el # de la siguiente línea para ver un traceback real en stderr:
# print(dividir(100, 0))
`,
        stdin: "",
      },
      javascript: {
        code: `// Módulo 8: Cómo leer errores y tracebacks
function obtenerMayusculas(texto) {
  return texto.toUpperCase();
}

try {
  // Forzamos un TypeError al pasar null en lugar de texto
  console.log(obtenerMayusculas(null));
} catch (err) {
  console.log("Tipo de error:", err.name);
  console.log("Mensaje:", err.message);
}

// Tip: quita // de la siguiente línea para ver el error real en stderr:
// console.log(obtenerMayusculas(null));
`,
        stdin: "",
      },
    },
  },

  // 9. Cómo funciona un lenguaje por dentro
  {
    id: "how-languages-work",
    order: 9,
    estimatedMinutes: 10,
    level: "pro_foundations",
    title: {
      es: "Cómo funciona un lenguaje por dentro",
      en: "How a language works under the hood",
    },
    subtitle: {
      es: "De tu texto a instrucciones: tokens, compilación, import y stdin/stdout.",
      en: "From your text to instructions: tokens, compilation, import, and stdin/stdout.",
    },
    summary: {
      es: "Entiende sintaxis vs tokens, lenguajes interpretados vs compilados, reutilización con import y cómo fluye stdin → programa → stdout.",
      en: "Understand syntax vs tokens, interpreted vs compiled languages, reusing code with import, and how stdin → program → stdout flows.",
    },
    plainExplanation: {
      es: [
        "Antes de ejecutar tu archivo, el lenguaje lo lee en trozos pequeños llamados tokens (palabras clave, nombres, números, símbolos) y revisa que cumplan la gramática (sintaxis). Si falta una comilla o un paréntesis, se detiene ahí mismo antes de empezar.",
        "Después existen dos enfoques: un lenguaje interpretado (como Python o JavaScript en su flujo habitual) ejecuta las instrucciones paso a paso con un motor; un lenguaje compilado (como Rust) traduce todo tu código a un programa nativo antes de ejecutarlo. Ambos suelen leer datos por stdin, reutilizar herramientas con import y escribir resultados por stdout.",
      ],
      en: [
        "Before running your file, the language breaks it into small pieces called tokens (keywords, names, numbers, symbols) and checks that they obey its grammar (syntax). If a quote or parenthesis is missing, it stops right there before doing any work.",
        "Then come two main models: an interpreted language (like Python in everyday use) runs instructions through a runtime engine, while a compiled language (like Rust) translates everything into a native binary first. Both commonly read data via stdin, reuse modules with import, and write results to stdout.",
      ],
    },
    keyTakeaways: {
      es: [
        "Los tokens son las piezas mínimas del código; la sintaxis son las reglas para ordenarlas.",
        "Interpretado (ej. Python): rápido para probar. Compilado (ej. Rust): revisa todo antes y corre muy rápido.",
        "import trae código ya hecho para no reinventar la rueda.",
        "stdin es la entrada que recibe tu programa; stdout es la salida normal que imprime.",
      ],
      en: [
        "Tokens are the smallest pieces of code; syntax is the rulebook for arranging them.",
        "Interpreted (e.g., Python): fast to experiment with. Compiled (e.g., Rust): checks everything up front and runs very fast.",
        "import pulls in ready-made code so you do not reinvent the wheel.",
        "stdin is the input your program receives; stdout is the normal output it prints.",
      ],
    },
    anatomyTokens: [
      {
        id: "import_kw",
        symbol: "import",
        name: { es: "Importar módulos", en: "Importing modules" },
        purpose: {
          es: "Carga bibliotecas existentes (como sys o math) para usar sus funciones en tu archivo.",
          en: "Loads existing libraries (such as sys or math) so you can use their helpers in your file.",
        },
        shortExample: "import sys\nimport math\nprint(math.sqrt(16))",
        commonMistake: {
          es: "Usar sys.stdin o math.sqrt() sin haber escrito import sys / import math arriba.",
          en: "Calling sys.stdin or math.sqrt() without importing sys / math first.",
        },
      },
      {
        id: "tokens_part",
        symbol: "tokens",
        name: { es: "Tokens y sintaxis", en: "Tokens and syntax" },
        purpose: {
          es: "El analizador separa tu texto en piezas (nombre, =, texto, paréntesis) y comprueba que el orden tenga sentido.",
          en: "The parser splits your text into pieces (name, =, string, parens) and checks that their order makes sense.",
        },
        shortExample: "['nombre', '=', '\"Ada\"'] -> sintaxis válida",
        commonMistake: {
          es: "Confundir un error de sintaxis (el archivo ni arranca) con un error lógico (corre pero calcula mal).",
          en: "Confusing a syntax error (program cannot start) with a logic error (runs but gives the wrong answer).",
        },
      },
      {
        id: "stdin_part",
        symbol: "stdin",
        name: { es: "Entrada estándar (stdin)", en: "Standard input (stdin)" },
        purpose: {
          es: "Es el canal por donde entran datos externos (texto o líneas) a tu programa al ejecutarse.",
          en: "The stream where external input (text or lines) enters your program when it runs.",
        },
        shortExample: "texto = sys.stdin.read().strip()",
        commonMistake: {
          es: "Olvidar .strip() y quedarse con un salto de línea \\n escondido al final.",
          en: "Forgetting .strip() and leaving a hidden trailing newline \\n at the end.",
        },
      },
      {
        id: "stdout_part",
        symbol: "stdout",
        name: { es: "Salida estándar (stdout)", en: "Standard output (stdout)" },
        purpose: {
          es: "Es el canal normal donde tu programa escribe su respuesta (con print, console.log o println!).",
          en: "The normal stream where your program writes its answer (using print, console.log, or println!).",
        },
        shortExample: 'print(f"Hola {texto}")',
        commonMistake: {
          es: "Calcular el resultado en una variable y olvidar imprimirlo en stdout.",
          en: "Computing the result into a variable and forgetting to print it to stdout.",
        },
      },
    ],
    interactiveSnippet: {
      language: "python",
      caption: {
        es: "Recorre el ciclo completo: importar herramienta, leer stdin y responder por stdout.",
        en: "Trace the full cycle: import a tool, read stdin, and reply through stdout.",
      },
      lines: [
        [
          { text: "import", tokenId: "import_kw" },
          { text: " sys" },
        ],
        [
          { text: "# Cada palabra/símbolo es un token", tokenId: "tokens_part" },
        ],
        [
          { text: "nombre = sys." },
          { text: "stdin", tokenId: "stdin_part" },
          { text: ".read().strip()" },
        ],
        [
          { text: "print", tokenId: "stdout_part" },
          { text: '(f"Hola {nombre}")' },
        ],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `# Interpretado (ejecuta vía motor Python / Pyodide)
import sys

nombre = sys.stdin.read().strip() or "mundo"
print(f"Hola desde stdout, {nombre}")`,
        note: {
          es: "Python se interpreta con un motor. Escribes import sys para leer stdin y print() para escribir en stdout.",
          en: "Python runs on an interpreter runtime. Use import sys to read stdin and print() to write to stdout.",
        },
      },
      javascript: {
        code: `// Motor JS (en este sandbox usa readInput() para stdin)
const entrada = readInput().trim() || "mundo";
console.log(\`Hola desde stdout, \${entrada}\`);`,
        note: {
          es: "Los motores modernos de JS compilan justo a tiempo (JIT). En el sandbox de CodeLearn readInput() lee stdin.",
          en: "Modern JS engines compile just in time (JIT). Inside CodeLearn's sandbox, readInput() reads stdin.",
        },
      },
      rust: {
        code: `// Compilado antes de ejecutarse (alta velocidad y seguridad)
use std::io::{self, Read};

fn main() {
    let mut entrada = String::new();
    io::stdin().read_to_string(&mut entrada).unwrap();
    let nombre = if entrada.trim().is_empty() { "mundo" } else { entrada.trim() };
    println!("Hola desde stdout, {}", nombre);
}`,
        note: {
          es: "Rust usa use (similar a import) y compila todo tu código antes de correrlo.",
          en: "Rust uses use (like import) and compiles your entire program ahead of time before running it.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Módulo 9: import, stdin y stdout
import sys

entrada = sys.stdin.read().strip()
nombre = entrada if entrada else "estudiante"
print("Recibido por stdin:", repr(entrada))
print("Respondido por stdout: Hola,", nombre)
`,
        stdin: "Ada Lovelace",
      },
      javascript: {
        code: `// Módulo 9: tokens, stdin y stdout
const entrada = readInput().trim();
const nombre = entrada.length > 0 ? entrada : "estudiante";
console.log("Recibido por stdin:", JSON.stringify(entrada));
console.log("Respondido por stdout: Hola,", nombre);
`,
        stdin: "Ada Lovelace",
      },
    },
  },

  // 10. Clases y objetos
  {
    id: "classes-objects",
    order: 10,
    estimatedMinutes: 11,
    level: "pro_foundations",
    title: {
      es: "Clases y objetos",
      en: "Classes and objects",
    },
    subtitle: {
      es: "Molde vs. instancia, propiedades, métodos y self / this.",
      en: "Blueprint vs. instance, properties, methods, and self / this.",
    },
    summary: {
      es: "Entiende cuándo usar una clase como molde para crear muchos objetos con sus propios datos (propiedades) y acciones (métodos).",
      en: "Learn when to use a class as a blueprint to create objects that hold their own data (properties) and actions (methods).",
    },
    plainExplanation: {
      es: [
        "Una clase es como un molde de galletas o el plano de una casa: define qué datos y acciones tendrá cada elemento. Una instancia (objeto) es cada galleta o casa real que fabricas usando ese molde.",
        "Dentro de la clase, self (en Python) o this (en JavaScript) significa «este objeto en particular». Úsalo cuando necesites agrupar datos + comportamiento repetible (por ejemplo, muchos usuarios o productos); si solo necesitas guardar un par de datos sueltos, un diccionario o una función simple es más limpio.",
      ],
      en: [
        "A class is like a cookie cutter or house blueprint: it defines what data and actions each item will have. An instance (object) is each actual cookie or house built from that blueprint.",
        "Inside a class, self (in Python) or this (in JavaScript) means 'this specific object'. Reach for classes when you want to bundle data and behavior for many similar things; for simple one-off data, a plain dictionary or function is cleaner.",
      ],
    },
    keyTakeaways: {
      es: [
        "Clase = molde; instancia/objeto = cada copia creada a partir del molde.",
        "Propiedades guardan datos del objeto (self.nombre); métodos son funciones propias del objeto (saludar()).",
        "self (Python) y this (JavaScript) apuntan a la instancia que está ejecutando el método.",
        "No metas todo en clases por moda: úsalas cuando aporten orden real sobre datos y acciones juntas.",
      ],
      en: [
        "Class = blueprint; instance/object = each copy created from that blueprint.",
        "Properties store an object's data (self.name); methods are functions attached to it (greet()).",
        "self (Python) and this (JavaScript) point to the instance running the method.",
        "Do not wrap everything in classes by habit: use them when bundling state and behavior makes code clearer.",
      ],
    },
    anatomyTokens: [
      {
        id: "class_kw",
        symbol: "class",
        name: { es: "Palabra clave class", en: "class keyword" },
        purpose: {
          es: "Declara un molde nuevo. Por convención su nombre empieza con mayúscula (Usuario, CuentaBancaria).",
          en: "Declares a new blueprint. By convention its name starts with a capital letter (User, BankAccount).",
        },
        shortExample: "class Usuario:\n    ...",
        commonMistake: {
          es: "Escribir el nombre en minúscula o intentar usar la clase como si ya fuera un usuario concreto.",
          en: "Naming classes in lowercase or treating the class itself as if it were already a concrete object.",
        },
      },
      {
        id: "constructor",
        symbol: "__init__ / constructor",
        name: { es: "Constructor", en: "Constructor" },
        purpose: {
          es: "Se ejecuta automáticamente al crear una instancia nueva para darle sus valores iniciales.",
          en: "Runs automatically when creating a new instance to set up its starting values.",
        },
        shortExample: "def __init__(self, nombre):\n    self.nombre = nombre",
        commonMistake: {
          es: "Escribir un solo guion bajo (_init_) en Python en vez de dos (__init__).",
          en: "Typing single underscores (_init_) in Python instead of double underscores (__init__).",
        },
      },
      {
        id: "self_this",
        symbol: "self / this",
        name: { es: "Referencia a la instancia (self / this)", en: "Instance reference (self / this)" },
        purpose: {
          es: "Señala «este objeto específico» para leer o guardar sus propios datos sin mezclarlos con los de otra instancia.",
          en: "Points to 'this specific object' so each instance keeps its own separate data.",
        },
        shortExample: 'self.nombre = nombre  # Python\nthis.nombre = nombre; // JS',
        commonMistake: {
          es: "Olvidar poner self como primer parámetro de cada método en Python.",
          en: "Forgetting to include self as the first parameter of every Python method.",
        },
      },
      {
        id: "property",
        symbol: "self.nombre",
        name: { es: "Propiedad (atributo)", en: "Property (attribute)" },
        purpose: {
          es: "Es una variable que vive dentro de cada instancia y guarda su estado (nombre, saldo, puntos).",
          en: "A variable that lives inside each instance and stores its state (name, balance, score).",
        },
        shortExample: 'ana = Usuario("Ana")\nprint(ana.nombre)  # "Ana"',
        commonMistake: {
          es: "Guardar nombre = nombre sin self./this.: quedaría como variable local temporal y se perdería.",
          en: "Writing name = name without self./this.: it would stay a temporary local variable and vanish.",
        },
      },
      {
        id: "method",
        symbol: "def saludar(self)",
        name: { es: "Método", en: "Method" },
        purpose: {
          es: "Es una función que pertenece a la clase y trabaja con las propiedades de la instancia.",
          en: "A function that belongs to the class and works with the instance's own properties.",
        },
        shortExample: 'def saludar(self):\n    return f"Hola, {self.nombre}"',
        commonMistake: {
          es: "Llamar ana.saludar sin paréntesis () y obtener la referencia al método en lugar de ejecutarlo.",
          en: "Writing ana.saludar without parentheses (), getting the method reference instead of calling it.",
        },
      },
      {
        id: "instance",
        symbol: "Usuario(...)",
        name: { es: "Instancia (objeto real)", en: "Instance (real object)" },
        purpose: {
          es: "Crea un objeto concreto a partir del molde. En JavaScript lleva new Usuario(...).",
          en: "Builds a concrete object from the blueprint. JavaScript uses new Usuario(...).",
        },
        shortExample: 'ana = Usuario("Ana")\nluz = Usuario("Luz")',
        commonMistake: {
          es: "Olvidar new en JavaScript al instanciar una clase (lanza TypeError).",
          en: "Forgetting the new keyword in JavaScript when instantiating a class (throws TypeError).",
        },
      },
    ],
    interactiveSnippet: {
      language: "python",
      caption: {
        es: "Toca class, __init__, self, la propiedad, el método y la instancia.",
        en: "Tap class, __init__, self, the property, method, and instance.",
      },
      lines: [
        [
          { text: "class", tokenId: "class_kw" },
          { text: " Usuario:" },
        ],
        [
          { text: "    def " },
          { text: "__init__", tokenId: "constructor" },
          { text: "(" },
          { text: "self", tokenId: "self_this" },
          { text: ", nombre):" },
        ],
        [
          { text: "        " },
          { text: "self.nombre", tokenId: "property" },
          { text: " = nombre" },
        ],
        [
          { text: "    " },
          { text: "def saludar(self)", tokenId: "method" },
          { text: ":" },
        ],
        [
          { text: '        return f"Hola, {' },
          { text: "self.nombre", tokenId: "property" },
          { text: '}"' },
        ],
        [
          { text: "ana = " },
          { text: 'Usuario("Ana")', tokenId: "instance" },
        ],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `class Usuario:
    def __init__(self, nombre):
        self.nombre = nombre

    def saludar(self):
        return f"Hola, {self.nombre}"

ana = Usuario("Ana")
print(ana.saludar())`,
        note: {
          es: "En Python el constructor se llama __init__, self es explícito y no se usa la palabra new.",
          en: "In Python the constructor is __init__, self is explicit, and you do not use new.",
        },
      },
      javascript: {
        code: `class Usuario {
  constructor(nombre) {
    this.nombre = nombre;
  }

  saludar() {
    return \`Hola, \${this.nombre}\`;
  }
}

const ana = new Usuario("Ana");
console.log(ana.saludar());`,
        note: {
          es: "JavaScript usa constructor, this implícito y la palabra clave new para crear instancias.",
          en: "JavaScript uses constructor, implicit this, and the new keyword to create instances.",
        },
      },
      rust: {
        code: `struct Usuario {
    nombre: String,
}

impl Usuario {
    fn saludar(&self) -> String {
        format!("Hola, {}", self.nombre)
    }
}

fn main() {
    let ana = Usuario { nombre: String::from("Ana") };
    println!("{}", ana.saludar());
}`,
        note: {
          es: "Rust separa los datos (struct) de los métodos (impl), pero conserva la idea de &self.",
          en: "Rust separates data (struct) from methods (impl), while keeping the same &self idea.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Módulo 10: Clases y objetos (molde vs instancia)
class Usuario:
    def __init__(self, nombre, puntos=0):
        self.nombre = nombre
        self.puntos = puntos

    def sumar_puntos(self, cantidad):
        self.puntos += cantidad

    def resumen(self):
        return f"{self.nombre} tiene {self.puntos} puntos"

ana = Usuario("Ana")
luis = Usuario("Luis", 10)
ana.sumar_puntos(25)

print(ana.resumen())
print(luis.resumen())
`,
        stdin: "",
      },
      javascript: {
        code: `// Módulo 10: Clases y objetos (molde vs instancia)
class Usuario {
  constructor(nombre, puntos = 0) {
    this.nombre = nombre;
    this.puntos = puntos;
  }

  sumarPuntos(cantidad) {
    this.puntos += cantidad;
  }

  resumen() {
    return \`\${this.nombre} tiene \${this.puntos} puntos\`;
  }
}

const ana = new Usuario("Ana");
const luis = new Usuario("Luis", 10);
ana.sumarPuntos(25);

console.log(ana.resumen());
console.log(luis.resumen());
`,
        stdin: "",
      },
    },
  },

  // 11. Uso básico de la terminal y Git
  {
    id: "terminal-and-git",
    order: 11,
    estimatedMinutes: 10,
    level: "pro_foundations",
    title: {
      es: "Terminal básica y Git",
      en: "Basic terminal and Git",
    },
    subtitle: {
      es: "Moverte por carpetas, ejecutar scripts y guardar versiones sin miedo.",
      en: "Navigate folders, run scripts, and save versions without fear.",
    },
    summary: {
      es: "Aprende pwd, ls, cd, cómo correr python/node y el flujo diario de Git: status, add, commit, branch y merge.",
      en: "Learn pwd, ls, cd, how to run python/node, and the daily Git workflow: status, add, commit, branch, and merge.",
    },
    plainExplanation: {
      es: [
        "La terminal es una forma rápida de darle órdenes escritas a tu computadora: saber en qué carpeta estás (pwd), ver qué archivos hay (ls), entrar a otra carpeta (cd) y ejecutar un programa (python app.py o node app.js).",
        "Git es como una máquina del tiempo para tu código. Cada vez que terminas un paso importante, revisas qué cambió (git status), preparas los archivos que quieres guardar (git add) y creas una foto con mensaje claro (git commit). Las ramas (branch y merge) te permiten probar ideas aparte sin romper lo que ya funciona.",
      ],
      en: [
        "The terminal is a fast way to give written commands to your computer: see which folder you are in (pwd), list files (ls), move folders (cd), and run a script (python app.py or node app.js).",
        "Git is like a time machine for your code. After a useful step, you inspect changes (git status), stage the files you want to save (git add), and record a labeled snapshot (git commit). Branches (branch and merge) let you try ideas safely without breaking working code.",
      ],
    },
    keyTakeaways: {
      es: [
        "Antes de correr un script o un comando de Git, verifica con pwd y ls que estás en la carpeta del proyecto.",
        "El ciclo diario de Git es: git status → git add → git commit -m \"mensaje\".",
        "Trabaja en una rama (branch) para cambios nuevos y únelos (merge) cuando ya funcionan.",
        "Haz commits pequeños y con mensajes que expliquen qué cambiaste.",
      ],
      en: [
        "Before running a script or Git command, confirm with pwd and ls that you are inside the project folder.",
        "The daily Git loop is: git status → git add → git commit -m \"message\".",
        "Use a branch for new changes and merge it back once everything works.",
        "Make small commits with messages that explain what changed.",
      ],
    },
    anatomyTokens: [
      {
        id: "nav_cmds",
        symbol: "pwd / ls / cd",
        name: { es: "Navegar carpetas", en: "Navigate folders" },
        purpose: {
          es: "pwd muestra la carpeta actual, ls lista su contenido y cd te mueve a otra carpeta (cd .. sube un nivel).",
          en: "pwd prints the current folder, ls lists its contents, and cd moves into another folder (cd .. goes up one level).",
        },
        shortExample: "pwd\nls\ncd mi-proyecto",
        commonMistake: {
          es: "Intentar ejecutar app.py desde una carpeta distinta y recibir 'No such file or directory'.",
          en: "Trying to run app.py from the wrong folder and hitting 'No such file or directory'.",
        },
      },
      {
        id: "run_script",
        symbol: "python / node",
        name: { es: "Ejecutar scripts", en: "Run scripts" },
        purpose: {
          es: "Le indica a la terminal qué motor debe ejecutar tu archivo de código.",
          en: "Tells the terminal which runtime should execute your code file.",
        },
        shortExample: "python app.py\nnode app.js",
        commonMistake: {
          es: "Escribir el nombre del archivo con un error tipográfico o sin la extensión (.py / .js).",
          en: "Misspelling the filename or forgetting the file extension (.py / .js).",
        },
      },
      {
        id: "git_status",
        symbol: "git status",
        name: { es: "Ver estado (status)", en: "Check status" },
        purpose: {
          es: "Muestra en qué rama estás y qué archivos fueron modificados, agregados o aún no están seguidos por Git.",
          en: "Shows your active branch and which files are modified, staged, or untracked.",
        },
        shortExample: "git status",
        commonMistake: {
          es: "Hacer git commit sin mirar git status y guardar archivos que no querías incluir.",
          en: "Running git commit without checking git status first and accidentally committing unwanted files.",
        },
      },
      {
        id: "git_add",
        symbol: "git add",
        name: { es: "Preparar cambios (add)", en: "Stage changes (add)" },
        purpose: {
          es: "Coloca los archivos elegidos en la zona de preparación (staging) antes de guardar la foto del commit.",
          en: "Places chosen files in the staging area before taking the commit snapshot.",
        },
        shortExample: "git add app.py\n# o todos:\ngit add .",
        commonMistake: {
          es: "Usar git add . sin revisar si hay archivos .env, contraseñas o temporales en la carpeta.",
          en: "Running git add . without checking for .env files, secrets, or temporary files.",
        },
      },
      {
        id: "git_commit",
        symbol: "git commit",
        name: { es: "Guardar versión (commit)", en: "Save snapshot (commit)" },
        purpose: {
          es: "Guarda permanentemente en el historial los archivos preparados junto con un mensaje descriptivo (-m).",
          en: "Records staged files permanently into history along with a descriptive message (-m).",
        },
        shortExample: 'git commit -m "Agrega saludo inicial"',
        commonMistake: {
          es: "Usar mensajes vagos como 'cambios' o 'final2' que luego no ayudan a entender qué pasó.",
          en: "Using vague messages like 'changes' or 'fix2' that give no clue later.",
        },
      },
      {
        id: "git_branch",
        symbol: "git branch",
        name: { es: "Crear rama (branch)", en: "Create branch" },
        purpose: {
          es: "Crea una línea paralela de trabajo para desarrollar una función sin tocar main.",
          en: "Creates a parallel line of work so you can build a feature without touching main.",
        },
        shortExample: "git branch feat-login\ngit switch feat-login",
        commonMistake: {
          es: "Crear la rama con git branch pero olvidar cambiarte a ella antes de seguir editando.",
          en: "Creating a branch with git branch and forgetting to switch to it before editing.",
        },
      },
      {
        id: "git_merge",
        symbol: "git merge",
        name: { es: "Unir ramas (merge)", en: "Merge branches" },
        purpose: {
          es: "Integra los commits de otra rama dentro de la rama en la que estás parado (normalmente main).",
          en: "Combines commits from another branch into the branch you are currently on (usually main).",
        },
        shortExample: "git switch main\ngit merge feat-login",
        commonMistake: {
          es: "Ejecutar merge estando parado en la rama equivocada (por ejemplo, fusionar feat-login dentro de sí misma).",
          en: "Running merge while standing on the wrong branch.",
        },
      },
    ],
    interactiveSnippet: {
      language: "bash",
      caption: {
        es: "Toca cada comando para ver qué hace y cuál es el error más frecuente.",
        en: "Tap each command to see what it does and the most common mistake.",
      },
      lines: [
        [
          { text: "cd mi-proyecto && ls", tokenId: "nav_cmds" },
        ],
        [
          { text: "python app.py", tokenId: "run_script" },
        ],
        [
          { text: "git status", tokenId: "git_status" },
        ],
        [
          { text: "git branch feat-saludo && git switch feat-saludo", tokenId: "git_branch" },
        ],
        [
          { text: "git add app.py", tokenId: "git_add" },
        ],
        [
          { text: 'git commit -m "Mejora saludo"', tokenId: "git_commit" },
        ],
        [
          { text: "git switch main && " },
          { text: "git merge feat-saludo", tokenId: "git_merge" },
        ],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador práctico: comando vs. respuesta esperada",
        en: "Practical comparator: command vs. expected output",
      },
      subtitle: {
        es: "Así se ven las respuestas reales en tu terminal cuando todo va bien.",
        en: "What real terminal responses look like when everything goes smoothly.",
      },
      items: [
        {
          id: "folders-and-run",
          label: { es: "Carpetas y script", en: "Folders & script" },
          statusBadge: "terminal",
          inputTitle: { es: "Comandos que escribes", en: "Commands you type" },
          inputCode: `pwd
cd mi-proyecto
ls
python app.py`,
          outputTitle: { es: "Respuesta esperada", en: "Expected output" },
          outputCode: `/home/ana
app.py  README.md
Hola desde mi primer script`,
          note: {
            es: "En Windows PowerShell también puedes usar cd, ls y pwd; si Python se instala como py, ejecuta py app.py.",
            en: "In Windows PowerShell cd, ls, and pwd work too; if Python is installed as py, run py app.py.",
          },
        },
        {
          id: "git-save-changes",
          label: { es: "status / add / commit", en: "status / add / commit" },
          statusBadge: "git",
          inputTitle: { es: "Flujo para guardar cambios", en: "Save changes workflow" },
          inputCode: `git status
git add app.py
git commit -m "Agrega saludo inicial"`,
          outputTitle: { es: "Respuesta esperada", en: "Expected output" },
          outputCode: `On branch main
Changes not staged for commit:
  modified: app.py

[main 3a1f9c2] Agrega saludo inicial
 1 file changed, 2 insertions(+)`,
          note: {
            es: "El código corto (3a1f9c2) es el identificador único de esa foto en tu historial.",
            en: "The short hash (3a1f9c2) is the unique ID of that snapshot in your history.",
          },
        },
        {
          id: "git-branch-merge",
          label: { es: "branch y merge", en: "branch & merge" },
          statusBadge: "git branch",
          inputTitle: { es: "Crear rama y fusionar", en: "Branch and merge" },
          inputCode: `git branch feat-saludo
git switch feat-saludo
# ... editas y haces commit ...
git switch main
git merge feat-saludo`,
          outputTitle: { es: "Respuesta esperada", en: "Expected output" },
          outputCode: `Switched to branch 'feat-saludo'
Switched to branch 'main'
Updating 3a1f9c2..7b4e2d1
Fast-forward
 app.py | 4 ++++`,
          note: {
            es: "Si dos ramas editaron la misma línea, Git avisará de un conflicto para que elijas cuál versión conservar.",
            en: "If both branches changed the same line, Git reports a conflict so you can choose which version to keep.",
          },
        },
      ],
    },
  },

  // 12. Cómo se conectan Frontend, Backend, APIs y bases de datos
  {
    id: "frontend-backend-api-db",
    order: 12,
    estimatedMinutes: 12,
    level: "pro_foundations",
    title: {
      es: "Frontend, Backend, APIs y bases de datos",
      en: "Frontend, Backend, APIs, and databases",
    },
    subtitle: {
      es: "El mapa completo de una app real: GET/POST, JSON, 200/404/500 y .env.",
      en: "The full map of a real app: GET/POST, JSON, 200/404/500, and .env.",
    },
    summary: {
      es: "Comprende cómo dialoga la pantalla con el servidor mediante APIs REST, respuestas JSON, códigos HTTP y secretos en .env.",
      en: "Understand how the UI talks to the server through REST APIs, JSON payloads, HTTP status codes, and .env secrets.",
    },
    plainExplanation: {
      es: [
        "Imagina un restaurante: el Frontend es el comedor que ves y tocas (botones, pantallas); el Backend es la cocina donde se aplican reglas y seguridad; la API es el mesero que lleva pedidos (GET para leer, POST para crear) en formato JSON; y la base de datos es la despensa donde los datos sobreviven aunque cierres la app.",
        "Cada respuesta trae un código numérico: 200 significa que todo salió bien, 404 que no existe lo que pediste y 500 que algo falló dentro del servidor. Las contraseñas y claves privadas nunca se escriben en el código ni se suben a Git: se guardan en variables de entorno (.env) solo en el Backend.",
      ],
      en: [
        "Picture a restaurant: the Frontend is the dining room you see and click; the Backend is the kitchen enforcing rules and security; the API is the waiter carrying orders (GET to read, POST to create) as JSON; and the database is the pantry where data stays saved even after you close the app.",
        "Every reply carries a status code: 200 means success, 404 means the requested item was not found, and 500 means something broke on the server. Passwords and secret keys never belong in source code or Git: keep them in environment variables (.env) on the Backend only.",
      ],
    },
    keyTakeaways: {
      es: [
        "Frontend pide datos; Backend valida permisos y reglas; la base de datos guarda la información.",
        "GET solicita datos; POST envía datos nuevos (normalmente en formato JSON).",
        "Códigos clave: 200 OK (éxito), 404 Not Found (no existe), 500 Server Error (fallo interno).",
        "Nunca subas archivos .env a Git ni expongas claves secretas en el navegador.",
      ],
      en: [
        "Frontend requests data; Backend validates rules and permissions; the database stores it.",
        "GET fetches data; POST sends new data (usually formatted as JSON).",
        "Key status codes: 200 OK (success), 404 Not Found (missing), 500 Server Error (internal failure).",
        "Never commit .env files to Git or expose secret keys in browser code.",
      ],
    },
    anatomyTokens: [
      {
        id: "http_get",
        symbol: "GET",
        name: { es: "Petición GET (leer)", en: "GET request (read)" },
        purpose: {
          es: "Solicita datos al servidor sin modificarlos (por ejemplo, listar cursos o abrir un perfil).",
          en: "Asks the server for data without changing it (for example, listing courses or opening a profile).",
        },
        shortExample: "GET /api/cursos",
        commonMistake: {
          es: "Enviar contraseñas o datos sensibles dentro de la URL de un GET (quedan visibles en historiales y logs).",
          en: "Putting passwords or sensitive data in a GET URL (they get logged in browser and server history).",
        },
      },
      {
        id: "http_post",
        symbol: "POST",
        name: { es: "Petición POST (crear/enviar)", en: "POST request (create/send)" },
        purpose: {
          es: "Envía información nueva al Backend (como un formulario o un registro) en el cuerpo de la petición.",
          en: "Sends new information to the Backend (such as a form or new record) inside the request body.",
        },
        shortExample: 'POST /api/cursos\n{"titulo": "Python desde cero"}',
        commonMistake: {
          es: "Olvidar la cabecera Content-Type: application/json cuando el cuerpo es JSON.",
          en: "Forgetting the Content-Type: application/json header when sending a JSON body.",
        },
      },
      {
        id: "json_body",
        symbol: "JSON",
        name: { es: "Formato JSON", en: "JSON format" },
        purpose: {
          es: "Es el formato de texto universal que usan Frontend y Backend para intercambiar objetos y listas.",
          en: "The universal text format Frontend and Backend use to exchange objects and lists.",
        },
        shortExample: '{\n  "id": 1,\n  "titulo": "Python"\n}',
        commonMistake: {
          es: "Usar comillas simples o dejar una coma sobrante al final del último campo (JSON estricto lo rechaza).",
          en: "Using single quotes or leaving a trailing comma after the last field (strict JSON rejects both).",
        },
      },
      {
        id: "status_200",
        symbol: "200 OK",
        name: { es: "Código 200 (éxito)", en: "Status 200 (OK)" },
        purpose: {
          es: "Indica que el servidor recibió, entendió y respondió correctamente a la petición.",
          en: "Confirms the server received, understood, and answered the request successfully.",
        },
        shortExample: "HTTP/1.1 200 OK",
        commonMistake: {
          es: "Asumir que todo está bien solo por recibir 200 sin validar los datos del JSON devuelto.",
          en: "Assuming everything is valid on 200 without checking the returned JSON shape.",
        },
      },
      {
        id: "status_404",
        symbol: "404",
        name: { es: "Código 404 (no encontrado)", en: "Status 404 (Not Found)" },
        purpose: {
          es: "La ruta o el recurso pedido no existe en el servidor (suele ser una URL mal escrita o un ID inexistente).",
          en: "The requested path or resource does not exist on the server (often a typo or missing ID).",
        },
        shortExample: "GET /api/cursos/999 -> 404 Not Found",
        commonMistake: {
          es: "Buscar el fallo en la base de datos antes de revisar si escribiste mal la URL de la API.",
          en: "Blaming the database before checking for a typo in the API URL.",
        },
      },
      {
        id: "status_500",
        symbol: "500",
        name: { es: "Código 500 (error interno)", en: "Status 500 (Server Error)" },
        purpose: {
          es: "El Backend tuvo un error inesperado al procesar la petición (bug en el servidor o fallo de base de datos).",
          en: "The Backend hit an unexpected failure while handling the request (server bug or DB outage).",
        },
        shortExample: "HTTP/1.1 500 Internal Server Error",
        commonMistake: {
          es: "Intentar arreglar un 500 cambiando solo el botón del Frontend en lugar de leer los logs del Backend.",
          en: "Trying to fix a 500 by tweaking only Frontend code instead of reading Backend logs.",
        },
      },
      {
        id: "env_vars",
        symbol: ".env",
        name: { es: "Variables de entorno (.env)", en: "Environment variables (.env)" },
        purpose: {
          es: "Guardan claves secretas y direcciones de la base de datos fuera del código fuente.",
          en: "Store secret keys and database URLs outside your source code.",
        },
        shortExample: "DATABASE_URL=postgres://...\nAPI_KEY=sk-...",
        commonMistake: {
          es: "Subir el archivo .env a GitHub en lugar de incluirlo en .gitignore y usar un .env.example sin secretos.",
          en: "Committing .env to GitHub instead of listing it in .gitignore and sharing a blank .env.example.",
        },
      },
    ],
    interactiveSnippet: {
      language: "http",
      caption: {
        es: "Toca GET, POST, JSON, 200, 404, 500 y .env para ver cómo encajan en una app real.",
        en: "Tap GET, POST, JSON, 200, 404, 500, and .env to see how they fit in a real app.",
      },
      lines: [
        [
          { text: "GET", tokenId: "http_get" },
          { text: " /api/cursos  ->  " },
          { text: "200 OK", tokenId: "status_200" },
        ],
        [
          { text: "POST", tokenId: "http_post" },
          { text: " /api/cursos  " },
          { text: '{"titulo": "Python"}', tokenId: "json_body" },
        ],
        [
          { text: "GET", tokenId: "http_get" },
          { text: " /api/cursos/999  ->  " },
          { text: "404 Not Found", tokenId: "status_404" },
        ],
        [
          { text: "# Si falla el servidor  ->  " },
          { text: "500 Internal Server Error", tokenId: "status_500" },
        ],
        [
          { text: "# Secretos solo en Backend: " },
          { text: ".env (DATABASE_URL, API_KEY)", tokenId: "env_vars" },
        ],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador práctico: petición / config vs. respuesta esperada",
        en: "Practical comparator: request / config vs. expected response",
      },
      subtitle: {
        es: "Contrasta lo que envía el Frontend con lo que responde el Backend.",
        en: "Compare what the Frontend sends against what the Backend returns.",
      },
      items: [
        {
          id: "get-200",
          label: { es: "GET · 200 OK", en: "GET · 200 OK" },
          statusBadge: "200 OK",
          inputTitle: { es: "Petición del Frontend", en: "Frontend request" },
          inputCode: `GET /api/cursos HTTP/1.1
Accept: application/json`,
          outputTitle: { es: "Respuesta del Backend (JSON)", en: "Backend response (JSON)" },
          outputCode: `HTTP/1.1 200 OK
Content-Type: application/json

[
  { "id": 1, "titulo": "Python desde cero" },
  { "id": 2, "titulo": "Web con JavaScript" }
]`,
          note: {
            es: "El Backend consultó la base de datos y devolvió una lista en JSON con código 200.",
            en: "The Backend queried the database and returned a JSON array with status 200.",
          },
        },
        {
          id: "post-json",
          label: { es: "POST + JSON", en: "POST + JSON" },
          statusBadge: "201 Created",
          inputTitle: { es: "Petición con cuerpo JSON", en: "Request with JSON body" },
          inputCode: `POST /api/cursos HTTP/1.1
Content-Type: application/json

{
  "titulo": "Rust básico"
}`,
          outputTitle: { es: "Respuesta tras guardar en BD", en: "Response after DB save" },
          outputCode: `HTTP/1.1 201 Created
Content-Type: application/json

{
  "id": 3,
  "titulo": "Rust básico"
}`,
          note: {
            es: "201 es primo cercano de 200: indica éxito y además que se creó un registro nuevo en la base de datos.",
            en: "201 is in the 200 success family: it confirms a brand-new record was created in the database.",
          },
        },
        {
          id: "errors-404-500",
          label: { es: "404 vs 500", en: "404 vs 500" },
          statusBadge: "404 / 500",
          inputTitle: { es: "Peticiones con problema", en: "Problematic requests" },
          inputCode: `# Caso A: ID que no existe
GET /api/cursos/999

# Caso B: fallo interno al consultar la BD
GET /api/cursos`,
          outputTitle: { es: "Respuestas esperadas", en: "Expected responses" },
          outputCode: `# Caso A (culpa de la URL o recurso faltante)
HTTP/1.1 404 Not Found
{ "error": "Curso no encontrado" }

# Caso B (fallo dentro del servidor)
HTTP/1.1 500 Internal Server Error
{ "error": "Error interno del servidor" }`,
          note: {
            es: "Los códigos 4xx suelen indicar un problema en la petición; los 5xx indican que el servidor necesita revisión en sus logs.",
            en: "4xx codes usually point to the request itself; 5xx codes mean the server needs log inspection.",
          },
        },
        {
          id: "env-config",
          label: { es: "Variables .env", en: ".env variables" },
          statusBadge: ".env",
          inputTitle: { es: "Archivo .env (ignorado por Git)", en: ".env file (ignored by Git)" },
          inputCode: `# .env (NUNCA subir a Git)
DATABASE_URL=postgres://usuario:clave@localhost:5432/app
API_KEY=clave_secreta_de_ejemplo`,
          outputTitle: { es: "Uso seguro en el Backend", en: "Safe Backend usage" },
          outputCode: `# Python (Backend)
import os
db_url = os.environ["DATABASE_URL"]

// Node.js (Backend)
const apiKey = process.env.API_KEY;`,
          note: {
            es: "Añade .env a tu archivo .gitignore desde el primer día para evitar filtrar contraseñas en un repositorio.",
            en: "Add .env to your .gitignore on day one so passwords are never leaked into a repository.",
          },
        },
      ],
    },
  },
] as const;

// ---------------------------------------------------------------------------
// Validated Export & Lookup Helpers
// ---------------------------------------------------------------------------

export const FUNDAMENTALS_GUIDE: readonly FundamentalsModule[] =
  FundamentalsGuideSchema.parse(RAW_FUNDAMENTALS_GUIDE);

export function getAllFundamentalsModules(): readonly FundamentalsModule[] {
  return FUNDAMENTALS_GUIDE;
}

export function getFundamentalsModuleById(
  id: string,
): FundamentalsModule | undefined {
  return FUNDAMENTALS_GUIDE.find((mod) => mod.id === id);
}

export function getFundamentalsSandboxPreset(
  moduleId: string,
  languageId: string,
): {
  module: FundamentalsModule;
  language: FundamentalsSandboxLang;
  code: string;
  stdin: string;
} | null {
  if (languageId !== "python" && languageId !== "javascript") {
    return null;
  }
  const mod = getFundamentalsModuleById(moduleId);
  if (!mod?.sandboxPresets) {
    return null;
  }
  const preset = mod.sandboxPresets[languageId];
  return {
    module: mod,
    language: languageId,
    code: preset.code,
    stdin: preset.stdin,
  };
}
