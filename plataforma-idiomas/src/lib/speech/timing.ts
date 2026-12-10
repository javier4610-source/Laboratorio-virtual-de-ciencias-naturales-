/**
 * Sincronización palabra a palabra (karaoke).
 *
 * Cuando el proveedor de voz no devuelve marcas de tiempo (OpenAI TTS, o la Web
 * Speech API sin eventos «boundary»), se reparten la duración real del audio entre
 * los tokens según su número de sílabas y las pausas de la puntuación. Con
 * alineación del proveedor o forzada (audio_assets.alignment) se usa esa en su lugar.
 */
import type { Token } from "@/lib/tutor/schema";

export interface TokenTiming {
  start: number; // ms
  end: number; // ms
}

const PAUSE_WEIGHT: Record<string, number> = {
  ",": 0.6, "，": 0.6, "、": 0.5, ";": 0.8, ":": 0.8,
  ".": 1.1, "。": 1.1, "!": 1.1, "！": 1.1, "?": 1.1, "？": 1.1, "…": 1.2,
};

/** Sílabas aproximadas de un token a partir de su transcripción. */
export function syllableCount(token: Token): number {
  if (token.is_punctuation) return 0;
  if (token.tones?.length) return token.tones.length;
  const ph = token.phonetic || token.surface;
  // Núcleos vocálicos del AFI (y vocales latinas como respaldo).
  const nuclei = ph.normalize("NFD").match(/[aeiouyæɑɐɒɔəɛɜɝɞɘɵɤɯɪʊʏøœɶ]+/giu);
  return Math.max(1, nuclei?.length ?? 1);
}

export function tokenWeights(tokens: Token[]): number[] {
  return tokens.map((t) => (t.is_punctuation ? PAUSE_WEIGHT[t.surface.trim()] ?? 0 : syllableCount(t)));
}

/** Reparte `durationMs` entre los tokens (con un pequeño margen inicial y final). */
export function estimateTimings(tokens: Token[], durationMs: number): TokenTiming[] {
  const weights = tokenWeights(tokens);
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const lead = Math.min(150, durationMs * 0.04);
  const usable = Math.max(0, durationMs - lead * 2);
  let t = lead;
  return weights.map((w) => {
    const d = (w / total) * usable;
    const timing = { start: t, end: t + d };
    t += d;
    return timing;
  });
}

/** Duración estimada cuando no hay audio real (para la simulación sin voz). */
export function estimateDurationMs(tokens: Token[], rate: number, language: string): number {
  const perSyllable = language === "zh" ? 300 : 230;
  const weight = tokenWeights(tokens).reduce((a, b) => a + b, 0);
  return Math.max(600, (weight * perSyllable) / rate);
}

export function tokenAt(timings: TokenTiming[], tokens: Token[], ms: number): number {
  for (let i = 0; i < timings.length; i++) {
    if (!tokens[i].is_punctuation && ms >= timings[i].start && ms < timings[i].end) return i;
  }
  return -1;
}

/**
 * Posición de cada token dentro del texto original. Sirve para dibujar los
 * espacios tal como están (la tipografía francesa pone espacio antes de «!»)
 * y para traducir los eventos «boundary» (charIndex) a índices de token.
 */
export function tokenOffsets(text: string, tokens: Token[]): number[] {
  const offsets: number[] = [];
  let cursor = 0;
  for (const t of tokens) {
    const at = text.indexOf(t.surface, cursor);
    offsets.push(at === -1 ? cursor : at);
    cursor = at === -1 ? cursor : at + t.surface.length;
  }
  return offsets;
}

export function tokenIndexForChar(offsets: number[], tokens: Token[], charIndex: number): number {
  let idx = -1;
  for (let i = 0; i < offsets.length; i++) {
    if (offsets[i] <= charIndex && !tokens[i].is_punctuation) idx = i;
    if (offsets[i] > charIndex) break;
  }
  return idx;
}
