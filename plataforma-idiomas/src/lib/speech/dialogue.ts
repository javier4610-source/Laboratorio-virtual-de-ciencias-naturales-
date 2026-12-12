/**
 * Reparto de voces para los diálogos de las clases: cada personaje recibe una voz del sistema de su
 * género (femenina o masculina) y, si dos personajes comparten voz o el sistema no tiene una del
 * género pedido, se distinguen por el tono.
 */
import { rankVoices, voiceGender } from "./voices";
import type { Voice } from "@/lib/course/lessons";

export interface CastVoice<V> {
  voice: V | null;
  pitch: number;
}

export function castVoices<V extends Pick<SpeechSynthesisVoice, "name" | "lang">>(
  voices: V[],
  variant: string,
  cast: Record<string, Voice>,
): Record<string, CastVoice<V>> {
  const ranked = rankVoices(voices, variant);
  const female = ranked.filter((v) => voiceGender(v) === "female");
  const male = ranked.filter((v) => voiceGender(v) !== "female").reverse(); // masculinas primero
  const used = { f: 0, m: 0 };
  const out: Record<string, CastVoice<V>> = {};
  for (const [name, g] of Object.entries(cast)) {
    const pool = g === "f" ? female : male.filter((v) => voiceGender(v) === "male");
    const k = used[g]++;
    if (pool.length) {
      // Voces distintas mientras haya; si se repite una, otro tono.
      const voice = pool[k % pool.length];
      const repeat = Math.floor(k / pool.length);
      out[name] = { voice, pitch: (g === "f" ? 1.05 : 0.95) + (repeat % 2 ? (g === "f" ? 0.12 : -0.1) : 0) };
    } else {
      // Sin voz de ese género: la mejor disponible con el tono ajustado.
      const voice = ranked[0] ?? null;
      const base = voice && voiceGender(voice) === "female" ? (g === "f" ? 1.05 : 0.62) : g === "f" ? 1.4 : 0.9;
      out[name] = { voice, pitch: base + (k % 2 ? 0.1 : 0) };
    }
  }
  return out;
}
