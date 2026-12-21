import type { FundamentalsModule } from "./fundamentals-types";

// ---------------------------------------------------------------------------
// Bloque 8 — Código real del día a día (órdenes 21..29)
// Enfocado en práctica cotidiana, complementando sin repetir los módulos 7, 12 y 17
// ---------------------------------------------------------------------------

export const BLOCK_8_MODULES: readonly FundamentalsModule[] = [
  // 21. Pensar antes de teclear: pasos y pseudocódigo
  {
    id: "think-before-coding-pseudocode",
    order: 21,
    block: 8,
    estimatedMinutes: 8,
    level: "practical",
    title: {
      es: "Pensar antes de teclear: pasos y pseudocódigo",
      en: "Think before typing: steps and pseudocode",
    },
    subtitle: {
      es: "Divide un problema real en Entrada, Reglas, Casos límite y Salida antes de abrir el editor.",
      en: "Break a real problem into Input, Rules, Edge Cases, and Output before opening the editor.",
    },
    summary: {
      es: "Aprende a escribir pseudocódigo en español cotidiano para planear el envío, descuento y casos borde de un pedido antes de traducirlo a Python, JavaScript o Rust.",
      en: "Learn to write plain-language pseudocode to plan shipping, discounts, and edge cases before translating to Python, JavaScript, or Rust.",
    },
    plainExplanation: {
      es: [
        "El error más común al empezar es escribir código de inmediato y quedarse en blanco frente a la pantalla. El pseudocódigo es como un borrador en servilleta: anotas los pasos en español sencillo, sin preocuparte todavía por comillas, llaves ni puntos y comas.",
        "Una plantilla que funciona para casi cualquier tarea real tiene cuatro partes: Entrada (qué datos llegan), Reglas (qué cálculos o decisiones se aplican), Casos límite (qué pasa si el monto es 0 o negativo) y Salida (qué resultado entregas). Cuando esos 4 pasos están claros, traducirlos a código es casi mecánico.",
      ],
      en: [
        "The most common beginner trap is typing code immediately and freezing at a blank screen. Pseudocode is like sketching on a napkin: you write the steps in plain language without worrying about quotes, braces, or semicolons yet.",
        "A four-part checklist works for almost any real task: Input (what arrives), Rules (what math or decisions run), Edge Cases (what if the total is 0 or negative?), and Output (what you return). Once those four pieces are clear, writing the code feels straightforward.",
      ],
    },
    keyTakeaways: {
      es: [
        "Si no puedes explicar los pasos en 5 frases sencillas, todavía es pronto para teclear código.",
        "Pregunta siempre por los casos límite: ¿qué ocurre con 0, negativos o un campo vacío?",
        "Un buen pseudocódigo sirve igual para Python, JavaScript o Rust.",
      ],
      en: [
        "If you cannot explain the steps in 5 plain sentences, it is too early to type code.",
        "Always check edge cases: what happens with 0, negative numbers, or blank inputs?",
        "Clear pseudocode translates cleanly to Python, JavaScript, or Rust.",
      ],
    },
    anatomyTokens: [
      {
        id: "pseudo_input",
        symbol: "ENTRADA",
        name: { es: "Datos que llegan", en: "Input data" },
        purpose: {
          es: "Define qué información necesitas recibir para empezar (subtotal, si tiene cupón, etc.).",
          en: "Names what values you must receive before starting (subtotal, coupon flag, etc.).",
        },
        shortExample: "ENTRADA: subtotal, tieneCupon",
        commonMistake: {
          es: "Asumir datos que nadie le pasa a la función o no anotar qué tipo tienen.",
          en: "Assuming data nobody passes in or forgetting what type it has.",
        },
      },
      {
        id: "pseudo_edge",
        symbol: "SI subtotal <= 0",
        name: { es: "Caso límite primero", en: "Edge case first" },
        purpose: {
          es: "Manejar entradas raras al inicio evita descuentos absurdos o cobros negativos.",
          en: "Handling weird inputs upfront prevents negative totals or nonsensical discounts.",
        },
        shortExample: "SI subtotal <= 0 -> DEVOLVER 0",
        commonMistake: {
          es: "Pensar solo en el 'camino feliz' y olvidarse de carritos vacíos o cantidades en cero.",
          en: "Designing only for the happy path and forgetting empty carts or zero values.",
        },
      },
      {
        id: "pseudo_rule",
        symbol: "CALCULAR",
        name: { es: "Regla de negocio", en: "Business rule" },
        purpose: {
          es: "Describe en orden claro el envío, los descuentos y cómo se combinan.",
          en: "Spells out shipping, discounts, and the exact order they apply.",
        },
        shortExample: "SI subtotal >= 100 -> envio = 0\nSI NO -> envio = 15",
        commonMistake: {
          es: "Aplicar el descuento después del envío cuando la regla pedía aplicarlo antes.",
          en: "Applying a discount after shipping when the rule required it before.",
        },
      },
      {
        id: "pseudo_output",
        symbol: "DEVOLVER",
        name: { es: "Salida clara", en: "Clear output" },
        purpose: {
          es: "Cierra el algoritmo diciendo exactamente qué resultado final entregas.",
          en: "Closes the plan by stating the exact final value returned.",
        },
        shortExample: "DEVOLVER totalFinal",
        commonMistake: {
          es: "Imprimir el resultado en consola cuando otra parte del programa necesitaba recibirlo.",
          en: "Printing the result to the console when another part of the app needed it returned.",
        },
      },
    ],
    interactiveSnippet: {
      language: "javascript",
      caption: {
        es: "Borrador en pseudocódigo antes de escribir una sola línea real.",
        en: "A plain-language pseudocode draft before writing real code.",
      },
      lines: [
        [{ text: "ENTRADA: subtotal, tieneCupon", tokenId: "pseudo_input" }],
        [{ text: "SI subtotal <= 0 -> DEVOLVER 0", tokenId: "pseudo_edge" }],
        [{ text: "CALCULAR envio (gratis desde 100, si no 15)", tokenId: "pseudo_rule" }],
        [{ text: "SI tieneCupon -> restar 10% al subtotal", tokenId: "pseudo_rule" }],
        [{ text: "DEVOLVER subtotalConDescuento + envio", tokenId: "pseudo_output" }],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `def calcular_total(subtotal, tiene_cupon):
    if subtotal <= 0:
        return 0
    envio = 0 if subtotal >= 100 else 15
    con_descuento = subtotal * 0.9 if tiene_cupon else subtotal
    return round(con_descuento + envio, 2)

print(calcular_total(120, True))`,
        note: {
          es: "Cada línea de Python refleja casi palabra por palabra el pseudocódigo.",
          en: "Each Python line mirrors the pseudocode nearly word for word.",
        },
      },
      javascript: {
        code: `function calcularTotal(subtotal, tieneCupon) {
  if (subtotal <= 0) return 0;
  const envio = subtotal >= 100 ? 0 : 15;
  const conDescuento = tieneCupon ? subtotal * 0.9 : subtotal;
  return Number((conDescuento + envio).toFixed(2));
}

console.log(calcularTotal(120, true));`,
        note: {
          es: "Ordena primero el caso límite (subtotal <= 0) con un return temprano.",
          en: "Put the edge case (subtotal <= 0) first with an early return.",
        },
      },
      rust: {
        code: `fn calcular_total(subtotal: f64, tiene_cupon: bool) -> f64 {
    if subtotal <= 0.0 {
        return 0.0;
    }
    let envio = if subtotal >= 100.0 { 0.0 } else { 15.0 };
    let con_descuento = if tiene_cupon { subtotal * 0.9 } else { subtotal };
    ((con_descuento + envio) * 100.0).round() / 100.0
}

fn main() {
    println!("{}", calcular_total(120.0, true));
}`,
        note: {
          es: "Al planear los tipos y reglas primero, Rust compila limpio desde el primer intento.",
          en: "Planning inputs and rules upfront helps Rust compile cleanly on the first try.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Bloque 8 · Pensar antes de teclear (pseudocódigo)
def calcular_total(subtotal, tiene_cupon):
    if subtotal <= 0:
        return 0
    envio = 0 if subtotal >= 100 else 15
    con_descuento = subtotal * 0.9 if tiene_cupon else subtotal
    return round(con_descuento + envio, 2)

print("Carrito vacío:", calcular_total(0, True))
print("Pedido $80 sin cupón:", calcular_total(80, False))
print("Pedido $120 con cupón:", calcular_total(120, True))
`,
        stdin: "",
      },
      javascript: {
        code: `// Bloque 8 · Pensar antes de teclear (pseudocódigo)
function calcularTotal(subtotal, tieneCupon) {
  if (subtotal <= 0) return 0;
  const envio = subtotal >= 100 ? 0 : 15;
  const conDescuento = tieneCupon ? subtotal * 0.9 : subtotal;
  return Number((conDescuento + envio).toFixed(2));
}

console.log("Carrito vacío:", calcularTotal(0, true));
console.log("Pedido $80 sin cupón:", calcularTotal(80, false));
console.log("Pedido $120 con cupón:", calcularTotal(120, true));
`,
        stdin: "",
      },
    },
    relatedModules: [
      {
        moduleId: "decisions-conditionals",
        reason: {
          es: "Repasa if / else si quieres practicar cómo escribir las reglas en código.",
          en: "Revisit if / else to practice translating rules into branches.",
        },
      },
      {
        moduleId: "project-folder-map",
        reason: {
          es: "Combina el mapa de carpetas con el pseudocódigo para planear funciones antes de construir.",
          en: "Pair your folder map with pseudocode to plan features before coding.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "En el ejemplo del pedido, ¿qué parte conviene escribir primero en tu pseudocódigo para evitar cobros raros?",
        en: "In the order example, what should you check first in pseudocode to prevent weird charges?",
      },
      options: [
        { es: "El caso límite: si subtotal es 0 o negativo, devolver 0.", en: "The edge case: if subtotal is 0 or negative, return 0." },
        { es: "El color del botón de pago.", en: "The checkout button color." },
        { es: "Agregar una librería externa antes de saber las reglas.", en: "Installing an external package before defining the rules." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Exacto: validar el caso límite al inicio (salida temprana) deja las reglas principales limpias y evita errores inesperados.",
        en: "Spot on: checking edge cases upfront (early return) keeps the main rules clean and prevents unexpected bugs.",
      },
    },
  },

  // 22. Cómo leer código ajeno y nombrar cosas con claridad
  {
    id: "reading-code-and-clear-naming",
    order: 22,
    block: 8,
    estimatedMinutes: 8,
    level: "practical",
    title: {
      es: "Cómo leer código ajeno y nombrar cosas con claridad",
      en: "Reading other people's code and naming clearly",
    },
    subtitle: {
      es: "El código se lee diez veces más de lo que se escribe: dale nombres que se expliquen solos.",
      en: "Code is read ten times more than it is written: choose names that explain themselves.",
    },
    summary: {
      es: "Descubre un método tranquilo para leer archivos que no escribiste y aplica reglas sencillas para nombrar variables, booleanos y funciones con intención clara.",
      en: "Learn a calm routine to read unfamiliar files and apply simple habits for naming variables, booleans, and functions clearly.",
    },
    plainExplanation: {
      es: [
        "Cuando abres el proyecto de otra persona (o el tuyo de hace tres meses), no lo leas como una novela línea por línea. Primero mira los nombres de las funciones, qué datos entran y qué devuelven; así armas el mapa general antes de bajar al detalle.",
        "En cuanto a nombres, piensa en etiquetas de cocina: un frasco que dice 'x2' obliga a abrirlo y probarlo, mientras que 'precioConIva' te ahorra dudas en medio segundo. Además, los comentarios sirven para explicar el POR QUÉ de una decisión rara (ej. un tope legal), no para repetir lo que ya se ve en la línea.",
      ],
      en: [
        "When opening someone else's project (or yours from three months ago), do not read it line by line like a novel. Start with function names, inputs, and return values to build a mental map before diving into details.",
        "Think of names like kitchen labels: a jar labeled 'x2' forces you to open and taste it, while 'priceWithTax' tells you everything instantly. Use comments to explain WHY a quirky rule exists (like a tax cap), not to repeat what the line already says.",
      ],
    },
    keyTakeaways: {
      es: [
        "Lee código ajeno de afuera hacia adentro: nombre de función → entrada → salida → detalle.",
        "Usa verbos para funciones (calcularDescuento) y prefijos de pregunta para booleanos (esAdmin, tieneCupo).",
        "Respeta la convención del lenguaje: camelCase en JS y snake_case en Python/Rust.",
      ],
      en: [
        "Read unfamiliar code outside-in: function name → inputs → outputs → details.",
        "Use verbs for functions (calculateDiscount) and question prefixes for booleans (isAdmin, hasSeats).",
        "Match language conventions: camelCase in JS, snake_case in Python/Rust.",
      ],
    },
    anatomyTokens: [
      {
        id: "verb_fn",
        symbol: "calcularPrecioFinal",
        name: { es: "Verbo de acción", en: "Action verb" },
        purpose: {
          es: "Indica qué hace la función con solo leer la firma, sin entrar a su cuerpo.",
          en: "Reveals what the function does just from its header.",
        },
        shortExample: "function calcularPrecioFinal(precioBase, iva)",
        commonMistake: {
          es: "Llamar a una función 'proceso()' o 'hacer()', que no dicen nada de su trabajo.",
          en: "Naming a function 'process()' or 'doStuff()', which reveals nothing.",
        },
      },
      {
        id: "bool_prefix",
        symbol: "esSocioActivo",
        name: { es: "Prefijo booleano", en: "Boolean prefix" },
        purpose: {
          es: "Empezar con es/tiene/puede (is/has/can) deja claro que el dato es verdadero o falso.",
          en: "Starting with is/has/can signals immediately that the value is true or false.",
        },
        shortExample: "const esSocioActivo = true;",
        commonMistake: {
          es: "Llamarlo 'socio' (¿es un objeto usuario o un verdadero/falso?).",
          en: "Calling it 'member' (is it a user object or a boolean flag?).",
        },
      },
      {
        id: "named_const",
        symbol: "DESCUENTO_SOCIO",
        name: { es: "Constante con nombre", en: "Named constant" },
        purpose: {
          es: "Reemplaza 'números mágicos' (0.15) por un nombre que explica de dónde salió la cifra.",
          en: "Replaces magic numbers (0.15) with a label explaining what the number means.",
        },
        shortExample: "const DESCUENTO_SOCIO = 0.15;",
        commonMistake: {
          es: "Dejar 0.15 suelto en cinco archivos distintos sin explicar qué porcentaje es.",
          en: "Scattering raw 0.15 literals across five files with no explanation.",
        },
      },
      {
        id: "why_comment",
        symbol: "// Regla 2026:",
        name: { es: "Comentario del porqué", en: "Why-comment" },
        purpose: {
          es: "Anota el motivo comercial o técnico que el código por sí solo no puede contar.",
          en: "Records the business or technical reason that code alone cannot show.",
        },
        shortExample: "// El tope legal impide descontar más de $50",
        commonMistake: {
          es: "Escribir '// suma 1 a i' al lado de i = i + 1.",
          en: "Writing '// adds 1 to i' next to i = i + 1.",
        },
      },
    ],
    interactiveSnippet: {
      language: "javascript",
      caption: {
        es: "Toca cada pieza para ver cómo pasa de código confuso a código que se lee solo.",
        en: "Tap each piece to see how vague code becomes self-explanatory.",
      },
      lines: [
        [{ text: "const " }, { text: "DESCUENTO_SOCIO", tokenId: "named_const" }, { text: " = 0.15;" }],
        [{ text: "function " }, { text: "calcularPrecioFinal", tokenId: "verb_fn" }, { text: "(precioBase, " }, { text: "esSocioActivo", tokenId: "bool_prefix" }, { text: ") {" }],
        [{ text: "  " }, { text: "// Regla 2026: solo socios activos reciben 15%", tokenId: "why_comment" }],
        [{ text: "  const descuento = esSocioActivo ? precioBase * DESCUENTO_SOCIO : 0;" }],
        [{ text: "  return precioBase - descuento;" }],
        [{ text: "}" }],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `DESCUENTO_SOCIO = 0.15  # Política vigente 2026

def calcular_precio_final(precio_base, es_socio_activo):
    descuento = precio_base * DESCUENTO_SOCIO if es_socio_activo else 0
    return precio_base - descuento

print(calcular_precio_final(200, True))`,
        note: {
          es: "En Python la convención es snake_case para variables y funciones, y MAYÚSCULAS para constantes.",
          en: "Python uses snake_case for variables/functions and UPPER_CASE for constants.",
        },
      },
      javascript: {
        code: `const DESCUENTO_SOCIO = 0.15; // Política vigente 2026

function calcularPrecioFinal(precioBase, esSocioActivo) {
  const descuento = esSocioActivo ? precioBase * DESCUENTO_SOCIO : 0;
  return precioBase - descuento;
}

console.log(calcularPrecioFinal(200, true));`,
        note: {
          es: "En JavaScript se usa camelCase en variables/funciones y nombres claros con verbos.",
          en: "JavaScript uses camelCase for variables/functions and clear verb-based names.",
        },
      },
      rust: {
        code: `const DESCUENTO_SOCIO: f64 = 0.15;

fn calcular_precio_final(precio_base: f64, es_socio_activo: bool) -> f64 {
    let descuento = if es_socio_activo { precio_base * DESCUENTO_SOCIO } else { 0.0 };
    precio_base - descuento
}

fn main() {
    println!("{}", calcular_precio_final(200.0, true));
}`,
        note: {
          es: "En Rust los tipos explícitos (f64, bool) hacen todavía más fácil leer código ajeno.",
          en: "In Rust explicit types (f64, bool) make unfamiliar code even faster to scan.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Bloque 8 · Nombres claros vs nombres crípticos
# Versión difícil de leer:
def f(p, a):
    return p - (p * 0.15 if a else 0)

# Versión clara (mismo resultado, cero dudas):
DESCUENTO_SOCIO = 0.15

def calcular_precio_final(precio_base, es_socio_activo):
    descuento = precio_base * DESCUENTO_SOCIO if es_socio_activo else 0
    return precio_base - descuento

print("Críptica:", f(200, True))
print("Clara:", calcular_precio_final(200, True))
`,
        stdin: "",
      },
      javascript: {
        code: `// Bloque 8 · Nombres claros vs nombres crípticos
const f = (p, a) => p - (a ? p * 0.15 : 0);

const DESCUENTO_SOCIO = 0.15;
function calcularPrecioFinal(precioBase, esSocioActivo) {
  const descuento = esSocioActivo ? precioBase * DESCUENTO_SOCIO : 0;
  return precioBase - descuento;
}

console.log("Críptica:", f(200, true));
console.log("Clara:", calcularPrecioFinal(200, true));
`,
        stdin: "",
      },
    },
    relatedModules: [
      {
        moduleId: "variables-types",
        reason: {
          es: "Repasa las reglas básicas de variables y tipos.",
          en: "Review the basics of variables and types.",
        },
      },
      {
        moduleId: "functions-scope",
        reason: {
          es: "Profundiza en cómo las funciones reciben parámetros y devuelven resultados.",
          en: "Dive deeper into function parameters and return values.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "¿Cuál de estos nombres deja más claro qué contiene una variable booleana (true/false)?",
        en: "Which variable name makes it clearest that the value is a boolean (true/false)?",
      },
      options: [
        { es: "tieneEnvioGratis", en: "hasFreeShipping" },
        { es: "env", en: "env" },
        { es: "dato2", en: "data2" },
      ],
      correctIndex: 0,
      explanation: {
        es: "Correcto: los prefijos 'es', 'tiene' o 'puede' (is/has/can) comunican al instante que la variable responde sí o no.",
        en: "Correct: prefixes like is/has/can tell any reader immediately that the value is a yes/no flag.",
      },
    },
  },

  // 23. Comparaciones tramposas (=, ==, ===) y conversión de tipos
  {
    id: "tricky-comparisons-type-coercion",
    order: 23,
    block: 8,
    estimatedMinutes: 9,
    level: "practical",
    title: {
      es: "Comparaciones tramposas (=, ==, ===) y conversión de tipos",
      en: "Tricky comparisons (=, ==, ===) and type coercion",
    },
    subtitle: {
      es: "Por qué 0 == \"\" da true en JS, la rareza de NaN y cómo convertir tipos sin adivinar.",
      en: "Why 0 == \"\" is true in JS, the NaN quirk, and how to convert types explicitly.",
    },
    summary: {
      es: "Complementa los operadores básicos y las trampas de datos entendiendo la coerción implícita de ==, el valor NaN y las reglas de truthy/falsy en condiciones.",
      en: "Build on operators and data traps by mastering implicit == coercion, NaN checks, and truthy/falsy pitfalls.",
    },
    plainExplanation: {
      es: [
        "En los módulos anteriores viste que = asigna y \"5\" + \"5\" pega texto. La trampa más sutil llega con la coerción implícita: cuando usas doble igual (==) en JavaScript, el lenguaje intenta 'adivinar' y convierte los tipos en secreto. Por eso 0 == \"\" da true y false == \"0\" también da true.",
        "La regla de oro en JavaScript es usar siempre triple igual (=== y !==) para exigir mismo valor y mismo tipo. Además, presta atención a dos curiosidades: NaN ('Not a Number') nunca es igual ni a sí mismo (usa Number.isNaN()), y en un if valores como 0 o \"\" se comportan como falsos (falsy), así que revisa si 0 es un dato válido antes de escribir if (cantidad).",
      ],
      en: [
        "Earlier modules covered = assignment and \"5\" + \"5\" string gluing. The sneakier trap is implicit coercion: JavaScript's loose == silently converts types behind your back, which is why 0 == \"\" and false == \"0\" both evaluate to true.",
        "The golden rule in JavaScript is to use strict equality (=== and !==) so both value and type must match. Watch two more quirks: NaN ('Not a Number') is never equal to itself (use Number.isNaN()), and inside an if statement values like 0 or \"\" act falsy—so check carefully when 0 is a valid number.",
      ],
    },
    keyTakeaways: {
      es: [
        "En JS usa === y !== siempre; reserva == para casos raros muy conscientes.",
        "Convierte tú mismo con Number(), parseInt(texto, 10) o int() / float() en Python.",
        "Para comprobar un cálculo numérico fallido usa Number.isNaN(valor), nunca valor === NaN.",
      ],
      en: [
        "Always prefer === and !== in JS to skip silent type conversions.",
        "Convert explicitly with Number(), parseInt(text, 10), or Python's int()/float().",
        "Check failed math with Number.isNaN(value), never value === NaN.",
      ],
    },
    anatomyTokens: [
      {
        id: "strict_eq",
        symbol: "===",
        name: { es: "Igualdad estricta", en: "Strict equality" },
        purpose: {
          es: "Compara valor Y tipo sin convertir nada a escondidas.",
          en: "Checks both value AND type with zero silent conversions.",
        },
        shortExample: '"5" === 5  // false\n5 === 5    // true',
        commonMistake: {
          es: "Usar == en JS y sorprenderse cuando 0 == \"\" devuelve true.",
          en: "Using == in JS and being surprised that 0 == \"\" returns true.",
        },
      },
      {
        id: "loose_eq",
        symbol: "==",
        name: { es: "Igualdad con coerción", en: "Loose equality" },
        purpose: {
          es: "En JS intenta convertir los dos lados al mismo tipo antes de comparar; en Python ya es estricta entre int y str.",
          en: "In JS it converts sides to match before comparing; in Python int vs str is already False.",
        },
        shortExample: 'false == "0"  // true en JS (!)\nFalse == "0"  # False en Python',
        commonMistake: {
          es: "Creer que == funciona igual en JavaScript que en Python.",
          en: "Assuming == behaves identically in JavaScript and Python.",
        },
      },
      {
        id: "nan_check",
        symbol: "Number.isNaN()",
        name: { es: "Detector de NaN", en: "NaN checker" },
        purpose: {
          es: "Detecta cuando una conversión falló (ej. Number('hola')), porque NaN === NaN siempre da false.",
          en: "Detects failed number parsing (e.g. Number('hello')), since NaN === NaN is always false.",
        },
        shortExample: 'Number.isNaN(Number("abc"))  // true',
        commonMistake: {
          es: "Escribir if (x === NaN), una condición que jamás se cumple.",
          en: "Writing if (x === NaN), a condition that can never be true.",
        },
      },
      {
        id: "explicit_cast",
        symbol: "Number() / int()",
        name: { es: "Conversión explícita", en: "Explicit conversion" },
        purpose: {
          es: "Deja por escrito tu intención de transformar texto en número antes de comparar o sumar.",
          en: "Makes your intent unmistakable by turning text into a number before comparing or adding.",
        },
        shortExample: 'const edad = Number("25"); // 25',
        commonMistake: {
          es: "Llamar parseInt('08') sin la base 10 o olvidar validar si resultó NaN.",
          en: "Skipping the radix 10 in parseInt or forgetting to check for NaN.",
        },
      },
    ],
    interactiveSnippet: {
      language: "javascript",
      caption: {
        es: "Toca cada operador para comparar coerción silenciosa frente a validación segura.",
        en: "Tap each operator to compare silent coercion against safe validation.",
      },
      lines: [
        [{ text: '0 ' }, { text: "==", tokenId: "loose_eq" }, { text: ' ""          // true (trampa en JS)' }],
        [{ text: '0 ' }, { text: "===", tokenId: "strict_eq" }, { text: ' ""         // false (exacto)' }],
        [{ text: "const n = " }, { text: 'Number("abc")', tokenId: "explicit_cast" }, { text: "; // NaN" }],
        [{ text: "if (" }, { text: "Number.isNaN", tokenId: "nan_check" }, { text: "(n)) console.log('No es número');" }],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `print("0 == '':", 0 == "")        # False
print("'5' == 5:", "5" == 5)      # False
print("int('5') == 5:", int("5") == 5)  # True`,
        note: {
          es: "En Python no existe === porque == ya no convierte texto a número en secreto.",
          en: "Python does not need === because == refuses to coerce strings into numbers.",
        },
      },
      javascript: {
        code: `console.log("0 == '':", 0 == "");       // true (coerción)
console.log("0 === '':", 0 === "");     // false (estricto)
console.log("NaN === NaN:", NaN === NaN); // false
console.log("isNaN:", Number.isNaN(Number("abc"))); // true`,
        note: {
          es: "Usa siempre === en JavaScript y valida con Number.isNaN() tras convertir texto de formularios.",
          en: "Always use === in JS and check Number.isNaN() after converting form text.",
        },
      },
      rust: {
        code: `fn main() {
    let n: Result<i32, _> = "5".parse();
    let invalido: Result<i32, _> = "abc".parse();
    println!("ok={:?}, err={:?}", n == Ok(5), invalido.is_err());
}`,
        note: {
          es: "Rust ni siquiera te deja comparar un número con texto; exige parsear primero a Result.",
          en: "Rust won't even compile a number-vs-text comparison; you must parse explicitly first.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Bloque 8 · Comparaciones estrictas y conversión segura
print("0 == '':", 0 == "")
print("'5' == 5:", "5" == 5)
print("int('5') == 5:", int("5") == 5)

texto = "42"
print("Convertido:", int(texto) + 8)
`,
        stdin: "",
      },
      javascript: {
        code: `// Bloque 8 · Comparaciones (=, ==, ===) y coerción
console.log('0 == "":', 0 == "");
console.log('0 === "":', 0 === "");
console.log('false == "0":', false == "0");
console.log("NaN === NaN:", NaN === NaN);

const valor = Number("abc");
console.log("¿Es NaN?:", Number.isNaN(valor));
console.log("Conversión explícita:", Number("42") + 8);
`,
        stdin: "",
      },
    },
    interactiveLab: "coercion_lab",
    relatedModules: [
      {
        moduleId: "operators-logic",
        reason: {
          es: "Revisa los operadores lógicos &&, || y ! para combinar comparaciones.",
          en: "Revisit logical operators &&, ||, and ! for combining checks.",
        },
      },
      {
        moduleId: "data-traps-before-coding",
        reason: {
          es: "Repasa las trampas de \"5\" + \"5\", índice 0 y fechas ISO.",
          en: "Review \"5\" + \"5\", zero indexing, and ISO date traps.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "En JavaScript, ¿qué resultado devuelve la expresión 0 === \"0\"?",
        en: "In JavaScript, what does 0 === \"0\" evaluate to?",
      },
      options: [
        { es: "false (uno es número y el otro es texto).", en: "false (one is a number and the other is a string)." },
        { es: "true (JavaScript los convierte automáticamente).", en: "true (JavaScript converts them automatically)." },
        { es: "NaN.", en: "NaN." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Correcto: === no hace coerción implícita. Como número !== texto, devuelve false de inmediato.",
        en: "Correct: === performs no implicit coercion. Number vs. string immediately returns false.",
      },
    },
  },

  // 24. Valores vacíos (null, undefined, None) y por qué frenan tu app
  {
    id: "empty-values-null-undefined-none",
    order: 24,
    block: 8,
    estimatedMinutes: 9,
    level: "practical",
    title: {
      es: "Valores vacíos (null, undefined, None) y por qué frenan tu app",
      en: "Empty values (null, undefined, None) and why they stop your app",
    },
    subtitle: {
      es: "Por qué pedir usuario.nombre cuando usuario está vacío detiene el programa — y cómo evitarlo.",
      en: "Why reading user.name when user is empty halts your app—and how to guard against it.",
    },
    summary: {
      es: "Distingue undefined, null, None y cadenas vacías, y domina los escudos diarios: ?. (encadenamiento opcional), ?? (respaldo nulo), .get() y Option<T>.",
      en: "Tell apart undefined, null, None, and empty strings, and use daily guards: ?., ??, .get(), and Option<T>.",
    },
    plainExplanation: {
      es: [
        "Imagina tres situaciones distintas en un formulario: una caja nueva que nadie llenó todavía (undefined), una caja donde alguien escribió a propósito 'sin dato' (null en JS, None en Python/Rust) y una caja que sí contiene un texto vacío (\"\"). Confundirlas o no revisar si hay algo dentro causa el error más famoso de la web: Cannot read properties of undefined.",
        "Para avanzar sin que la app se detenga, hoy los lenguajes traen escudos elegantes: en JavaScript el signo ?. pregunta '¿existe antes de seguir?' y ?? ofrece un valor de respaldo solo si el dato es null o undefined (a diferencia de ||, no pisa el número 0). En Python usas 'is None' y diccionario.get(), y en Rust el compilador te obliga a manejar Option (Some o None).",
      ],
      en: [
        "Picture three different situations: a brand-new drawer nobody filled yet (undefined), a drawer explicitly marked 'empty' (null in JS, None in Python/Rust), and a drawer holding an empty string (\"\"). Reading a property straight off an empty value causes the web's most famous crash: Cannot read properties of undefined.",
        "Modern languages ship clean shields: JavaScript's ?. checks 'does it exist before reading deeper?' and ?? applies a fallback only for null/undefined (unlike ||, it preserves 0). Python offers 'is None' and dict.get(), while Rust enforces Option (Some or None) at compile time.",
      ],
    },
    keyTakeaways: {
      es: [
        "undefined = aún no asignado; null / None = vacío a propósito.",
        "Usa ?. para leer propiedades anidadas sin riesgo cuando un dato puede faltar.",
        "Prefiere ?? en lugar de || cuando 0 o \"\" sí son valores válidos.",
      ],
      en: [
        "undefined = not assigned yet; null / None = intentionally empty.",
        "Use ?. to read nested fields safely when parent data might be missing.",
        "Prefer ?? over || whenever 0 or \"\" are valid values.",
      ],
    },
    anatomyTokens: [
      {
        id: "opt_chain",
        symbol: "?.",
        name: { es: "Encadenamiento opcional", en: "Optional chaining" },
        purpose: {
          es: "Si el objeto de la izquierda es null o undefined, frena en seco y devuelve undefined sin lanzar error.",
          en: "Stops safely and returns undefined if the left side is null or undefined.",
        },
        shortExample: "usuario?.perfil?.ciudad",
        commonMistake: {
          es: "Escribir usuario.perfil.ciudad cuando usuario aún no cargó desde el servidor.",
          en: "Reading user.profile.city before user data finishes loading.",
        },
      },
      {
        id: "nullish_op",
        symbol: "??",
        name: { es: "Respaldo solo si es vacío", en: "Nullish coalescing" },
        purpose: {
          es: "Aplica el valor de la derecha ÚNICAMENTE si la izquierda es null o undefined (respeta el 0).",
          en: "Uses the right fallback ONLY when the left side is null or undefined (keeps 0).",
        },
        shortExample: "const puntos = dato.puntos ?? 10; // si es 0, deja 0",
        commonMistake: {
          es: "Usar dato.puntos || 10 y reemplazar por error un puntaje real de 0 por 10.",
          en: "Using data.points || 10 and accidentally replacing a real score of 0 with 10.",
        },
      },
      {
        id: "py_none",
        symbol: "is None",
        name: { es: "Chequeo de None", en: "None check" },
        purpose: {
          es: "En Python es la forma recomendada de preguntar si algo está vacío.",
          en: "The idiomatic way in Python to test whether a value is empty.",
        },
        shortExample: "if usuario is None:\n    print('Sin sesión')",
        commonMistake: {
          es: "Comparar con == None o escribir null (en Python no existe null).",
          en: "Using == None or typing null (Python calls it None).",
        },
      },
      {
        id: "py_get",
        symbol: ".get(clave, def)",
        name: { es: "Lectura segura en diccionarios", en: "Safe dict lookup" },
        purpose: {
          es: "Devuelve el valor si la clave existe, o un respaldo si falta, evitando KeyError.",
          en: "Returns the value if present, or a default if missing, avoiding KeyError.",
        },
        shortExample: 'perfil.get("ciudad", "Sin ciudad")',
        commonMistake: {
          es: "Usar perfil['ciudad'] cuando no estás seguro de si la API incluyó esa clave.",
          en: "Indexing profile['city'] when the API might omit that key.",
        },
      },
    ],
    interactiveSnippet: {
      language: "javascript",
      caption: {
        es: "Toca cada escudo para ver cómo evita que un dato faltante frene toda la pantalla.",
        en: "Tap each guard to see how it stops missing data from crashing the screen.",
      },
      lines: [
        [{ text: "const usuario = null;" }],
        [{ text: "const ciudad = usuario" }, { text: "?.", tokenId: "opt_chain" }, { text: "perfil" }, { text: "?.", tokenId: "opt_chain" }, { text: "ciudad " }, { text: "??", tokenId: "nullish_op" }, { text: ' "Sin ciudad";' }],
        [{ text: "const puntaje = 0 " }, { text: "??", tokenId: "nullish_op" }, { text: " 10; // mantiene 0" }],
        [{ text: "// Python: if usuario " }, { text: "is None", tokenId: "py_none" }, { text: ': ciudad = perfil' }, { text: '.get("ciudad", "Sin ciudad")', tokenId: "py_get" }],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `usuario = None
perfil = {"puntaje": 0}

ciudad = perfil.get("ciudad", "Sin ciudad")
puntaje = perfil.get("puntaje")
if puntaje is None:
    puntaje = 10
print(usuario is None, ciudad, puntaje)`,
        note: {
          es: "En Python usa 'is None' y .get() para no pisar el 0 ni lanzar KeyError.",
          en: "Use 'is None' and .get() in Python so 0 stays intact and KeyError is avoided.",
        },
      },
      javascript: {
        code: `const usuario = null;
const perfil = { puntaje: 0 };

const ciudad = usuario?.perfil?.ciudad ?? "Sin ciudad";
const puntaje = perfil.puntaje ?? 10;
console.log(ciudad, puntaje);`,
        note: {
          es: "?. frena sin errores cuando usuario es null; ?? conserva puntaje = 0.",
          en: "?. stops safely when user is null; ?? preserves puntaje = 0.",
        },
      },
      rust: {
        code: `fn main() {
    let ciudad: Option<&str> = None;
    let puntaje: Option<i32> = Some(0);
    println!("{} {}", ciudad.unwrap_or("Sin ciudad"), puntaje.unwrap_or(10));
}`,
        note: {
          es: "En Rust null no existe: Option<T> te obliga a cubrir el caso None con unwrap_or o match.",
          en: "Rust has no null: Option<T> requires handling None explicitly via unwrap_or or match.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Bloque 8 · Valores vacíos (None) y lectura segura
usuario = {"nombre": "Ana", "puntaje": 0}

ciudad = usuario.get("ciudad", "Sin ciudad")
puntaje = usuario.get("puntaje")
if puntaje is None:
    puntaje = 10

print("Ciudad:", ciudad)
print("Puntaje (respeta el 0):", puntaje)
`,
        stdin: "",
      },
      javascript: {
        code: `// Bloque 8 · Valores vacíos (null / undefined) y escudos ?. y ??
const usuario = null;
const datos = { puntaje: 0 };

const ciudad = usuario?.perfil?.ciudad ?? "Sin ciudad";
console.log("Ciudad segura:", ciudad);
console.log("Con || (error con 0):", datos.puntaje || 10);
console.log("Con ?? (respeta 0):", datos.puntaje ?? 10);
`,
        stdin: "",
      },
    },
    relatedModules: [
      {
        moduleId: "reading-errors-tracebacks",
        reason: {
          es: "Aprende a leer mensajes como TypeError cuando ya aparecieron.",
          en: "Learn to read TypeError tracebacks whenever one pops up.",
        },
      },
      {
        moduleId: "variables-types",
        reason: {
          es: "Repasa los tipos básicos de datos antes de combinarlos con Option/null.",
          en: "Review basic data types before pairing them with Option/null.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "En JavaScript, una persona tiene puntos = 0 (valor real). ¿Qué operador mantiene ese 0 y solo cambia si es null o undefined?",
        en: "In JavaScript, a player has points = 0 (a real value). Which operator keeps 0 and only falls back on null or undefined?",
      },
      options: [
        { es: "?? (nullish coalescing).", en: "?? (nullish coalescing)." },
        { es: "|| (OR lógico).", en: "|| (logical OR)." },
        { es: "+ (suma).", en: "+ (plus)." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Correcto: 0 ?? 10 devuelve 0, mientras que 0 || 10 devolvería 10 por error al tratar 0 como falso.",
        en: "Correct: 0 ?? 10 keeps 0, whereas 0 || 10 replaces it with 10 because 0 is falsy.",
      },
    },
  },

  // 25. Textos en la vida real: limpiar, buscar, cortar y armar mensajes
  {
    id: "real-world-strings-clean-search-format",
    order: 25,
    block: 8,
    estimatedMinutes: 8,
    level: "practical",
    title: {
      es: "Textos en la vida real: limpiar, buscar, cortar y armar mensajes",
      en: "Real-world text: clean, search, split, and format messages",
    },
    subtitle: {
      es: "Domina los 5 movimientos diarios con texto: trim, includes, split, join y plantillas.",
      en: "Master the 5 everyday text moves: trim, includes, split, join, and templates.",
    },
    summary: {
      es: "Aprende a limpiar espacios sobrantes, buscar palabras sin fallar por mayúsculas, partir listas separadas por coma, recortar vistas previas y armar mensajes claros.",
      en: "Learn to trim stray spaces, search case-insensitively, split comma lists, slice previews, and format clean messages.",
    },
    plainExplanation: {
      es: [
        "Los datos que escriben las personas casi nunca llegan bonitos: vienen con espacios al principio o al final (\"  ana@correo.com  \"), mayúsculas mezcladas o listas pegadas por comas (\"café, té, agua\"). Antes de guardar o comparar, conviene pasarlos por un 'filtro de limpieza'.",
        "Con cinco herramientas cubres el 90% del trabajo diario con texto: recortar bordes (.trim() / .strip()), buscar si contiene algo (.includes() / in), partir en lista (.split(',')), volver a unir (.join(' | ')) y armar frases limpias con plantillas (`Hola ${nombre}` / f\"Hola {nombre}\").",
      ],
      en: [
        "Text typed by humans rarely arrives tidy: it often carries extra spaces (\"  ana@mail.com  \"), mixed casing, or comma-separated lists (\"coffee, tea, water\"). Cleaning it first prevents countless subtle bugs.",
        "Five everyday tools cover 90% of string work: trim edges (.trim() / .strip()), check containment (.includes() / in), split into a list (.split(',')), join back (.join(' | ')), and build readable messages with templates (`Hello ${name}` / f\"Hello {name}\").",
      ],
    },
    keyTakeaways: {
      es: [
        "Limpia siempre correos y búsquedas con .trim() / .strip() y .toLowerCase() / .lower().",
        "Los strings no cambian solos: recuerda guardar el resultado (const limpio = texto.trim()).",
        "Usa plantillas (`Hola ${nombre}` / f\"Hola {nombre}\") en vez de pegar pedazos con +.",
      ],
      en: [
        "Always clean emails and search queries with .trim() / .strip() and .toLowerCase() / .lower().",
        "Strings are immutable: save the returned result (const clean = text.trim()).",
        "Prefer template strings (`Hi ${name}` / f\"Hi {name}\") over chains of +.",
      ],
    },
    anatomyTokens: [
      {
        id: "str_trim",
        symbol: ".trim() / .strip()",
        name: { es: "Limpiar bordes", en: "Trim edges" },
        purpose: {
          es: "Quita espacios, tabulaciones y saltos de línea al principio y al final.",
          en: "Removes leading and trailing spaces, tabs, and newlines.",
        },
        shortExample: '"  hola  ".trim()  // "hola"',
        commonMistake: {
          es: "Olvidar que los espacios del medio no se borran y no guardar el nuevo texto devuelto.",
          en: "Assuming middle spaces disappear or forgetting to save the returned string.",
        },
      },
      {
        id: "str_split",
        symbol: ".split(',')",
        name: { es: "Partir en lista", en: "Split into list" },
        purpose: {
          es: "Corta una frase cada vez que aparece un separador y devuelve una lista.",
          en: "Slices a string at each separator and returns a list.",
        },
        shortExample: '"café,té,agua".split(",")  // ["café", "té", "agua"]',
        commonMistake: {
          es: "No limpiar los espacios que quedan después de cada coma.",
          en: "Forgetting to trim leftover spaces after each comma.",
        },
      },
      {
        id: "str_includes",
        symbol: ".includes() / in",
        name: { es: "Buscar dentro", en: "Substring search" },
        purpose: {
          es: "Responde true o false si un texto aparece dentro de otro.",
          en: "Returns true or false whether a substring exists inside another.",
        },
        shortExample: '"ana@correo.com".includes("@")  // true',
        commonMistake: {
          es: "Buscar 'cafe' dentro de 'Café' sin normalizar antes a minúsculas.",
          en: "Searching 'cafe' inside 'Cafe' without lowercasing first.",
        },
      },
      {
        id: "str_template",
        symbol: "`${var}` / f\"{}\"",
        name: { es: "Plantilla de mensaje", en: "Template string" },
        purpose: {
          es: "Inserta variables directo en el texto sin pelearte con comillas y signos +.",
          en: "Embeds variables straight inside text without juggling quotes and +.",
        },
        shortExample: '`Hola ${nombre}, tienes ${n} items`',
        commonMistake: {
          es: "Usar comillas simples '...' en JS creyendo que ${nombre} se reemplaza.",
          en: "Using normal quotes '...' in JS expecting ${name} to interpolate.",
        },
      },
    ],
    interactiveSnippet: {
      language: "javascript",
      caption: {
        es: "Toca cada método para limpiar una entrada real llena de espacios y comas.",
        en: "Tap each method to tidy a messy real-world input string.",
      },
      lines: [
        [{ text: 'const entrada = "  café , té , agua  ";' }],
        [{ text: "const items = entrada" }, { text: ".trim()", tokenId: "str_trim" }, { text: "." }, { text: 'split(",")', tokenId: "str_split" }, { text: ".map((s) => s.trim());" }],
        [{ text: "const tieneCafe = items" }, { text: '.includes("café")', tokenId: "str_includes" }, { text: ";" }],
        [{ text: 'console.log(' }, { text: '`Pedido (${items.length}): ${items.join(" · ")}`', tokenId: "str_template" }, { text: ");" }],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `entrada = "  café , té , agua  "
items = [s.strip() for s in entrada.strip().split(",")]
tiene_cafe = "café" in items
print(f"Pedido ({len(items)}): {' · '.join(items)} | ¿café? {tiene_cafe}")`,
        note: {
          es: "Python usa .strip() para bordes, 'in' para buscar y f-strings para armar mensajes.",
          en: "Python uses .strip(), 'in' for searching, and f-strings for formatting.",
        },
      },
      javascript: {
        code: `const entrada = "  café , té , agua  ";
const items = entrada.trim().split(",").map((s) => s.trim());
const tieneCafe = items.includes("café");
console.log(\`Pedido (\${items.length}): \${items.join(" · ")} | ¿café? \${tieneCafe}\`);`,
        note: {
          es: "En JS usa comillas invertidas (`) para que ${...} se reemplace dentro del mensaje.",
          en: "In JS use backticks (`) so ${...} interpolates cleanly inside the message.",
        },
      },
      rust: {
        code: `fn main() {
    let entrada = "  café , té , agua  ";
    let items: Vec<&str> = entrada.trim().split(',').map(|s| s.trim()).collect();
    let tiene_cafe = items.contains(&"café");
    println!("Pedido ({}): {} | ¿café? {}", items.len(), items.join(" · "), tiene_cafe);
}`,
        note: {
          es: "Rust encadena .trim(), .split() y .map() igual que JS, y formatea con println!.",
          en: "Rust chains .trim(), .split(), and .map() just like JS, and formats with println!.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Bloque 8 · Textos en la vida real
entrada = "  café , té , agua  "
items = [s.strip() for s in entrada.strip().split(",")]
resumen = " · ".join(items)

print("Items limpios:", items)
print("¿Incluye té?:", "té" in items)
print(f"Resumen ({len(items)}): {resumen}")
print("Vista previa (4 chars):", resumen[:4] + "...")
`,
        stdin: "",
      },
      javascript: {
        code: `// Bloque 8 · Textos en la vida real
const entrada = "  café , té , agua  ";
const items = entrada.trim().split(",").map((s) => s.trim());
const resumen = items.join(" · ");

console.log("Items limpios:", items);
console.log("¿Incluye té?:", items.includes("té"));
console.log(\`Resumen (\${items.length}): \${resumen}\`);
console.log("Vista previa (4 chars):", resumen.slice(0, 4) + "...");
`,
        stdin: "",
      },
    },
    relatedModules: [
      {
        moduleId: "data-traps-before-coding",
        reason: {
          es: "Repasa por qué 'Ana' y 'ana' no coinciden sin normalizar mayúsculas.",
          en: "Revisit why 'Ana' and 'ana' differ unless normalized.",
        },
      },
      {
        moduleId: "variables-types",
        reason: {
          es: "Vuelve al módulo base si quieres ver el tipo string junto a int y boolean.",
          en: "Check the basics module to review strings alongside ints and booleans.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "En JavaScript, ¿qué necesitas escribir para que ${nombre} se reemplace por su valor real dentro de un texto?",
        en: "In JavaScript, which quotes make ${name} interpolate its real value?",
      },
      options: [
        { es: "Comillas invertidas (backticks): `Hola ${nombre}`.", en: "Backticks: `Hello ${name}`." },
        { es: "Comillas simples: 'Hola ${nombre}'.", en: "Single quotes: 'Hello ${name}'." },
        { es: "Comillas dobles: \"Hola ${nombre}\".", en: "Double quotes: \"Hello ${name}\"." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Exacto: solo las comillas invertidas (`) activan las plantillas de texto en JavaScript.",
        en: "Exact: only backticks (`) enable template interpolation in JavaScript.",
      },
    },
  },

  // 26. Datos anidados y JSON real (objetos dentro de listas)
  {
    id: "nested-data-and-real-json",
    order: 26,
    block: 8,
    estimatedMinutes: 10,
    level: "practical",
    title: {
      es: "Datos anidados y JSON real (objetos dentro de listas)",
      en: "Nested data and real JSON (objects inside lists)",
    },
    subtitle: {
      es: "Lee respuestas reales de APIs: objetos dentro de listas y cómo navegar sin perderte.",
      en: "Read real API payloads: objects inside lists and how to navigate them calmly.",
    },
    summary: {
      es: "Aprende las reglas estrictas del formato JSON, cómo navegar rutas como pedido.items[0].precio y cómo convertir texto JSON en datos reales con parse/loads.",
      en: "Master strict JSON rules, trace paths like order.items[0].price, and turn raw JSON text into real data with parse/loads.",
    },
    plainExplanation: {
      es: [
        "En proyectos reales casi nunca ves una lista suelta de nombres; las APIs devuelven cajas dentro de cajas (JSON): un objeto 'pedido' que adentro tiene otro objeto 'cliente' y una lista 'items', donde cada item es otro objeto con 'titulo' y 'precio'.",
        "Para leer una ruta larga como pedido.items[0].precio léela de izquierda a derecha como una dirección postal: entra a 'pedido', luego a la lista 'items', toma el primer elemento ([0]) y lee su 'precio'. Y recuerda las tres reglas estrictas de JSON: comillas dobles siempre, nada de comas sobrantes al final y cero comentarios.",
      ],
      en: [
        "In real apps you rarely get a flat list of names; APIs send nested boxes (JSON): an 'order' object containing a 'customer' object and an 'items' list where each item is another object with 'title' and 'price'.",
        "Read long paths like order.items[0].price left to right like a street address: open 'order', go into 'items', pick slot [0], then read 'price'. And remember JSON's three strict rules: double quotes only, no trailing commas, and no comments.",
      ],
    },
    keyTakeaways: {
      es: [
        "Un JSON es solo texto plano que viaja por Internet; usa JSON.parse() o json.loads() para volverlo datos manipulables.",
        "Reglas estrictas de JSON: comillas dobles \" \", sin coma final y sin comentarios.",
        "Combina punto (.) para objetos y corchetes ([0]) para listas.",
      ],
      en: [
        "JSON travels as plain text; run JSON.parse() or json.loads() to turn it into usable data.",
        "Strict JSON rules: double quotes \" \", no trailing commas, no comments.",
        "Combine dot (.) for objects and brackets ([0]) for lists.",
      ],
    },
    anatomyTokens: [
      {
        id: "json_parse",
        symbol: "JSON.parse()",
        name: { es: "Texto a dato", en: "Text to data" },
        purpose: {
          es: "Convierte una cadena JSON recibida por red en un objeto o lista que tu código puede recorrer.",
          en: "Converts a JSON text string into an object or list your code can traverse.",
        },
        shortExample: 'const data = JSON.parse(texto);',
        commonMistake: {
          es: "Intentar leer texto.cliente antes de parsear el JSON.",
          en: "Trying to access rawText.customer before parsing the JSON string.",
        },
      },
      {
        id: "nested_path",
        symbol: ".items[0].precio",
        name: { es: "Ruta anidada", en: "Nested path" },
        purpose: {
          es: "Baja nivel por nivel combinando claves de objeto (.) y posiciones de lista ([0]).",
          en: "Steps down level by level mixing object keys (.) and list indexes ([0]).",
        },
        shortExample: "pedido.items[0].precio  // 12",
        commonMistake: {
          es: "Escribir pedido.items.precio olvidando que items es una lista y no un solo objeto.",
          en: "Writing order.items.price forgetting items is a list, not a single object.",
        },
      },
      {
        id: "json_quotes",
        symbol: '"clave": "valor"',
        name: { es: "Comillas dobles obligatorias", en: "Double quotes required" },
        purpose: {
          es: "En JSON tanto los nombres de las propiedades como los textos deben ir con comillas dobles.",
          en: "In JSON both keys and string values must use double quotes.",
        },
        shortExample: '{ "nombre": "Ana", "activo": true }',
        commonMistake: {
          es: "Poner comillas simples o dejar la última propiedad terminando en coma.",
          en: "Using single quotes or leaving a trailing comma after the last item.",
        },
      },
      {
        id: "json_stringify",
        symbol: "JSON.stringify()",
        name: { es: "Dato a texto", en: "Data to text" },
        purpose: {
          es: "Empaqueta un objeto o lista como texto JSON para enviarlo a una API o guardarlo.",
          en: "Serializes an object or list into JSON text to send to an API or store.",
        },
        shortExample: "JSON.stringify(pedido, null, 2)",
        commonMistake: {
          es: "Enviar un objeto crudo donde se espera una cadena de texto JSON.",
          en: "Sending a raw object where a serialized JSON string is expected.",
        },
      },
    ],
    interactiveSnippet: {
      language: "javascript",
      caption: {
        es: "Toca cada pieza para leer un pedido real en JSON paso a paso.",
        en: "Tap each piece to walk through a real nested JSON order.",
      },
      lines: [
        [{ text: "const pedido = " }, { text: "JSON.parse", tokenId: "json_parse" }, { text: "(textoJson);" }],
        [{ text: "// { " }, { text: '"cliente": { "nombre": "Ana" }', tokenId: "json_quotes" }, { text: ', "items": [{ "precio": 12 }] }' }],
        [{ text: "const primerPrecio = pedido" }, { text: ".items[0].precio", tokenId: "nested_path" }, { text: ";" }],
        [{ text: "const textoParaEnviar = " }, { text: "JSON.stringify", tokenId: "json_stringify" }, { text: "(pedido);" }],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `import json

raw = '{"cliente": {"nombre": "Ana"}, "items": [{"titulo": "Libro", "precio": 12}, {"titulo": "Lápiz", "precio": 3}]}'
pedido = json.loads(raw)
total = sum(item["precio"] for item in pedido["items"])
print(pedido["cliente"]["nombre"], total)`,
        note: {
          es: "En Python el módulo json convierte texto en diccionarios y listas con json.loads().",
          en: "Python's built-in json module parses JSON text into dicts and lists with json.loads().",
        },
      },
      javascript: {
        code: `const raw = '{"cliente": {"nombre": "Ana"}, "items": [{"titulo": "Libro", "precio": 12}, {"titulo": "Lápiz", "precio": 3}]}';
const pedido = JSON.parse(raw);
const total = pedido.items.reduce((acc, item) => acc + item.precio, 0);
console.log(pedido.cliente.nombre, total);`,
        note: {
          es: "JavaScript integra JSON.parse() y JSON.stringify() de forma nativa sin importar nada.",
          en: "JavaScript includes JSON.parse() and JSON.stringify() natively with zero imports.",
        },
      },
      rust: {
        code: `struct Item { precio: i32 }

fn main() {
    let items = vec![Item { precio: 12 }, Item { precio: 3 }];
    let total: i32 = items.iter().map(|i| i.precio).sum();
    println!("Total: {}", total);
}`,
        note: {
          es: "En proyectos reales de Rust, serde_json mapea JSON directamente a structs tipados.",
          en: "In real Rust apps, serde_json maps JSON directly onto typed structs.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Bloque 8 · Datos anidados y JSON real
import json

raw = '{"cliente": {"nombre": "Ana"}, "items": [{"titulo": "Libro", "precio": 12}, {"titulo": "Lápiz", "precio": 3}]}'
pedido = json.loads(raw)

print("Cliente:", pedido["cliente"]["nombre"])
print("Primer producto:", pedido["items"][0]["titulo"])
total = sum(item["precio"] for item in pedido["items"])
print("Total calculado:", total)
print("De vuelta a JSON:", json.dumps(pedido, ensure_ascii=False))
`,
        stdin: "",
      },
      javascript: {
        code: `// Bloque 8 · Datos anidados y JSON real
const raw = '{"cliente": {"nombre": "Ana"}, "items": [{"titulo": "Libro", "precio": 12}, {"titulo": "Lápiz", "precio": 3}]}';
const pedido = JSON.parse(raw);

console.log("Cliente:", pedido.cliente.nombre);
console.log("Primer producto:", pedido.items[0].titulo);
const total = pedido.items.reduce((acc, item) => acc + item.precio, 0);
console.log("Total calculado:", total);
console.log("De vuelta a JSON:", JSON.stringify(pedido));
`,
        stdin: "",
      },
    },
    relatedModules: [
      {
        moduleId: "collections-indexing",
        reason: {
          es: "Repasa listas y diccionarios simples antes de anidarlos.",
          en: "Review flat lists and dictionaries before nesting them.",
        },
      },
      {
        moduleId: "frontend-backend-api-db",
        reason: {
          es: "Mira cómo viajan estos JSON entre Frontend y Backend.",
          en: "See how JSON payloads travel between Frontend and Backend.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "¿Cuál de estos fragmentos es un JSON 100% válido?",
        en: "Which snippet is 100% valid JSON?",
      },
      options: [
        { es: '{ "nombre": "Ana", "edad": 24 }', en: '{ "name": "Ana", "age": 24 }' },
        { es: "{ 'nombre': 'Ana', 'edad': 24, }", en: "{ 'name': 'Ana', 'age': 24, }" },
        { es: '{ nombre: "Ana" // comentario }', en: '{ name: "Ana" // comment }' },
      ],
      correctIndex: 0,
      explanation: {
        es: "Correcto: JSON exige comillas dobles en claves y textos, y no permite comas finales ni comentarios.",
        en: "Correct: JSON requires double quotes on keys/strings and forbids trailing commas or comments.",
      },
    },
  },

  // 27. Atrapar errores sin que la app se cierre (try, catch, except)
  {
    id: "handling-errors-try-catch-except",
    order: 27,
    block: 8,
    estimatedMinutes: 9,
    level: "practical",
    title: {
      es: "Atrapar errores sin que la app se cierre (try, catch, except)",
      en: "Catching errors without crashing your app (try, catch, except)",
    },
    subtitle: {
      es: "Pon una red de seguridad alrededor de pasos riesgosos y ofrece un mensaje humano.",
      en: "Wrap risky operations in a safety net and show a friendly human message.",
    },
    summary: {
      es: "Complementa la lectura de tracebacks aprendiendo a recuperarte de errores en tiempo real con try/catch/except, limpieza en finally y evitando bloques vacíos.",
      en: "Build on reading tracebacks by recovering cleanly with try/catch/except, finally cleanup, and avoiding silent empty catches.",
    },
    plainExplanation: {
      es: [
        "En el módulo de tracebacks aprendiste a leer un error cuando ya detuvo el programa. Ahora toca el paso siguiente: atrapar errores previsibles (como un JSON corrupto o un texto que no es número) antes de que tumben la app para la persona que la está usando.",
        "Piensa en try / catch (o try / except en Python) como una red bajo el trapecio: dentro de try pones solo el paso riesgoso; en catch/except decides qué respaldo devolver o qué mensaje amable mostrar; y en finally haces la limpieza que debe ocurrir siempre (por ejemplo, apagar el ícono de 'cargando').",
      ],
      en: [
        "In the traceback module you learned to read crashes after they happen. Now comes the next step: catching predictable errors (corrupt JSON, invalid user input) before they crash the app for your user.",
        "Think of try / catch (or try / except in Python) as a safety net: put only the risky step inside try; use catch/except to return a fallback or show a friendly message; and use finally for cleanup that must always run (like turning off a loading spinner).",
      ],
    },
    keyTakeaways: {
      es: [
        "Envuelve en try solo el paso riesgoso (ej. JSON.parse o convertir entrada), no 200 líneas.",
        "Nunca dejes un catch vacío que se trague el error en silencio: registra o explica qué falló.",
        "Usa finally para cerrar recursos o apagar indicadores de carga, falle o no.",
      ],
      en: [
        "Wrap only the risky line in try (e.g. JSON.parse), not 200 lines of code.",
        "Never leave an empty catch block that hides errors silently.",
        "Use finally to release resources or stop loading spinners either way.",
      ],
    },
    anatomyTokens: [
      {
        id: "try_block",
        symbol: "try",
        name: { es: "Zona protegida", en: "Protected zone" },
        purpose: {
          es: "Ejecuta el código que podría lanzar un error bajo vigilancia.",
          en: "Runs code that might throw an error under supervision.",
        },
        shortExample: "try { const obj = JSON.parse(texto); }",
        commonMistake: {
          es: "Meter toda la aplicación dentro de un solo try gigante y no saber qué línea falló.",
          en: "Wrapping the whole app in one giant try and losing track of what broke.",
        },
      },
      {
        id: "catch_block",
        symbol: "catch / except",
        name: { es: "Plan de rescate", en: "Recovery plan" },
        purpose: {
          es: "Se ejecuta solo si algo falló dentro de try: muestra un aviso claro o devuelve un respaldo.",
          en: "Runs only if try threw an error: shows a friendly notice or returns a fallback.",
        },
        shortExample: 'catch (err) { return { ok: false, error: err.message }; }',
        commonMistake: {
          es: "Dejar catch {} vacío y después pasar horas sin entender por qué no aparece nada.",
          en: "Leaving catch {} empty and spending hours wondering why nothing renders.",
        },
      },
      {
        id: "finally_block",
        symbol: "finally",
        name: { es: "Limpieza garantizada", en: "Guaranteed cleanup" },
        purpose: {
          es: "Corre siempre al final, tanto si try tuvo éxito como si saltó a catch.",
          en: "Always executes at the end whether try succeeded or failed.",
        },
        shortExample: "finally { cargando = false; }",
        commonMistake: {
          es: "Poner 'cargando = false' solo al final de try y dejar el spinner girando cuando hay error.",
          en: "Setting loading = false only in try and leaving the spinner stuck on error.",
        },
      },
      {
        id: "result_type",
        symbol: "Result / Ok / Err",
        name: { es: "Alternativa sin excepciones", en: "Exception-free pattern" },
        purpose: {
          es: "Rust (y muchos diseños modernos en JS/TS) devuelve { ok: true/false } o Result<T, E> para forzar el manejo.",
          en: "Rust (and modern JS/TS code) returns Result<T, E> or { ok: boolean } so failures stay explicit.",
        },
        shortExample: "Ok(42)  // o  Err(\"JSON inválido\")",
        commonMistake: {
          es: "Asumir que una función siempre sale bien y nunca revisar el caso de error.",
          en: "Assuming a call always succeeds and skipping the failure branch.",
        },
      },
    ],
    interactiveSnippet: {
      language: "javascript",
      caption: {
        es: "Toca cada bloque para seguir cómo se protege un JSON.parse en una app real.",
        en: "Tap each block to trace how a real app shields JSON.parse.",
      },
      lines: [
        [{ text: "let cargando = true;" }],
        [{ text: "try", tokenId: "try_block" }, { text: " { return JSON.parse(textoRoto); }" }],
        [{ text: "catch (err)", tokenId: "catch_block" }, { text: ' { console.log("JSON inválido:", err.message); return null; }' }],
        [{ text: "finally", tokenId: "finally_block" }, { text: " { cargando = false; }" }],
        [{ text: "// Rust: ", }, { text: "match parsear() { Ok(v) => v, Err(e) => fallback }", tokenId: "result_type" }],
      ],
    },
    comparator: {
      kind: "languages",
      python: {
        code: `import json

def leer_config(texto):
    try:
        return json.loads(texto)
    except json.JSONDecodeError as err:
        print("Aviso amable:", err.msg)
        return {}
    finally:
        print("Limpieza: proceso cerrado")

print(leer_config("{mal json"))`,
        note: {
          es: "En Python conviene atrapar el error específico (JSONDecodeError) en vez de un except genérico.",
          en: "In Python catch the specific error (JSONDecodeError) rather than a bare except.",
        },
      },
      javascript: {
        code: `function leerConfig(texto) {
  try {
    return JSON.parse(texto);
  } catch (err) {
    console.log("Aviso amable:", err.message);
    return {};
  } finally {
    console.log("Limpieza: proceso cerrado");
  }
}

console.log(leerConfig("{mal json"));`,
        note: {
          es: "Devolver un respaldo seguro ({}) en catch evita que el resto de la pantalla se rompa.",
          en: "Returning a safe fallback ({}) inside catch keeps the rest of the screen alive.",
        },
      },
      rust: {
        code: `fn parsear_edad(texto: &str) -> Result<i32, &'static str> {
    texto.parse::<i32>().map_err(|_| "Escribe solo números")
}

fn main() {
    match parsear_edad("veinte") {
        Ok(edad) => println!("Edad: {}", edad),
        Err(msg) => println!("Aviso amable: {}", msg),
    }
}`,
        note: {
          es: "Rust no usa excepciones: obliga a tratar Ok y Err de frente con match.",
          en: "Rust skips exceptions: match forces you to handle Ok and Err explicitly.",
        },
      },
    },
    sandboxPresets: {
      python: {
        code: `# Bloque 8 · Atrapar errores sin cerrar la app
import json

def leer_config(texto):
    try:
        return json.loads(texto)
    except json.JSONDecodeError as err:
        print("JSON inválido, usando respaldo:", err.msg)
        return {"tema": "claro"}
    finally:
        print("finally -> spinner apagado")

print("Caso roto:", leer_config("{sin_comillas}"))
print("Caso sano:", leer_config('{"tema": "oscuro"}'))
`,
        stdin: "",
      },
      javascript: {
        code: `// Bloque 8 · Atrapar errores sin cerrar la app
function leerConfig(texto) {
  try {
    return JSON.parse(texto);
  } catch (err) {
    console.log("JSON inválido, usando respaldo:", err.message);
    return { tema: "claro" };
  } finally {
    console.log("finally -> spinner apagado");
  }
}

console.log("Caso roto:", leerConfig("{sin_comillas}"));
console.log("Caso sano:", leerConfig('{"tema": "oscuro"}'));
`,
        stdin: "",
      },
    },
    relatedModules: [
      {
        moduleId: "reading-errors-tracebacks",
        reason: {
          es: "Repasa cómo leer el tipo, mensaje y número de línea de un error.",
          en: "Review how to read an error's type, message, and line number.",
        },
      },
      {
        moduleId: "nested-data-and-real-json",
        reason: {
          es: "Mira las reglas estrictas de JSON que evitan errores de parseo.",
          en: "Check strict JSON rules that prevent parse errors.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "¿Por qué es mala práctica escribir catch (err) {} completamente vacío?",
        en: "Why is an empty catch (err) {} block a bad habit?",
      },
      options: [
        { es: "Porque oculta el problema en silencio y hace muy difícil saber qué falló.", en: "Because it hides the error silently, making debugging painful." },
        { es: "Porque duplica el consumo de RAM automáticamente.", en: "Because it automatically doubles RAM usage." },
        { es: "Porque JavaScript no permite la palabra catch.", en: "Because JavaScript forbids the catch keyword." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Exacto: atrapar un error sirve para recuperarte o informar con claridad, nunca para esconderlo bajo la alfombra.",
        en: "Spot on: catching errors is for recovery or clear reporting—never for sweeping failures under the rug.",
      },
    },
  },

  // 28. Eventos, formularios y estado en pantalla (clics, campos y cambios)
  {
    id: "events-forms-and-screen-state",
    order: 28,
    block: 8,
    estimatedMinutes: 9,
    level: "practical",
    title: {
      es: "Eventos, formularios y estado en pantalla (clics, campos y cambios)",
      en: "Events, forms, and screen state (clicks, inputs, and changes)",
    },
    subtitle: {
      es: "Cómo reacciona una app real: Evento → Regla → Estado → Pantalla actualizada.",
      en: "How real apps react: Event → Handler → State → Updated screen.",
    },
    summary: {
      es: "Entiende el ciclo que da vida a botones y formularios: escuchar clics/campos, evitar que el formulario recargue la página con preventDefault(), actualizar el estado y redibujar.",
      en: "Learn the cycle powering buttons and forms: handle clicks/inputs, stop page reloads with preventDefault(), update state, and re-render.",
    },
    plainExplanation: {
      es: [
        "A diferencia de un guion que corre una vez y termina, una app con pantalla se queda escuchando: cuando alguien toca un botón o escribe en un campo ocurre un evento. Tu función manejadora (handler) decide qué hacer y actualiza el estado (los datos vivos que recuerda la pantalla, como el contador o el texto escrito).",
        "En formularios hay dos claves muy prácticas: primero, llamar event.preventDefault() para evitar que el navegador recargue la página completa y borre tu estado; segundo, mantener un solo lugar de verdad (el estado) para que la pantalla siempre muestre exactamente el dato actual, incluido el aviso si el campo quedó vacío.",
      ],
      en: [
        "Unlike a script that runs once and exits, an interactive screen keeps listening: clicking a button or typing in a box fires an event. Your handler decides what happens and updates state (the live memory driving the screen, such as a counter or input text).",
        "Forms rely on two practical habits: call event.preventDefault() so the browser doesn't reload the entire page and wipe your state, and keep state as the single source of truth so the UI always mirrors the latest data—including validation messages.",
      ],
    },
    keyTakeaways: {
      es: [
        "El ciclo vivo de cualquier interfaz es siempre: Evento → Manejador → Nuevo Estado → Render.",
        "En formularios web llama event.preventDefault() al inicio de onSubmit.",
        "Valida campos antes de guardar y guarda el mensaje de error también dentro del estado.",
      ],
      en: [
        "Every interactive UI follows the loop: Event → Handler → New State → Render.",
        "Call event.preventDefault() at the start of web form submit handlers.",
        "Validate fields before saving and keep error notices right inside state.",
      ],
    },
    anatomyTokens: [
      {
        id: "ui_event",
        symbol: "onClick / onSubmit",
        name: { es: "Escuchador de evento", en: "Event listener" },
        purpose: {
          es: "Conecta una acción de la persona (clic, tecla, envío) con una función de tu código.",
          en: "Connects a user action (click, key press, submit) to one of your functions.",
        },
        shortExample: "<button onClick={sumarUno}>+1</button>",
        commonMistake: {
          es: "Escribir onClick={sumarUno()} con paréntesis: eso la ejecuta al dibujar, no al hacer clic.",
          en: "Writing onClick={addOne()} with parentheses so it runs on render instead of click.",
        },
      },
      {
        id: "prevent_default",
        symbol: "preventDefault()",
        name: { es: "Frenar recarga automática", en: "Stop auto reload" },
        purpose: {
          es: "Evita el comportamiento viejo de HTML que recargaba toda la página al enviar un formulario.",
          en: "Stops classic HTML forms from reloading the entire page on submit.",
        },
        shortExample: "function handleSubmit(e) { e.preventDefault(); }",
        commonMistake: {
          es: "Olvidarlo y ver cómo el formulario parpadea y borra los datos sin guardar nada.",
          en: "Forgetting it and watching the page blink and wipe everything unsaved.",
        },
      },
      {
        id: "ui_state",
        symbol: "estado (state)",
        name: { es: "Memoria viva de pantalla", en: "Live screen memory" },
        purpose: {
          es: "Guarda los datos que cambian con el tiempo (nombre escrito, contador, aviso de error).",
          en: "Holds values that change over time (typed name, counter, error message).",
        },
        shortExample: 'const [nombre, setNombre] = useState("");',
        commonMistake: {
          es: "Usar una variable normal en vez de estado esperando que la pantalla se actualice sola.",
          en: "Updating a plain variable expecting the UI to re-render automatically.",
        },
      },
      {
        id: "ui_render",
        symbol: "render",
        name: { es: "Redibujar vista", en: "Re-render UI" },
        purpose: {
          es: "Cada vez que cambia el estado, el framework actualiza solo las partes necesarias de la pantalla.",
          en: "Whenever state changes, the framework refreshes the affected parts of the screen.",
        },
        shortExample: "<p>Hola, {nombre}</p>",
        commonMistake: {
          es: "Cambiar el estado y no reflejarlo en lo que se pinta al usuario.",
          en: "Changing state without binding it to what renders on screen.",
        },
      },
    ],
    interactiveSnippet: {
      language: "javascript",
      caption: {
        es: "Toca cada pieza para seguir un formulario moderno de principio a fin.",
        en: "Tap each piece to trace a modern form from start to finish.",
      },
      lines: [
        [{ text: "const [nombre, setNombre] = " }, { text: 'useState("")', tokenId: "ui_state" }, { text: ";" }],
        [{ text: "function handleSubmit(e) {" }],
        [{ text: "  e." }, { text: "preventDefault()", tokenId: "prevent_default" }, { text: ";" }],
        [{ text: "  if (!nombre.trim()) return setError('Escribe tu nombre');" }],
        [{ text: "}" }],
        [{ text: "<form " }, { text: "onSubmit={handleSubmit}", tokenId: "ui_event" }, { text: ">..." }, { text: "<p>{nombre}</p>", tokenId: "ui_render" }, { text: "</form>" }],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador práctico: Evento → Estado → Pantalla",
        en: "Practical comparator: Event → State → Screen",
      },
      subtitle: {
        es: "Compara tres interacciones reales y qué ocurre en cada lenguaje o capa.",
        en: "Compare three real interactions and how state updates cleanly.",
      },
      items: [
        {
          id: "click-counter",
          label: { es: "Clic en contador", en: "Counter click" },
          statusBadge: "onClick",
          inputTitle: { es: "Acción y código (JS / Python)", en: "Action & code (JS / Python)" },
          inputCode: `// JavaScript (React)
onClick={() => setCuenta(c => c + 1)}

# Python (modelo mental de estado)
def on_click(estado):
    return {**estado, "cuenta": estado["cuenta"] + 1}`,
          outputTitle: { es: "Resultado en pantalla", en: "Screen output" },
          outputCode: `Estado anterior: { cuenta: 0 }
Estado nuevo:    { cuenta: 1 }
UI redibujada:   "Clics: 1"`,
          note: {
            es: "Nunca cambies la pantalla 'a mano' si puedes actualizar el estado y dejar que se redibuje sola.",
            en: "Update state and let the UI re-render instead of mutating text manually.",
          },
        },
        {
          id: "form-submit",
          label: { es: "Enviar formulario", en: "Form submit" },
          statusBadge: "preventDefault",
          inputTitle: { es: "Manejador de envío", en: "Submit handler" },
          inputCode: `function handleSubmit(event) {
  event.preventDefault(); // sin recarga
  const limpio = nombre.trim();
  setSaludo(\`Hola, \${limpio}\`);
}`,
          outputTitle: { es: "Estado y vista", en: "State & view" },
          outputCode: `Página recargada: NO (estado preservado)
Estado nuevo:     { saludo: "Hola, Ana" }
UI redibujada:    "Hola, Ana"`,
          note: {
            es: "En Rust/WASM o Python web (ej. FastAPI + formularios) la lógica de validación es idéntica: limpia primero y responde con un nuevo estado.",
            en: "Whether JS, Python, or Rust/WASM, the rule stays the same: prevent unintended resets, clean input, and emit new state.",
          },
        },
        {
          id: "validation-error",
          label: { es: "Campo vacío (validación)", en: "Empty field (validation)" },
          statusBadge: "error",
          inputTitle: { es: "Regla antes de guardar", en: "Guard before saving" },
          inputCode: `if (!nombre.trim()) {
  setError("Escribe tu nombre antes de enviar.");
  return;
}`,
          outputTitle: { es: "Estado y aviso visible", en: "State & visible notice" },
          outputCode: `Guardado: NO
Estado:   { error: "Escribe tu nombre antes de enviar." }
UI:       Aviso claro junto al campo`,
          note: {
            es: "Un buen mensaje de validación le dice exactamente qué hacer para continuar.",
            en: "Good validation notices tell the user exactly what to do next.",
          },
        },
      ],
    },
    interactiveLab: "events_state_lab",
    relatedModules: [
      {
        moduleId: "design-for-real-people-pwa",
        reason: {
          es: "Combina eventos y estado con botones grandes y contraste accesible.",
          en: "Pair events and state with comfy tap targets and accessible contrast.",
        },
      },
      {
        moduleId: "project-folder-map",
        reason: {
          es: "Mira por qué las reglas de validación viven separadas de la pantalla.",
          en: "See why validation rules stay separate from UI markup.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "¿Para qué sirve llamar event.preventDefault() dentro del onSubmit de un formulario web?",
        en: "Why do we call event.preventDefault() inside a web form's onSubmit?",
      },
      options: [
        { es: "Para evitar que el navegador recargue la página y borre el estado de tu app.", en: "To stop the browser from reloading the page and wiping app state." },
        { es: "Para borrar automáticamente la base de datos.", en: "To automatically wipe the database." },
        { es: "Para convertir texto a número.", en: "To convert strings into numbers." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Correcto: preventDefault() frena la recarga clásica de HTML y te deja validar y actualizar el estado con JavaScript.",
        en: "Correct: preventDefault() stops the classic page reload so your handler can validate and update state cleanly.",
      },
    },
  },

  // 29. Código que espera (async/await, carga y fallos de red)
  {
    id: "async-await-loading-network-errors",
    order: 29,
    block: 8,
    estimatedMinutes: 10,
    level: "practical",
    title: {
      es: "Código que espera (async/await, carga y fallos de red)",
      en: "Code that waits (async/await, loading, and network errors)",
    },
    subtitle: {
      es: "Promesas, los 4 estados de una carga (idle/loading/success/error) y el clásico truco de res.ok.",
      en: "Promises, the 4 UI states (idle/loading/success/error), and the classic res.ok check.",
    },
    summary: {
      es: "Aprende a esperar respuestas de Internet sin congelar la app usando async/await, revisar res.ok para detectar errores 404/500 y apagar el spinner siempre en finally.",
      en: "Wait for network replies without freezing the UI using async/await, check res.ok for 404/500 responses, and stop spinners in finally.",
    },
    plainExplanation: {
      es: [
        "Cuando pides datos a un servidor, la respuesta tarda milisegundos o segundos (no es instantánea como sumar 2 + 2). Piensa en el 'localizador vibrador' de un restaurante: pides tu orden, te dan una Promesa (Promise) de que luego vibrará y mientras tanto la app sigue respondiendo a los toques de la persona.",
        "Con async / await escribes esa espera de forma legible de arriba hacia abajo, como un guion normal. Y para que la pantalla se sienta profesional maneja siempre 4 estados: quieto (idle), cargando (loading), listo (success) y fallo (error). Ojo al truco clásico: fetch() NO entra a catch cuando el servidor responde 404 o 500; ¡siempre revisa if (!res.ok) throw ...!",
      ],
      en: [
        "Fetching data from a server takes milliseconds or seconds—unlike instant math. Picture a restaurant pager: you place your order, receive a Promise that it will buzz later, and the UI stays responsive while waiting.",
        "async / await lets you write waiting steps top-to-bottom like normal code. Handle all 4 real UI states: idle, loading, success, and error. Watch the classic gotcha: fetch() does NOT jump into catch on HTTP 404 or 500—always check if (!res.ok) throw ...!",
      ],
    },
    keyTakeaways: {
      es: [
        "Una Promise representa un resultado que llegará después (cumplida o rechazada).",
        "En fetch() siempre comprueba res.ok: un 404 o 500 no lanza error automático.",
        "Envuelve async/await en try / catch / finally para apagar 'loading' aunque falle la red.",
      ],
      en: [
        "A Promise represents a future result (fulfilled or rejected).",
        "Always check res.ok with fetch(): 404/500 do not throw automatically.",
        "Wrap async/await in try / catch / finally so loading turns off even when offline.",
      ],
    },
    anatomyTokens: [
      {
        id: "async_kw",
        symbol: "async",
        name: { es: "Función asíncrona", en: "Async function" },
        purpose: {
          es: "Avisa que la función podrá esperar tareas lentas (red, archivos) sin bloquear el resto de la app.",
          en: "Marks a function that can wait on slow work (network, disk) without freezing the app.",
        },
        shortExample: "async function cargarPerfil() { ... }",
        commonMistake: {
          es: "Usar await dentro de una función normal sin poner async primero.",
          en: "Writing await inside a regular function without async.",
        },
      },
      {
        id: "await_kw",
        symbol: "await",
        name: { es: "Pausa sin congelar", en: "Non-blocking wait" },
        purpose: {
          es: "Espera a que la Promise termine y entrega su valor real antes de seguir a la siguiente línea.",
          en: "Waits for a Promise to settle and hands back its real value on the next line.",
        },
        shortExample: 'const res = await fetch("/api/perfil");',
        commonMistake: {
          es: "Olvidar await y terminar guardando 'Promise { <pending> }' en vez de los datos.",
          en: "Forgetting await and storing 'Promise { <pending> }' instead of data.",
        },
      },
      {
        id: "res_ok",
        symbol: "if (!res.ok)",
        name: { es: "Revisión de estado HTTP", en: "HTTP status guard" },
        purpose: {
          es: "Detecta respuestas 404 o 500, ya que fetch() solo falla automáticamente si se cae la conexión.",
          en: "Catches 404/500 replies, since fetch() only rejects automatically on network failure.",
        },
        shortExample: 'if (!res.ok) throw new Error("Error " + res.status);',
        commonMistake: {
          es: "Asumir que res.json() siempre traerá datos válidos sin comprobar res.ok.",
          en: "Calling res.json() without checking res.ok first.",
        },
      },
      {
        id: "loading_finally",
        symbol: "finally { loading = false }",
        name: { es: "Apagar carga siempre", en: "Always stop spinner" },
        purpose: {
          es: "Garantiza que la pantalla no quede atrapada en 'Cargando...' si el servidor tarda o falla.",
          en: "Guarantees the UI never freezes on 'Loading...' after a failure or timeout.",
        },
        shortExample: "finally { setEstado((s) => ({ ...s, loading: false })); }",
        commonMistake: {
          es: "Olvidar el bloque finally y dejar el botón bloqueado tras un error de red.",
          en: "Skipping finally and leaving submit buttons stuck disabled after an error.",
        },
      },
    ],
    interactiveSnippet: {
      language: "javascript",
      caption: {
        es: "Toca cada pieza para leer una llamada fetch real con carga y manejo de errores.",
        en: "Tap each piece to trace a real fetch call with loading and error handling.",
      },
      lines: [
        [{ text: "async", tokenId: "async_kw" }, { text: " function cargarPerfil() {" }],
        [{ text: "  try { const res = " }, { text: "await", tokenId: "await_kw" }, { text: ' fetch("/api/perfil");' }],
        [{ text: "    " }, { text: "if (!res.ok)", tokenId: "res_ok" }, { text: ' throw new Error("HTTP " + res.status);' }],
        [{ text: "    return await res.json();" }],
        [{ text: "  } catch (e) { mostrarError(e.message); }" }],
        [{ text: "  " }, { text: "finally { loading = false; }", tokenId: "loading_finally" }, { text: " }" }],
      ],
    },
    comparator: {
      kind: "command_response",
      title: {
        es: "Comparador práctico: carga real y fallos de red",
        en: "Practical comparator: real loading and network failures",
      },
      subtitle: {
        es: "Compara éxito 200, error 404 (donde res.ok te salva) y caída de Internet.",
        en: "Compare 200 OK, 404 Not Found (caught by res.ok), and offline failure.",
      },
      items: [
        {
          id: "async-ok",
          label: { es: "Éxito 200 OK", en: "200 OK success" },
          statusBadge: "200 OK",
          inputTitle: { es: "JavaScript / Python async", en: "JavaScript / Python async" },
          inputCode: `// JavaScript
const res = await fetch("/api/perfil");
if (!res.ok) throw new Error(res.status);
const datos = await res.json();

# Python (mismo patrón con async/await)
async def cargar():
    res = await cliente.get("/api/perfil")
    return res.json()`,
          outputTitle: { es: "Transición de estado UI", en: "UI state transition" },
          outputCode: `idle  ->  loading  ->  success
datos:   { nombre: "Ana" }
loading: false (gracias a finally)`,
          note: {
            es: "Mientras espera, el usuario puede seguir desplazándose por la página sin que se congele.",
            en: "While awaiting, users can keep scrolling and tapping without freezing the tab.",
          },
        },
        {
          id: "async-404",
          label: { es: "Error HTTP 404", en: "HTTP 404 error" },
          statusBadge: "404",
          inputTitle: { es: "Revisión clave de res.ok", en: "Essential res.ok guard" },
          inputCode: `const res = await fetch("/api/no-existe");
// res.ok === false, aunque NO saltó al catch
if (!res.ok) {
  throw new Error(\`No encontrado (\${res.status})\`);
}`,
          outputTitle: { es: "Estado mostrado al usuario", en: "User-facing state" },
          outputCode: `idle  ->  loading  ->  error
mensaje: "No encontrado (404)"
loading: false`,
          note: {
            es: "En Rust (reqwest) pasa igual: .error_for_status()? convierte 404/500 en Err explícito.",
            en: "Rust's reqwest follows the same idea: .error_for_status()? turns 404/500 into an Err.",
          },
        },
        {
          id: "async-offline",
          label: { es: "Sin red / Timeout", en: "Offline / Timeout" },
          statusBadge: "offline",
          inputTitle: { es: "Fallo atrapado por catch", en: "Caught by catch" },
          inputCode: `try {
  const res = await fetch("/api/perfil");
} catch {
  setError("Sin conexión. Reintenta en un momento.");
} finally {
  setLoading(false);
}`,
          outputTitle: { es: "Recuperación elegante", en: "Graceful recovery" },
          outputCode: `idle  ->  loading  ->  error (+ botón Reintentar)
loading: false (no se queda colgado)`,
          note: {
            es: "Un buen flujo asíncrono siempre ofrece un botón de reintentar y deja tus datos locales intactos.",
            en: "Good async flows always offer a retry button and keep local data safe.",
          },
        },
      ],
    },
    interactiveLab: "async_network_lab",
    relatedModules: [
      {
        moduleId: "frontend-backend-api-db",
        reason: {
          es: "Repasa qué significan los códigos 200, 404 y 500 que devuelve el servidor.",
          en: "Review what 200, 404, and 500 server status codes mean.",
        },
      },
      {
        moduleId: "handling-errors-try-catch-except",
        reason: {
          es: "Domina try/catch/finally antes de combinarlo con llamadas de red.",
          en: "Master try/catch/finally before combining it with network calls.",
        },
      },
      {
        moduleId: "internet-domains-ports-cache",
        reason: {
          es: "Entiende qué ocurre en la red y por qué a veces hay timeout o refused.",
          en: "See what happens on the network behind timeouts and refused connections.",
        },
      },
    ],
    quickCheck: {
      question: {
        es: "En JavaScript, el servidor responde 404 Not Found a un fetch(). ¿Qué ocurre si NO revisas res.ok?",
        en: "In JavaScript, a server replies 404 Not Found to fetch(). What happens if you skip checking res.ok?",
      },
      options: [
        { es: "fetch() no lanza error automático y tu código sigue como si todo hubiera salido bien.", en: "fetch() does not throw automatically, so your code keeps running as if it succeeded." },
        { es: "El navegador borra las cookies por seguridad.", en: "The browser deletes cookies automatically." },
        { es: "JavaScript reintenta la petición 10 veces por su cuenta.", en: "JavaScript retries the request 10 times on its own." },
      ],
      correctIndex: 0,
      explanation: {
        es: "Exacto: fetch() solo cae en catch ante fallos de red. Por eso siempre comprobamos if (!res.ok) throw new Error(...).",
        en: "Correct: fetch() only rejects on network failures. Always check if (!res.ok) throw new Error(...).",
      },
    },
  },
];
