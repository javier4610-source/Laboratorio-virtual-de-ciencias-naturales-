import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));

/**
 * `next dev` solo sirve sus recursos internos (JavaScript, recarga en caliente) a
 * «localhost». Si la página se abre por 127.0.0.1, por la IP de la red local (la
 * dirección «Network» que imprime Next, o desde el móvil) o por un nombre .local,
 * el JavaScript se bloquea y la página se queda cargando sin responder.
 * Permitimos solo direcciones locales y de red privada; DEV_ORIGINS añade otras
 * (separadas por comas). No afecta a `next start` (producción).
 */
const allowedDevOrigins = [
  "127.0.0.1",
  "[::1]",
  "192.168.*.*",
  "10.*.*.*",
  "172.*.*.*",
  "*.local",
  ...(process.env.DEV_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
];

const nextConfig: NextConfig = {
  allowedDevOrigins,
  // El repositorio contiene otro proyecto en la raíz: fijamos la raíz de este.
  turbopack: { root },
  outputFileTracingRoot: root,
  // El prompt de sistema se lee del disco en tiempo de ejecución.
  outputFileTracingIncludes: { "/api/tutor": ["./prompts/**/*"] },
  poweredByHeader: false,
  // `next dev` no debe escribir AGENTS.md en el proyecto.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

/**
 * Versión estática (STATIC_EXPORT=1, `npm run build:estatico`): un sitio sin servidor para
 * GitHub Pages. Solo se compilan los ficheros `*.static.tsx` (páginas que funcionan en el
 * navegador), así que quedan fuera las rutas /api, el inicio de sesión y proxy.ts.
 * NEXT_BASE_PATH es la carpeta donde se publica (p. ej. /mi-repo/idiomas).
 */
const staticExport = process.env.STATIC_EXPORT === "1";
const staticConfig: NextConfig = {
  output: "export",
  basePath: process.env.NEXT_BASE_PATH || undefined,
  trailingSlash: true,
  images: { unoptimized: true },
  pageExtensions: ["static.tsx"],
  env: { NEXT_PUBLIC_STATIC: "1", NEXT_PUBLIC_BASE_PATH: process.env.NEXT_BASE_PATH ?? "" },
};

export default staticExport ? { ...nextConfig, ...staticConfig, outputFileTracingIncludes: undefined } : nextConfig;
