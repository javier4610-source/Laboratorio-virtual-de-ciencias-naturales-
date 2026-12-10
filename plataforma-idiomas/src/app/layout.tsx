import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "next-themes";
import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-sc";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Academia Lía · Idiomas de A0 a C2", template: "%s · Academia Lía" },
  description: "Aprende inglés, francés, español y chino mandarín con una tutora de IA que corrige con paciencia, del nivel A0 al C2.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf6" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1c24" },
  ],
};

/**
 * Versión estática: si la dirección se escribió con otras mayúsculas/minúsculas que la carpeta
 * publicada (p. ej. …/laboratorio-… en vez de …/Laboratorio-…), se corrige antes de cargar nada.
 */
const BASE = process.env.NEXT_PUBLIC_STATIC === "1" ? process.env.NEXT_PUBLIC_BASE_PATH ?? "" : "";
const fixCase = `(function(b){var p=location.pathname;if(b&&p.indexOf(b)!==0&&p.toLowerCase().indexOf(b.toLowerCase())===0)location.replace(b+p.slice(b.length)+location.search+location.hash)})(${JSON.stringify(BASE)})`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      {BASE ? <head><script dangerouslySetInnerHTML={{ __html: fixCase }} /></head> : null}
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
