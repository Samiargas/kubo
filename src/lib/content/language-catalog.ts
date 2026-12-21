import type {
  InteractiveWidget,
  Locale,
  LocalizedText,
} from "@/lib/contracts";
import type { LanguagePackStatus } from "@/lib/execution";

export interface LanguageCatalogEntry {
  whatItIsFor: LocalizedText;
  idealFor: {
    es: readonly string[];
    en: readonly string[];
  };
  sandboxStarter: string;
}

export const AVAILABILITY_FILTER_LABELS: Readonly<
  Record<LanguagePackStatus, LocalizedText>
> = {
  local_instant: {
    es: "Listo en tu navegador",
    en: "Ready in browser",
  },
  local_on_demand: {
    es: "Carga bajo demanda",
    en: "On-demand load",
  },
  server_sandbox: {
    es: "Sandbox remoto",
    en: "Remote sandbox",
  },
  logic_only: {
    es: "Solo lógica",
    en: "Logic only",
  },
};

export function getWidgetBadgeLabel(
  widget: InteractiveWidget,
  locale: Locale,
): string {
  switch (widget) {
    case "utf8_inspector":
      return locale === "es" ? "Inspector UTF-8" : "UTF-8 Inspector";
    case "stepper_visualizer":
      return locale === "es" ? "Ejecución paso a paso" : "Step-by-step trace";
    case "fill_the_blank":
      return locale === "es" ? "Completar huecos" : "Fill in the blank";
    case "code_ordering":
      return locale === "es" ? "Ordenar bloques" : "Code ordering";
  }
}

export const LANGUAGE_CATALOG: Readonly<Record<string, LanguageCatalogEntry>> = {
  javascript: {
    whatItIsFor: {
      es: "Sirve para hacer páginas web interactivas, aplicaciones móviles y servidores ligeros. Es ideal para empezar porque puedes probar ideas al instante sin instalar nada.",
      en: "Used to build interactive web pages, mobile apps, and lightweight servers. Ideal for beginners because you can test ideas instantly with zero setup.",
    },
    idealFor: {
      es: ["Web interactiva", "Apps y servidores", "Principiantes"],
      en: ["Interactive web", "Apps & servers", "Beginners"],
    },
    sandboxStarter: `// Sandbox libre de JavaScript (ejecución local aislada)
function saludar(nombre) {
  return "Hola, " + nombre + " 👋";
}

console.log(saludar("CodeLearn"));
console.log("2 + 3 =", 2 + 3);
`,
  },
  html_css: {
    whatItIsFor: {
      es: "Define la estructura (HTML) y el diseño visual (CSS) de cualquier sitio web: textos, tarjetas, colores, tipografías y adaptación a móvil.",
      en: "Defines the structure (HTML) and visual design (CSS) of any website: text, cards, colors, typography, and mobile layouts.",
    },
    idealFor: {
      es: ["Interfaces web", "Diseño adaptable", "Vista previa inmediata"],
      en: ["Web interfaces", "Responsive design", "Instant preview"],
    },
    sandboxStarter: `<!DOCTYPE html>
<html lang="es">
<head>
  <style>
    body {
      font-family: system-ui, sans-serif;
      padding: 20px;
      background: #f8fafc;
      color: #0f172a;
    }
    .card {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 12px;
      padding: 16px;
      max-width: 340px;
    }
    h1 { margin: 0 0 8px; font-size: 18px; color: #1d4ed8; }
    p { margin: 0; font-size: 14px; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Hola HTML y CSS</h1>
    <p>Edita este código para probar colores, bordes y diseño en vivo.</p>
  </div>
</body>
</html>
`,
  },
  logic_foundations: {
    whatItIsFor: {
      es: "Ayuda a pensar como programador antes de memorizar sintaxis: dividir problemas en pasos claros, condiciones, bucles y seguimiento manual de variables.",
      en: "Helps you think like a programmer before memorizing syntax: breaking problems into clear steps, conditions, loops, and manual variable tracing.",
    },
    idealFor: {
      es: ["Pseudocódigo", "Pensamiento lógico", "Sin sintaxis compleja"],
      en: ["Pseudocode", "Logical thinking", "No complex syntax"],
    },
    sandboxStarter: `// Traza manual (solo lógica, sin compilador)
entrada: edad = 19

si edad >= 18 entonces
  mostrar "Acceso permitido"
sino
  mostrar "Acceso restringido"
fin si

// Resultado esperado al seguir paso a paso: "Acceso permitido"
`,
  },
  python: {
    whatItIsFor: {
      es: "Lenguaje muy legible que se usa para automatizar tareas, analizar datos, ciencia, inteligencia artificial y desarrollo web.",
      en: "A highly readable language used for task automation, data analysis, science, artificial intelligence, and web development.",
    },
    idealFor: {
      es: ["Ciencia de datos", "IA y automatización", "Fácil lectura"],
      en: ["Data science", "AI & automation", "Easy to read"],
    },
    sandboxStarter: `# Sandbox libre de Python (Pyodide en navegador · carga bajo demanda ~14 MB)
def saludar(nombre):
    return f"Hola, {nombre}"

print(saludar("CodeLearn"))
print("Suma:", sum([1, 2, 3, 4]))
`,
  },
  sql: {
    whatItIsFor: {
      es: "Sirve para guardar, buscar, filtrar y resumir información organizada en tablas dentro de bases de datos.",
      en: "Used to store, query, filter, and summarize structured information in database tables.",
    },
    idealFor: {
      es: ["Bases de datos", "Reportes y filtros", "Análisis tabular"],
      en: ["Databases", "Reports & filters", "Tabular analysis"],
    },
    sandboxStarter: `-- Plantilla SQL (SQLite/WASM bajo demanda ~1.5 MB aún no conectado)
SELECT nombre, puntuacion
FROM estudiantes
WHERE puntuacion >= 80
ORDER BY puntuacion DESC;
`,
  },
  rust: {
    whatItIsFor: {
      es: "Lenguaje de sistemas rápido y seguro con la memoria, usado en navegadores, servidores exigentes, herramientas de línea de comandos y WebAssembly.",
      en: "A fast, memory-safe systems language used in browsers, high-performance servers, command-line tools, and WebAssembly.",
    },
    idealFor: {
      es: ["Alto rendimiento", "Seguridad de memoria", "Sistemas y CLI"],
      en: ["High performance", "Memory safety", "Systems & CLI"],
    },
    sandboxStarter: `// Plantilla de Rust (requiere sandbox remoto /api/execute)
fn main() {
    let nombre = "CodeLearn";
    println!("Hola, {}!", nombre);
}
`,
  },
  go: {
    whatItIsFor: {
      es: "Creado para construir servidores, APIs y servicios en la nube simples, rápidos y capaces de manejar muchas tareas a la vez.",
      en: "Built for simple, fast servers, APIs, and cloud services that handle many tasks concurrently.",
    },
    idealFor: {
      es: ["APIs y nube", "Servicios concurrentes", "Herramientas CLI"],
      en: ["APIs & cloud", "Concurrent services", "CLI tools"],
    },
    sandboxStarter: `// Plantilla de Go (requiere sandbox remoto /api/execute)
package main

import "fmt"

func main() {
    fmt.Println("Hola, CodeLearn!")
}
`,
  },
  c: {
    whatItIsFor: {
      es: "Base histórica de la informática moderna: se usa en sistemas operativos, microcontroladores y software donde cada byte importa.",
      en: "A foundation of modern computing: used in operating systems, microcontrollers, and software where every byte matters.",
    },
    idealFor: {
      es: ["Sistemas operativos", "Hardware embebido", "Control de memoria"],
      en: ["Operating systems", "Embedded hardware", "Memory control"],
    },
    sandboxStarter: `// Plantilla de C (requiere sandbox remoto /api/execute)
#include <stdio.h>

int main(void) {
    printf("Hola, CodeLearn!\\n");
    return 0;
}
`,
  },
  cpp: {
    whatItIsFor: {
      es: "Amplía C con abstracciones modernas para videojuegos 3D, motores gráficos, robótica, simuladores y aplicaciones de alto rendimiento.",
      en: "Extends C with modern abstractions for 3D video games, graphics engines, robotics, simulators, and high-performance software.",
    },
    idealFor: {
      es: ["Videojuegos", "Gráficos y simulación", "Robótica"],
      en: ["Video games", "Graphics & simulation", "Robotics"],
    },
    sandboxStarter: `// Plantilla de C++ (requiere sandbox remoto /api/execute)
#include <iostream>

int main() {
    std::cout << "Hola, CodeLearn!" << std::endl;
    return 0;
}
`,
  },
  java: {
    whatItIsFor: {
      es: "Muy utilizado en grandes empresas, bancos, servicios web robustos y aplicaciones tradicionales del ecosistema Android.",
      en: "Widely used in large enterprises, banking systems, resilient web services, and traditional Android applications.",
    },
    idealFor: {
      es: ["Backend empresarial", "Android clásico", "Sistemas grandes"],
      en: ["Enterprise backend", "Classic Android", "Large systems"],
    },
    sandboxStarter: `// Plantilla de Java (requiere sandbox remoto /api/execute)
public class Main {
    public static void main(String[] args) {
        System.out.println("Hola, CodeLearn!");
    }
}
`,
  },
  csharp: {
    whatItIsFor: {
      es: "Lenguaje principal de .NET: se usa para crear APIs web, aplicaciones de escritorio en Windows y videojuegos con Unity.",
      en: "The flagship .NET language: used to build web APIs, desktop apps, and video games with Unity.",
    },
    idealFor: {
      es: ["Juegos con Unity", "APIs .NET", "Apps de escritorio"],
      en: ["Unity games", ".NET APIs", "Desktop apps"],
    },
    sandboxStarter: `// Plantilla de C# (requiere sandbox remoto /api/execute)
using System;

class Program {
    static void Main() {
        Console.WriteLine("Hola, CodeLearn!");
    }
}
`,
  },
  kotlin: {
    whatItIsFor: {
      es: "Lenguaje moderno y conciso, opción principal para desarrollar aplicaciones Android y servicios backend sobre la JVM.",
      en: "A modern, concise language and the primary choice for Android apps and backend services on the JVM.",
    },
    idealFor: {
      es: ["Apps Android", "Backend JVM", "Sintaxis clara"],
      en: ["Android apps", "JVM backend", "Clean syntax"],
    },
    sandboxStarter: `// Plantilla de Kotlin (requiere sandbox remoto /api/execute)
fun main() {
    val nombre = "CodeLearn"
    println("Hola, $nombre!")
}
`,
  },
  swift: {
    whatItIsFor: {
      es: "Lenguaje diseñado por Apple para construir aplicaciones seguras y rápidas en iPhone, iPad, Mac y Apple Watch.",
      en: "Designed by Apple to build safe, fast applications for iPhone, iPad, Mac, and Apple Watch.",
    },
    idealFor: {
      es: ["iPhone y iPad", "macOS", "Apps seguras"],
      en: ["iPhone & iPad", "macOS", "Safe apps"],
    },
    sandboxStarter: `// Plantilla de Swift (requiere sandbox remoto /api/execute)
let nombre = "CodeLearn"
print("Hola, \\(nombre)!")
`,
  },
  php: {
    whatItIsFor: {
      es: "Impulsa gran parte de la web dinámica, sitios de contenido y plataformas de comercio electrónico del lado del servidor.",
      en: "Powers a large share of the dynamic web, content sites, and server-side e-commerce platforms.",
    },
    idealFor: {
      es: ["Sitios dinámicos", "CMS y tiendas", "Backend web"],
      en: ["Dynamic sites", "CMS & stores", "Web backend"],
    },
    sandboxStarter: `<?php
// Plantilla de PHP (requiere sandbox remoto /api/execute)
$nombre = "CodeLearn";
echo "Hola, $nombre!\\n";
`,
  },
  ruby: {
    whatItIsFor: {
      es: "Prioriza una sintaxis expresiva y agradable para las personas; es popular para prototipar productos web y automatizaciones.",
      en: "Prioritizes expressive, human-friendly syntax; popular for rapidly prototyping web products and automation scripts.",
    },
    idealFor: {
      es: ["Prototipos rápidos", "Web expresiva", "Scripts legibles"],
      en: ["Rapid prototypes", "Expressive web", "Readable scripts"],
    },
    sandboxStarter: `# Plantilla de Ruby (requiere sandbox remoto /api/execute)
nombre = "CodeLearn"
puts "Hola, #{nombre}!"
`,
  },
};

const FALLBACK_CATALOG_ENTRY: LanguageCatalogEntry = {
  whatItIsFor: {
    es: "Paquete de lenguaje registrado en CodeLearn para practicar conceptos de programación.",
    en: "Language pack registered in CodeLearn for practicing programming concepts.",
  },
  idealFor: {
    es: ["Aprendizaje", "Práctica guiada"],
    en: ["Learning", "Guided practice"],
  },
  sandboxStarter: "// Plantilla inicial\n",
};

export function getLanguageCatalogEntry(
  languageId: string,
): LanguageCatalogEntry {
  return LANGUAGE_CATALOG[languageId] ?? FALLBACK_CATALOG_ENTRY;
}
