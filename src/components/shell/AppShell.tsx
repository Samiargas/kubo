"use client";

import {
  BarChart3,
  BookOpen,
  Cloud,
  CloudOff,
  Code2,
  Compass,
  Globe,
  HardDrive,
  Loader2,
  Map as MapIcon,
  Monitor,
  Moon,
  Sun,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { ThemePreference } from "@/lib/contracts";
import { useAppPreferences } from "./AppPreferencesProvider";
import { useAuthSync } from "./AuthSyncProvider";
import { KuboLogoMark } from "./KuboLogo";
import { OfflineBanner } from "./OfflineBanner";

interface NavItem {
  href: "/" | "/fundamentals" | "/practice" | "/explore" | "/progress";
  label: { es: string; en: string };
  Icon: typeof MapIcon;
}

export const MAIN_NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: { es: "Ruta", en: "Path" }, Icon: MapIcon },
  {
    href: "/fundamentals",
    label: { es: "Fundamentos", en: "Fundamentals" },
    Icon: BookOpen,
  },
  { href: "/practice", label: { es: "Práctica", en: "Practice" }, Icon: Code2 },
  { href: "/explore", label: { es: "Explorar", en: "Explore" }, Icon: Compass },
  {
    href: "/progress",
    label: { es: "Progreso", en: "Progress" },
    Icon: BarChart3,
  },
];

export const DESKTOP_NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: { es: "Ruta", en: "Path" }, Icon: MapIcon },
  {
    href: "/fundamentals",
    label: { es: "Fundamentos", en: "Fundamentals" },
    Icon: BookOpen,
  },
  { href: "/practice", label: { es: "Práctica", en: "Practice" }, Icon: Code2 },
  { href: "/explore", label: { es: "Explorar", en: "Explore" }, Icon: Compass },
  {
    href: "/progress",
    label: { es: "Progreso", en: "Progress" },
    Icon: BarChart3,
  },
];

const THEME_CYCLE: readonly ThemePreference[] = ["system", "light", "dark"];

function isNavItemActive(pathname: string, href: NavItem["href"]): boolean {
  if (href === "/") {
    return pathname === "/" || pathname.startsWith("/learn");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const { preferences, updatePreferences } = useAppPreferences();
  const { user, syncStatus } = useAuthSync();
  const locale = preferences.locale;

  const accountBadge =
    syncStatus === "syncing"
      ? {
          label: locale === "es" ? "Sincronizando" : "Syncing",
          title:
            locale === "es"
              ? "Sincronizando cuenta y progreso"
              : "Syncing account and progress",
          pillClass:
            "border-badge-accent-border bg-badge-accent-bg text-badge-accent-text hover:brightness-95",
          dotClass: "bg-[#0f172a]",
          Icon: Loader2,
          spin: true,
        }
      : syncStatus === "synced" && user
        ? {
            label: locale === "es" ? "Sincronizado" : "Synced",
            title:
              locale === "es"
                ? `Sincronizado (${user.email ?? user.displayName ?? "cuenta"})`
                : `Synced (${user.email ?? user.displayName ?? "account"})`,
            pillClass:
              "border-badge-success-border bg-badge-success-bg text-badge-success-text hover:brightness-95",
            dotClass: "bg-[#065f46]",
            Icon: Cloud,
            spin: false,
          }
        : syncStatus === "pending_connection"
          ? {
              label: locale === "es" ? "Pendiente" : "Pending",
              title:
                locale === "es"
                  ? "Pendiente de conexión: cambios guardados localmente"
                  : "Pending connection: changes saved locally",
              pillClass:
                "border-badge-warning-border bg-badge-warning-bg text-badge-warning-text hover:brightness-95",
              dotClass: "bg-[#78350f]",
              Icon: CloudOff,
              spin: false,
            }
          : syncStatus === "error"
            ? {
                label: locale === "es" ? "Revisar sync" : "Sync issue",
                title:
                  locale === "es"
                    ? "Error de sincronización (tus datos locales están seguros)"
                    : "Sync error (your local data is safe)",
                pillClass:
                  "border-badge-error-border bg-badge-error-bg text-badge-error-text hover:brightness-95",
                dotClass: "bg-status-error",
                Icon: CloudOff,
                spin: false,
              }
            : {
                label: locale === "es" ? "Modo local" : "Local mode",
                title:
                  locale === "es"
                    ? "Modo local (IndexedDB). Abre Cuenta y sincronización en Progreso."
                    : "Local mode (IndexedDB). Open Account & sync in Progress.",
                pillClass:
                  "border-border-subtle bg-bg-elevated text-text-primary hover:border-accent",
                dotClass: "",
                Icon: HardDrive,
                spin: false,
              };
  const AccountIcon = accountBadge.Icon;

  const toggleLocale = () => {
    void updatePreferences({ locale: locale === "es" ? "en" : "es" });
  };

  const cycleTheme = () => {
    const idx = THEME_CYCLE.indexOf(preferences.theme);
    const next = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length] ?? "system";
    void updatePreferences({ theme: next });
  };

  const themeLabel =
    preferences.theme === "dark"
      ? locale === "es"
        ? "Tema: oscuro"
        : "Theme: dark"
      : preferences.theme === "light"
        ? locale === "es"
          ? "Tema: claro"
          : "Theme: light"
        : locale === "es"
          ? "Tema: sistema"
          : "Theme: system";

  return (
    <div className="flex min-h-dvh flex-col bg-bg-primary text-text-primary">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-accent-solid focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-accent-foreground"
      >
        {locale === "es"
          ? "Saltar al contenido principal"
          : "Skip to main content"}
      </a>

      <header className="sticky top-0 z-30 border-b border-border-subtle bg-bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
          {/* Brand */}
          <Link
            href="/"
            className="inline-flex min-w-0 shrink-0 items-center gap-2 rounded-xl py-1 pr-1 text-text-primary transition-colors hover:text-accent-text"
          >
            <KuboLogoMark size="sm" />
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="truncate text-sm font-bold tracking-tight sm:text-base">
                Kubo
              </span>
              <span className="hidden truncate text-[10px] font-medium text-text-secondary sm:block">
                {locale === "es"
                  ? "Código que encaja."
                  : "Code that fits together."}
              </span>
            </span>
          </Link>

          {/* Desktop horizontal navigation */}
          <nav
            aria-label={
              locale === "es" ? "Navegación principal" : "Main navigation"
            }
            className="hidden items-center gap-1 lg:flex"
          >
            {DESKTOP_NAV_ITEMS.map(({ href, label, Icon }) => {
              const active = isNavItemActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm transition-colors ${
                    active
                      ? "bg-surface-accent-tint font-semibold text-accent-text"
                      : "font-medium text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label[locale]}</span>
                </Link>
              );
            })}
          </nav>

          {/* Compact global controls (always unclipped at 360px) */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href="/progress#account-sync"
              aria-label={accountBadge.title}
              title={accountBadge.title}
              className={`relative inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border transition-all sm:w-auto sm:px-2.5 ${accountBadge.pillClass}`}
            >
              <AccountIcon
                className={`h-4 w-4 shrink-0 ${
                  accountBadge.spin ? "animate-spin" : ""
                }`}
                aria-hidden="true"
              />
              {accountBadge.dotClass ? (
                <span
                  className={`absolute top-1.5 right-1.5 h-2 w-2 rounded-full ${accountBadge.dotClass} sm:static sm:h-1.5 sm:w-1.5`}
                  aria-hidden="true"
                />
              ) : null}
              <span className="hidden text-xs font-semibold sm:inline">
                {accountBadge.label}
              </span>
            </Link>

            <button
              type="button"
              onClick={cycleTheme}
              aria-label={themeLabel}
              title={themeLabel}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated text-text-primary transition-colors hover:border-accent"
            >
              {preferences.theme === "dark" ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : preferences.theme === "light" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Monitor className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleLocale}
              aria-label={
                locale === "es"
                  ? "Cambiar idioma a inglés"
                  : "Switch language to Spanish"
              }
              title={
                locale === "es"
                  ? "Cambiar idioma (ES / EN)"
                  : "Switch language (ES / EN)"
              }
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-border-subtle bg-bg-elevated px-2.5 text-xs font-semibold uppercase text-text-primary transition-colors hover:border-accent"
            >
              <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{locale}</span>
            </button>
          </div>
        </div>
      </header>

      <OfflineBanner />

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 sm:px-6 lg:py-8"
      >
        {children}
      </main>

      {/* Fixed mobile bottom navigation (5 routes, 360px safe) */}
      <nav
        aria-label={
          locale === "es" ? "Navegación principal móvil" : "Mobile navigation"
        }
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-bg-surface/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur lg:hidden"
      >
        <ul className="grid h-14 grid-cols-5">
          {MAIN_NAV_ITEMS.map(({ href, label, Icon }) => {
            const active = isNavItemActive(pathname, href);
            return (
              <li key={href} className="min-w-0">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-full w-full flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] leading-tight font-medium transition-colors ${
                    active
                      ? "font-semibold text-accent-text"
                      : "text-text-secondary hover:text-text-primary"
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 shrink-0 ${
                      active ? "text-accent-text" : "text-text-secondary"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="max-w-full truncate">{label[locale]}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
