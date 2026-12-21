import Image from "next/image";

interface KuboLogoMarkProps {
  size?: "sm" | "md";
  alt?: string;
  className?: string;
}

/**
 * Compact square 3D cube mark cropped cleanly from `/kubo-logo.png` (2048x2048)
 * so the dark slate-blue PNG wordmark stays hidden and live accessible "Kubo"
 * text renders with full contrast in both light and dark modes.
 */
export function KuboLogoMark({
  size = "sm",
  alt = "",
  className = "",
}: KuboLogoMarkProps) {
  const dimensionClass = size === "md" ? "h-10 w-10" : "h-9 w-9";

  return (
    <span
      aria-hidden={alt === "" ? true : undefined}
      className={`relative inline-block aspect-square shrink-0 overflow-hidden rounded-xl border border-border-subtle bg-bg-elevated/90 shadow-xs ${dimensionClass} ${className}`.trim()}
    >
      <Image
        src="/kubo-logo.png"
        alt={alt}
        width={2048}
        height={2048}
        priority
        className="pointer-events-none absolute -top-[27%] -left-[46%] h-[192%] w-[192%] max-w-none select-none object-contain"
      />
    </span>
  );
}

interface KuboLogoFullProps {
  alt?: string;
  className?: string;
}

/**
 * Full undistorted `/kubo-logo.png` (3D cube + "Kubo" wordmark) placed on a
 * subtle light plaque so the dark slate-blue wordmark keeps crisp contrast in
 * dark mode as well as light mode.
 */
export function KuboLogoFull({
  alt = "Kubo — Código que encaja.",
  className = "h-20 w-20 sm:h-24 sm:w-24",
}: KuboLogoFullProps) {
  return (
    <div
      className={`relative inline-flex aspect-square shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border-subtle bg-white/95 p-2 shadow-xs ring-1 ring-black/5 ${className}`.trim()}
    >
      <Image
        src="/kubo-logo.png"
        alt={alt}
        width={2048}
        height={2048}
        priority
        className="h-full w-full object-contain"
      />
    </div>
  );
}
