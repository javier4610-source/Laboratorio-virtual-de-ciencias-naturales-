/**
 * Clasificación de los tonos del mandarín a partir de la curva de F0 (semitonos
 * relativos al propio hablante). Reglas sobre la forma de la curva:
 *   1 (ˉ) llano · 2 (ˊ) ascendente · 3 (ˇ) bajo con descenso y subida · 4 (ˋ) descendente.
 * El tono neutro (5) no se evalúa: depende del contexto.
 *
 * Como la curva es relativa, un tono 1 se reconoce por ser llano, no por su altura.
 */
import { resample } from "./pitch";

export type Tone = 1 | 2 | 3 | 4;

export interface ToneResult {
  tone: Tone | null;
  /** 0–1 */
  confidence: number;
  /** Rasgos de la curva (semitonos) para explicar el resultado. */
  features: { start: number; end: number; min: number; max: number; minAt: number; range: number; rise: number };
}

/** Forma de referencia de cada tono (5 puntos, semitonos relativos) para dibujarla. */
export const TONE_TEMPLATES: Record<Tone, number[]> = {
  1: [3, 3, 3, 3, 3],
  2: [-1, -0.5, 0.5, 2, 3.5],
  3: [-1, -3, -4, -3, 0],
  4: [4, 3, 1, -1.5, -4],
};

export const TONE_MARK: Record<Tone, string> = { 1: "ˉ", 2: "ˊ", 3: "ˇ", 4: "ˋ" };

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

export function classifyTone(contour: number[]): ToneResult {
  const empty = { start: 0, end: 0, min: 0, max: 0, minAt: 0, range: 0, rise: 0 };
  if (contour.length < 5) return { tone: null, confidence: 0, features: empty };
  const c = resample(contour, 20);
  const start = mean(c.slice(0, 3));
  const end = mean(c.slice(-3));
  let minAt = 0, maxAt = 0;
  c.forEach((v, i) => {
    if (v < c[minAt]) minAt = i;
    if (v > c[maxAt]) maxAt = i;
  });
  const min = c[minAt], max = c[maxAt];
  const range = max - min;
  const rise = end - start;
  const features = { start, end, min, max, minAt: minAt / (c.length - 1), range, rise };
  const clamp = (v: number) => Math.max(0.05, Math.min(1, v));

  if (range < 2) return { tone: 1, confidence: clamp(1 - range / 2.5), features };

  const dipDepth = Math.min(start - min, end - min);
  if (features.minAt > 0.2 && features.minAt < 0.85 && dipDepth >= 1.2) {
    return { tone: 3, confidence: clamp(dipDepth / 3), features };
  }
  if (rise >= 1.5) return { tone: 2, confidence: clamp(rise / 4), features };
  if (rise <= -1.5) return { tone: 4, confidence: clamp(-rise / 5), features };
  // Curva irregular: la forma más parecida (correlación con las plantillas).
  let bestTone: Tone = 1, bestCorr = -Infinity;
  const c5 = resample(contour, 5);
  for (const t of [2, 3, 4] as Tone[]) {
    const tpl = TONE_TEMPLATES[t];
    const mc = mean(c5), mt = mean(tpl);
    let num = 0, dc = 0, dt = 0;
    for (let i = 0; i < 5; i++) {
      num += (c5[i] - mc) * (tpl[i] - mt);
      dc += (c5[i] - mc) ** 2;
      dt += (tpl[i] - mt) ** 2;
    }
    const corr = num / Math.sqrt(dc * dt || 1);
    if (corr > bestCorr) { bestCorr = corr; bestTone = t; }
  }
  return { tone: bestTone, confidence: clamp(bestCorr * 0.5), features };
}
