/**
 * Diagnóstico rápido: qué motor y servicios usará el aula y por qué.
 * No revela ninguna clave, solo de dónde saldría cada credencial.
 *   curl http://localhost:3000/api/estado
 */
import { claudeCredentialSource, recentClaudeFailure, TUTOR_MODEL } from "@/lib/tutor/engine-claude";
import { openaiConfigured } from "@/lib/server/openai";
import { supabaseConfigured } from "@/lib/supabase/config";
import { limitsSummary } from "@/lib/server/limits";
import { corsHeaders, preflight } from "@/lib/server/cors";

export const dynamic = "force-dynamic";

export const OPTIONS = preflight;

export function GET(req: Request) {
  const source = claudeCredentialSource();
  const failure = recentClaudeFailure();
  return Response.json({
    tutora: {
      motor: source ? "claude" : "demo",
      credencial: source ?? "ninguna (modo demostración)",
      modelo: source ? TUTOR_MODEL : null,
      ultimo_fallo: failure ? { codigo: failure.code, detalle: failure.detail } : null,
    },
    voz: openaiConfigured() ? "OpenAI (servidor)" : "navegador (Web Speech API)",
    cuentas: supabaseConfigured ? "Supabase" : "sin cuentas (memoria del servidor)",
    limites: limitsSummary(),
    node: process.version,
  }, { headers: { ...corsHeaders(req), "cache-control": "no-store" } });
}
