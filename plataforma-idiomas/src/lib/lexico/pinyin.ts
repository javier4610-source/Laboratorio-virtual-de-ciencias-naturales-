/**
 * Pinyin: de numérico («ni3 hao3», fuente de verdad en la base de datos) a marcado
 * («nǐ hǎo») y extracción de tonos. Reglas estándar de colocación del diacrítico:
 *  1. a o e llevan la marca si aparecen;  2. en «ou» la lleva la o;
 *  3. si no, la última vocal (i, u, ü).
 */
const MARKS: Record<string, string[]> = {
  a: ["ā", "á", "ǎ", "à"], e: ["ē", "é", "ě", "è"], i: ["ī", "í", "ǐ", "ì"],
  o: ["ō", "ó", "ǒ", "ò"], u: ["ū", "ú", "ǔ", "ù"], ü: ["ǖ", "ǘ", "ǚ", "ǜ"],
};

/** Normaliza una sílaba numérica: minúsculas salvo la inicial, «u:»/«v» → «ü». */
export function normalizeNumericSyllable(s: string): string {
  return s.replace(/u:|v/gi, (m) => (m[0] === "U" || m === "V" ? "Ü" : "ü"));
}

export function syllableTone(numeric: string): number {
  const m = /([1-5])$/.exec(numeric);
  return m ? Number(m[1]) : 5;
}

export function markSyllable(numeric: string): string {
  const syl = normalizeNumericSyllable(numeric);
  const tone = syllableTone(syl);
  const base = syl.replace(/[1-5]$/, "");
  if (tone === 5) return base;
  const lower = base.toLowerCase();
  let idx = lower.search(/[ae]/);
  if (idx < 0) idx = lower.indexOf("ou");
  if (idx < 0) {
    for (let i = lower.length - 1; i >= 0; i--) {
      if ("iouü".includes(lower[i])) { idx = i; break; }
    }
  }
  if (idx < 0) return base; // sílabas sin vocal (p. ej. «m2», «r5» de erhua)
  const ch = lower[idx];
  let marked = MARKS[ch][tone - 1];
  if (base[idx] !== ch) marked = marked.toUpperCase();
  return base.slice(0, idx) + marked + base.slice(idx + 1);
}

/** «ni3 hao3» → «nǐ hǎo» */
export const numericToMarked = (numeric: string) =>
  numeric.trim().split(/\s+/).map(markSyllable).join(" ");

/** «ni3 hao3» → [3, 3] */
export const tonesOf = (numeric: string) => numeric.trim().split(/\s+/).map(syllableTone);

const HAN = /\p{Script=Han}/u;
export const hanCount = (s: string) => Array.from(s).filter((c) => HAN.test(c)).length;
