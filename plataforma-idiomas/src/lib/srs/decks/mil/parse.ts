/**
 * Lector del formato compacto de las ampliaciones grandes de vocabulario (ver fr-a.ts).
 * Las traducciones van en el orden de `langs`: [español, inglés] para francés y chino,
 * [español, francés] para inglés e [inglés, francés] para español.
 */
import type { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";

export interface CompactEntry {
  lemma: string;
  pos: string;
  gender?: "masculine" | "feminine";
  phon: string;
  tr: Partial<Record<"es" | "en" | "fr", string[]>>;
  level: CefrLevel;
  emoji?: string;
  /** Tanda de la ampliación (1: primeras ≈1000 palabras, 2: las ≈2000 siguientes, 3: ≈1000 expresiones coloquiales y jerga). */
  wave?: number;
}

export const TRANSLATION_LANGS: Record<TargetLanguage, ["es" | "en" | "fr", "es" | "en" | "fr"]> = {
  fr: ["es", "en"],
  zh: ["es", "en"],
  en: ["es", "fr"],
  es: ["en", "fr"],
};

const POS: Record<string, { pos: string; gender?: "masculine" | "feminine" }> = {
  m: { pos: "noun", gender: "masculine" },
  f: { pos: "noun", gender: "feminine" },
  n: { pos: "noun" },
  v: { pos: "verb" },
  adj: { pos: "adjective" },
  adv: { pos: "adverb" },
  prep: { pos: "preposition" },
  conj: { pos: "conjunction" },
  pron: { pos: "pronoun" },
  int: { pos: "interjection" },
  num: { pos: "numeral" },
  expr: { pos: "phrase" },
  mw: { pos: "classifier" },
  part: { pos: "particle" },
};

export const LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export function parseCompact(language: TargetLanguage, text: string, wave?: number): CompactEntry[] {
  const [l1, l2] = TRANSLATION_LANGS[language];
  const out: CompactEntry[] = [];
  let level: CefrLevel | null = null;
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const head = /^#\s*(A1|A2|B1|B2|C1|C2)$/.exec(line);
    if (head) { level = head[1] as CefrLevel; continue; }
    if (!level) throw new Error(`Línea sin nivel: «${line}»`);
    const [lemma, code, phon, t1, t2, emoji] = line.split("|").map((s) => s.trim());
    const p = POS[code];
    if (!lemma || !p || !phon || !t1 || !t2) throw new Error(`Línea incompleta (${language}): «${line}»`);
    const split = (s: string) => s.split(";").map((x) => x.trim()).filter(Boolean);
    out.push({ lemma, pos: p.pos, gender: p.gender, phon, tr: { [l1]: split(t1), [l2]: split(t2) }, level, emoji: emoji || undefined, wave });
  }
  return out;
}
