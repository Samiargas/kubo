"use client";

import {
  BarChart3,
  Code2,
  Compass,
  Map as MapIcon,
} from "lucide-react";
import Link from "next/link";
import type {
  LessonProgress,
  Locale,
  UniversalLesson,
} from "@/lib/contracts";
import type { LanguagePackManifest } from "@/lib/execution";

export type MobileNavSection = "ruta" | "practica" | "explorar" | "progreso";

interface MobileBottomNavProps {
  activeSection: MobileNavSection;
  locale: Locale;
  currentLessonId?: string;
  allLessons?: readonly UniversalLesson[];
  allPacks?: readonly LanguagePackManifest[];
  progressList?: readonly LessonProgress[];
  onSelectSection?: (section: MobileNavSection) => void;
}

const NAV_ITEMS: ReadonlyArray<{
  id: MobileNavSection;
  href: "/" | "/practice" | "/explore" | "/progress";
  label: { es: string; en: string };
  Icon: typeof MapIcon;
}> = [
  { id: "ruta", href: "/", label: { es: "Ruta", en: "Path" }, Icon: MapIcon },
  {
    id: "practica",
    href: "/practice",
    label: { es: "Práctica", en: "Practice" },
    Icon: Code2,
  },
  {
    id: "explorar",
    href: "/explore",
    label: { es: "Explorar", en: "Explore" },
    Icon: Compass,
  },
  {
    id: "progreso",
    href: "/progress",
    label: { es: "Progreso", en: "Progress" },
    Icon: BarChart3,
  },
];

export function MobileBottomNav({
  activeSection,
  locale,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label={
        locale === "es" ? "Navegación principal móvil" : "Mobile navigation"
      }
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-bg-surface/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur lg:hidden"
    >
      <ul className="grid h-14 grid-cols-4">
        {NAV_ITEMS.map(({ id, href, label, Icon }) => {
          const isActive = activeSection === id;
          return (
            <li key={id} className="min-w-0">
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={`flex h-full w-full flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition-colors ${
                  isActive
                    ? "font-semibold text-accent-text"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                <Icon
                  className={`h-5 w-5 shrink-0 ${
                    isActive ? "text-accent-text" : "text-text-secondary"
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
  );
}
