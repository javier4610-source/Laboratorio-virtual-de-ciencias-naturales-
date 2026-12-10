import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));

const nextConfig: NextConfig = {
  // El repositorio contiene otro proyecto en la raíz: fijamos la raíz de este.
  turbopack: { root },
  outputFileTracingRoot: root,
  // El prompt de sistema se lee del disco en tiempo de ejecución.
  outputFileTracingIncludes: { "/api/tutor": ["./prompts/**/*"] },
  poweredByHeader: false,
};

export default nextConfig;
