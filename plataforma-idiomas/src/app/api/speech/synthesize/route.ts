/**
 * POST /api/speech/synthesize — voz neuronal de Lía (OpenAI TTS, voz femenina suave «shimmer»).
 * 204 sin cuerpo = no hay proveedor configurado: el cliente usa la Web Speech API.
 *
 * Caché en memoria por (texto, voz, velocidad, idioma): la misma frase no se sintetiza
 * dos veces. En producción, el equivalente persistente es audio_assets.content_hash.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { getOpenAI, openaiConfigured } from "@/lib/server/openai";

export const runtime = "nodejs";

const Body = z.object({
  text: z.string().trim().min(1).max(600),
  lang: z.string().regex(/^[a-z]{2}-[A-Z]{2}$/),
  rate: z.union([z.literal(0.75), z.literal(1), z.literal(1.25)]),
  voice: z.enum(["nova", "shimmer", "coral", "marin"]).default("shimmer"),
});

const LANGUAGE_LABEL: Record<string, string> = { en: "English", fr: "French", es: "Spanish", zh: "Mandarin Chinese" };

const cache = new Map<string, ArrayBuffer>();
const CACHE_MAX = 300;

export async function POST(req: Request) {
  if (!openaiConfigured()) return new Response(null, { status: 204 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Petición no válida" }, { status: 400 });
  const { text, lang, rate, voice } = parsed.data;

  const key = createHash("sha256").update(`${text}|${voice}|${rate}|${lang}`).digest("hex");
  let audio = cache.get(key);
  if (!audio) {
    const pace = rate < 1 ? "slowly and very clearly, with short pauses between phrases" : rate > 1 ? "at a natural, brisk native pace" : "at a natural, relaxed pace";
    const res = await getOpenAI().audio.speech.create({
      model: process.env.TTS_MODEL || "gpt-4o-mini-tts",
      voice,
      input: text,
      speed: rate,
      response_format: "mp3",
      instructions:
        `You are Lía, a young adult woman and a warm, gentle, patient language tutor. Use a soft, calm, feminine voice ` +
        `with a light, smiling tone, never deep, loud or harsh. Speak ${LANGUAGE_LABEL[lang.slice(0, 2)] ?? ""} ` +
        `with a native ${lang} accent, ${pace}. Sound friendly and encouraging, never rushed.`,
    });
    audio = await res.arrayBuffer();
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
    cache.set(key, audio);
  }
  return new Response(audio, { headers: { "content-type": "audio/mpeg", "cache-control": "private, max-age=86400" } });
}
