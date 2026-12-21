import type { Metadata, Viewport } from "next";
import { AppPreferencesProvider, AuthSyncProvider } from "@/components/shell";
import { THEME_COLORS } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  applicationName: "Kubo",
  title: {
    default: "Kubo — Código que encaja.",
    template: "%s | Kubo",
  },
  description:
    "Kubo — Código que encaja. Plataforma PWA offline-first para aprender programación paso a paso.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Kubo",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/icons/favicon-32x32.png",
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className="antialiased">
        <AppPreferencesProvider>
          <AuthSyncProvider>{children}</AuthSyncProvider>
        </AppPreferencesProvider>
      </body>
    </html>
  );
}
