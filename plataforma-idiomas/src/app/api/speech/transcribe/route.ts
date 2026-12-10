/**
 * POST /api/speech/transcribe — dictado del estudiante (multipart: audio + lang).
 * 501 = no hay proveedor: el cliente usa el reconocimiento de voz del navegador si existe.
 *
 * Se pide transcripción LITERAL: los STT tienden a corregir la gramática de lo que
 * oyen, y aquí los errores del estudiante son justo lo que queremos conservar.
 */
import { getOpenAI, openaiConfigured } from "@/lib/server/openai";

export const runtime = "nodejs";

const VERBATIM: Record<string, string> = {
  en: "Transcribe exactly what the learner says, keeping grammar mistakes, false starts and wrong words. Do not correct anything.",
  fr: "Transcris exactement ce que dit l'apprenant, avec ses fautes de grammaire et ses hésitations. Ne corrige rien.",
  es: "Transcribe exactamente lo que dice el estudiante, con sus errores gramaticales y vacilaciones. No corrijas nada.",
  zh: "逐字转写学习者说的话，保留语法错误和用词错误，不要做任何修改。",
};

const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(req: Request) {
  if (!openaiConfigured()) return Response.json({ error: "Sin proveedor de transcripción" }, { status: 501 });
  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  const lang = String(form?.get("lang") ?? "").slice(0, 2);
  if (!(audio instanceof File) || !VERBATIM[lang]) return Response.json({ error: "Petición no válida" }, { status: 400 });
  if (audio.size > MAX_BYTES) return Response.json({ error: "Audio demasiado largo" }, { status: 413 });

  const result = await getOpenAI().audio.transcriptions.create({
    file: audio,
    model: process.env.STT_MODEL || "gpt-4o-transcribe",
    language: lang,
    prompt: VERBATIM[lang],
    response_format: "json",
  });
  return Response.json({ text: result.text.trim() });
}
