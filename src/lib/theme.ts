export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";
export type FontSizePreference = "sm" | "md" | "lg" | "xl";

export const THEME_COLORS: Readonly<Record<ResolvedTheme, string>> = {
  light: "#f5f9f6",
  dark: "#0b1412",
};

/**
 * Primary accent surface/foreground pairs kept aligned with `src/app/globals.css`
 * (WCAG AA/AAA: 5.50:1 light, 9.20:1 dark).
 */
export const THEME_ACCENT_CONTRAST: Readonly<
  Record<ResolvedTheme, { background: string; foreground: string }>
> = {
  light: { background: "#0f766e", foreground: "#ffffff" },
  dark: { background: "#2dd4bf", foreground: "#0f172a" },
};

export function resolveTheme(
  preference: ThemePreference,
  prefersDark: boolean,
): ResolvedTheme {
  if (preference === "system") {
    return prefersDark ? "dark" : "light";
  }
  return preference;
}

/**
 * Synchronizes the document root theme attributes and `<meta name="theme-color">`
 * tags with the resolved color scheme on the client.
 */
export function applyThemeToDocument(
  preference: ThemePreference,
  fontSize?: FontSizePreference,
): ResolvedTheme {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return preference === "dark" ? "dark" : "light";
  }

  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolved = resolveTheme(preference, prefersDark);
  const root = document.documentElement;

  root.dataset.theme = resolved;
  root.dataset.themePreference = preference;
  root.style.colorScheme = resolved;

  if (fontSize) {
    root.dataset.fontSize = fontSize;
  }

  const themeColor = THEME_COLORS[resolved];

  // Synchronize Next.js static media-scoped theme-color tags so explicit
  // light/dark overrides take precedence over OS prefers-color-scheme.
  const staticMetas = document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]:not([data-dynamic="true"])',
  );
  staticMetas.forEach((tag) => {
    if (preference === "system") {
      const media = tag.getAttribute("media") ?? "";
      if (media.includes("dark")) {
        tag.content = THEME_COLORS.dark;
      } else if (media.includes("light")) {
        tag.content = THEME_COLORS.light;
      } else {
        tag.content = themeColor;
      }
    } else {
      tag.content = themeColor;
    }
  });

  let meta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"][data-dynamic="true"]',
  );
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.dataset.dynamic = "true";
    document.head.appendChild(meta);
  }
  meta.content = themeColor;

  return resolved;
}
