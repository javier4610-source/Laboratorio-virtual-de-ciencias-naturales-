/**
 * CORS: la versión estática de GitHub Pages llama a esta API desde otro dominio.
 * ALLOWED_ORIGINS = orígenes permitidos separados por comas (por defecto, GitHub Pages del proyecto).
 */
const ALLOWED = (process.env.ALLOWED_ORIGINS ?? "https://javier4610-source.github.io")
  .split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean);

/** Origen ajeno no permitido (las peticiones del propio sitio no llevan Origin o es el mismo host). */
export function originRejected(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  if (ALLOWED.includes(origin)) return false;
  try {
    return new URL(origin).host !== req.headers.get("host");
  } catch {
    return true;
  }
}

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin");
  if (!origin || !ALLOWED.includes(origin)) return {};
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": "86400",
    vary: "Origin",
  };
}

export const preflight = (req: Request) => new Response(null, { status: 204, headers: corsHeaders(req) });
