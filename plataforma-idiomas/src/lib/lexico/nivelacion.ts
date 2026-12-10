/**
 * Asignación de nivel MCER con cuotas exactas por nivel.
 *
 * Cada candidato reúne hasta cuatro estimaciones del nivel en escala 0..6 (A0..C2):
 *   - lista graduada (CEFRLex) ......... peso 0.5   (la más fiable para en/fr/es)
 *   - orden HSK 3.0 (chino) ............ peso 0.6   (programa oficial)
 *   - estimación del modelo (triaje) ... peso 0.5   (criterio pedagógico, no solo frecuencia)
 *   - posición por frecuencia .......... peso 0.2
 * La media ponderada de las disponibles da una puntuación; se ordena por ella (y por
 * frecuencia en caso de empate) y se reparten los cupos de cada nivel en orden, de modo
 * que el banco tenga exactamente las unidades previstas por nivel (cefr_level_specs).
 *
 * Con orden HSK (chino) la frecuencia no puntúa: el programa oficial manda y la
 * frecuencia solo desempata dentro de cada nivel HSK (ya viene en hskOrder).
 *
 * Las posiciones (frecuencia, HSK) se convierten a nivel con los mismos cupos
 * acumulados: la palabra 600.ª por frecuencia «cae» en A1 si A0+A1 = 700.
 */
import { LEVELS, LEVEL_QUOTAS, levelIndex, type Level } from "./tipos";

export interface LevelInput {
  key: string;
  rank: number; // frecuencia (1 = más frecuente)
  gradedLevel?: Level | null;
  hskOrder?: number | null; // posición en el orden (nivel HSK, frecuencia)
  llmLevel?: Level | null;
}

export interface LevelResult {
  key: string;
  level: Level;
  score: number;
  flags: string[];
}

export function quotasFor(total: number): Record<Level, number> {
  const base = Object.values(LEVEL_QUOTAS).reduce((a, b) => a + b, 0);
  if (total === base) return { ...LEVEL_QUOTAS };
  // Objetivos mayores (p. ej. 11 000 en chino para cubrir HSK 7-9): el excedente va a C1-C2.
  const q = { ...LEVEL_QUOTAS };
  const extra = total - base;
  if (extra > 0) {
    q.C1 += Math.round(extra * 0.5);
    q.C2 += extra - Math.round(extra * 0.5);
  } else {
    // Objetivos menores (pruebas): reparto proporcional.
    let assigned = 0;
    LEVELS.forEach((l, i) => {
      q[l] = i === LEVELS.length - 1 ? total - assigned : Math.max(1, Math.round((LEVEL_QUOTAS[l] / base) * total));
      assigned += q[l];
    });
  }
  return q;
}

/** Nivel que corresponde a la posición n (1-based) con cupos acumulados. */
export function levelForPosition(n: number, quotas: Record<Level, number>): number {
  let cum = 0;
  for (const [i, l] of LEVELS.entries()) {
    cum += quotas[l];
    if (n <= cum) return i;
  }
  return LEVELS.length - 1;
}

export function assignLevels(items: LevelInput[], total: number): LevelResult[] {
  const quotas = quotasFor(Math.min(total, items.length));
  const byRank = [...items].sort((a, b) => a.rank - b.rank);
  const freqPos = new Map(byRank.map((it, i) => [it.key, i + 1]));

  const scored = items.map((it) => {
    const est: [number, number][] = [];
    if (it.gradedLevel) est.push([levelIndex(it.gradedLevel), 0.5]);
    if (it.hskOrder != null) est.push([levelForPosition(it.hskOrder, quotas), 0.6]);
    if (it.llmLevel) est.push([levelIndex(it.llmLevel), 0.5]);
    const freqLevel = levelForPosition(freqPos.get(it.key)!, quotas);
    if (it.hskOrder == null) est.push([freqLevel, 0.2]);
    const w = est.reduce((a, [, wt]) => a + wt, 0);
    const score = est.reduce((a, [v, wt]) => a + v * wt, 0) / w;
    return { it, score, freqLevel };
  });

  scored.sort((a, b) => a.score - b.score || (a.it.hskOrder ?? a.it.rank) - (b.it.hskOrder ?? b.it.rank));
  const selected = scored.slice(0, total);
  return selected.map(({ it, score, freqLevel }, i) => {
    const lvl = levelForPosition(i + 1, quotas);
    const flags: string[] = [];
    if (it.llmLevel && Math.abs(levelIndex(it.llmLevel) - lvl) >= 2) flags.push(`nivel: el modelo propone ${it.llmLevel}`);
    if (it.gradedLevel && Math.abs(levelIndex(it.gradedLevel) - lvl) >= 2) flags.push(`nivel: la lista graduada dice ${it.gradedLevel}`);
    if (!it.gradedLevel && it.hskOrder == null && Math.abs(freqLevel - lvl) >= 3) flags.push("nivel: lejos de su banda de frecuencia");
    return { key: it.key, level: LEVELS[lvl], score: Math.round(score * 100) / 100, flags };
  });
}
