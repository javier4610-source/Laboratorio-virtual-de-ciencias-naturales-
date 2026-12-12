/**
 * Curso guiado: cada nivel (A1→C2) se divide en 6 módulos ordenados de lo más básico a lo más complejo.
 * Cada módulo reúne:
 *   · Vocabulario: el tramo correspondiente de las palabras de ese nivel (en el orden temático del mazo).
 *   · Gramática: el punto del temario (syllabus/<idioma>.ts) con explicación y ejemplos.
 *   · Escucha: ejercicios generados (oír una palabra o frase y elegir su significado).
 *   · Conversación: decir o escribir en el idioma las frases del módulo, y conversar con Lía.
 */
import type { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";
import type { WordContent } from "@/lib/srs/types";
import { DEMO_DECK_SIZE } from "@/lib/srs/demo-deck";
import fr from "./syllabus/fr";
import en from "./syllabus/en";
import es from "./syllabus/es";
import zh from "./syllabus/zh";

export const COURSE_LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const MODULES_PER_LEVEL = 6;

export interface CourseExample {
  text: string;
  /** zh: pinyin con marcas de tono. */
  pinyin: string | null;
  translation: string;
}

export interface CourseModule {
  /** «A1-1» … «C2-6». */
  id: string;
  level: CefrLevel;
  /** 1…6 dentro del nivel. */
  index: number;
  /** Posición global 0…35 (para anterior/siguiente). */
  order: number;
  title: string;
  grammar: { title: string; explanation: string; examples: CourseExample[]; code: string | null };
}

const RAW: Record<TargetLanguage, string> = { fr, en, es, zh };

function parseExample(raw: string): CourseExample {
  const i = raw.indexOf("=");
  if (i < 0) throw new Error(`Ejemplo sin traducción: «${raw}»`);
  let text = raw.slice(0, i).trim();
  const translation = raw.slice(i + 1).trim();
  let pinyin: string | null = null;
  const m = /^(.*)\[([^\]]+)\]$/.exec(text);
  if (m) {
    text = m[1].trim();
    pinyin = m[2].trim();
  }
  return { text, pinyin, translation };
}

export function parseSyllabus(language: TargetLanguage, raw = RAW[language]): CourseModule[] {
  const out: CourseModule[] = [];
  const perLevel = new Map<CefrLevel, number>();
  for (const lineRaw of raw.split("\n")) {
    const line = lineRaw.trim();
    if (!line) continue;
    const f = line.split("|").map((s) => s.trim());
    if (f.length !== 8) throw new Error(`Módulo con ${f.length} campos (${language}): «${line.slice(0, 60)}…»`);
    const [level, title, gTitle, explanation, e1, e2, e3, code] = f;
    if (!COURSE_LEVELS.includes(level as CefrLevel)) throw new Error(`Nivel desconocido: ${level}`);
    const lv = level as CefrLevel;
    const index = (perLevel.get(lv) ?? 0) + 1;
    perLevel.set(lv, index);
    out.push({
      id: `${lv}-${index}`,
      level: lv,
      index,
      order: out.length,
      title,
      grammar: { title: gTitle, explanation, examples: [e1, e2, e3].map(parseExample), code: code || null },
    });
  }
  return out;
}

const CACHE: Partial<Record<TargetLanguage, CourseModule[]>> = {};
export function courseModules(language: TargetLanguage): CourseModule[] {
  return (CACHE[language] ??= parseSyllabus(language));
}

export function moduleById(language: TargetLanguage, id: string | null | undefined): CourseModule | null {
  return courseModules(language).find((m) => m.id === id) ?? null;
}

/** Nivel del curso de una palabra (las del mazo base marcadas A0 cuentan como A1). */
const courseLevel = (l: CefrLevel): CefrLevel => (l === "A0" ? "A1" : l);

/**
 * Vocabulario del módulo. Las palabras del nivel vienen de cuatro fuentes (mazo inicial, las dos
 * tandas de la ampliación y las expresiones coloquiales, cada una ordenada por temas de lo básico a lo complejo). Cada fuente se
 * reparte en 6 tramos consecutivos y equilibrados, y el módulo n reúne el tramo n de cada una:
 * así las palabras nuevas se distribuyen por todos los módulos del nivel.
 */
/** Expresión coloquial o de jerga (3.ª tanda de la ampliación). */
export const isColloquial = (w: Pick<WordContent, "wave">) => w.wave === 3;

export function moduleWords(words: WordContent[], mod: Pick<CourseModule, "level" | "index">): WordContent[] {
  const isBase = (w: WordContent) => Number(w.senseId.split("-").pop()) <= DEMO_DECK_SIZE;
  const inLevel = words.filter((w) => courseLevel(w.level) === mod.level);
  const sources = [
    inLevel.filter((w) => !isBase(w) && (w.wave ?? 1) === 1),
    inLevel.filter((w) => !isBase(w) && w.wave === 2),
    inLevel.filter(isBase),
    // Expresiones coloquiales y jerga (3.ª tanda): van al final de la lista del módulo.
    inLevel.filter((w) => !isBase(w) && w.wave === 3),
  ];
  return sources.flatMap((src) => {
    const at = (i: number) => Math.floor((i * src.length) / MODULES_PER_LEVEL);
    return src.slice(at(mod.index - 1), at(mod.index));
  });
}

// ── Ejercicios generados (deterministas por módulo) ──────────────────────

function seeded(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function shuffle<T>(xs: T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface ListeningItem {
  id: string;
  kind: "word" | "sentence";
  /** Lo que se oye. */
  audio: string;
  phonetic: string;
  tones: number[] | null;
  options: string[];
  answer: string;
}

/**
 * 6 palabras, las 3 frases de gramática y 3 frases del módulo: oír y elegir el significado
 * entre 4 opciones. `bank` son las frases de todos los módulos (ver sentences/).
 */
export function listeningItems(
  language: TargetLanguage, mod: CourseModule, words: WordContent[], bank: Record<string, CourseExample[]> = {},
): ListeningItem[] {
  const rnd = seeded(`${language}:${mod.id}`);
  const meaning = (w: WordContent) => w.translations[0] ?? "";
  const pool = words.filter((w) => meaning(w));
  const uniq = (xs: string[]) => [...new Set(xs)];
  const items: ListeningItem[] = shuffle(pool, rnd)
    .slice(0, 6)
    .map((w) => {
      const others = uniq(shuffle(pool.filter((o) => meaning(o) !== meaning(w)), rnd).map(meaning)).slice(0, 3);
      return {
        id: `w-${w.senseId}`,
        kind: "word" as const,
        audio: w.lemma,
        phonetic: w.phonetic,
        tones: w.tones,
        options: shuffle([meaning(w), ...others], rnd),
        answer: meaning(w),
      };
    });
  const sameLevel = courseModules(language).filter((m) => m.level === mod.level && m.id !== mod.id);
  const distractors = sameLevel.flatMap((m) => m.grammar.examples.map((e) => e.translation));
  mod.grammar.examples.forEach((e, i) => {
    const others = shuffle(distractors, rnd).slice(0, 3);
    items.push({
      id: `s-${mod.id}-${i}`,
      kind: "sentence",
      audio: e.text,
      phonetic: e.pinyin ?? "",
      tones: null,
      options: shuffle([e.translation, ...others], rnd),
      answer: e.translation,
    });
  });
  const own = bank[mod.id] ?? [];
  const otherSentences = sameLevel.flatMap((m) => (bank[m.id] ?? []).map((e) => e.translation));
  shuffle(own.map((e, i) => ({ e, i })), rnd)
    .slice(0, 3)
    .forEach(({ e, i }) => {
      const others = shuffle(otherSentences.filter((t) => t !== e.translation), rnd).slice(0, 3);
      if (others.length < 3) return;
      items.push({
        id: `f-${mod.id}-${i}`,
        kind: "sentence",
        audio: e.text,
        phonetic: e.pinyin ?? "",
        tones: null,
        options: shuffle([e.translation, ...others], rnd),
        answer: e.translation,
      });
    });
  return items;
}

/**
 * Marca en una frase las palabras del vocabulario del módulo. Devuelve los trozos de texto
 * con `hit` = traducción de la palabra encontrada (o null).
 */
export function highlightWords(text: string, words: WordContent[], language: TargetLanguage): { text: string; hit: string | null }[] {
  const dict = new Map<string, string>();
  for (const w of words) dict.set(w.lemma.toLowerCase(), w.translations[0] ?? "");
  const out: { text: string; hit: string | null }[] = [];
  const push = (t: string, hit: string | null) => {
    const last = out[out.length - 1];
    if (last && !last.hit && !hit) last.text += t;
    else out.push({ text: t, hit });
  };
  if (language === "zh") {
    const max = Math.max(1, ...[...dict.keys()].map((k) => [...k].length));
    const chars = [...text];
    for (let i = 0; i < chars.length; ) {
      let len = Math.min(max, chars.length - i);
      for (; len > 0; len--) {
        const piece = chars.slice(i, i + len).join("");
        if (dict.has(piece)) break;
      }
      if (len > 0) { push(chars.slice(i, i + len).join(""), dict.get(chars.slice(i, i + len).join(""))!); i += len; }
      else { push(chars[i], null); i += 1; }
    }
    return out;
  }
  for (const part of text.split(/(\p{L}[\p{L}'’-]*)/u)) {
    if (!part) continue;
    const key = part.toLowerCase();
    const hit = dict.get(key) ?? (key.includes("'") ? dict.get(key.split(/['’]/).pop()!) : undefined);
    push(part, /\p{L}/u.test(part) && hit !== undefined ? hit : null);
  }
  return out;
}

// ── Conversación: comparar lo dicho con el modelo ─────────────────────────

/** Minúsculas, sin tildes ni puntuación (en chino, solo los caracteres). */
export function normalizeAnswer(s: string, language: TargetLanguage): string {
  const base = s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (language === "zh") return base.replace(/[^\p{Script=Han}\p{L}\p{N}]/gu, "");
  return base.replace(/[’']/g, "'").replace(/[^\p{L}\p{N}' ]/gu, " ").replace(/\s+/g, " ").trim();
}

function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

/** Parecido entre 0 y 1 con la frase modelo. */
export function similarity(answer: string, model: string, language: TargetLanguage): number {
  const a = normalizeAnswer(answer, language);
  const b = normalizeAnswer(model, language);
  if (!a || !b) return 0;
  return 1 - levenshtein(a, b) / Math.max(a.length, b.length);
}

export type SpokenVerdict = "correct" | "close" | "retry";
export function verdict(answer: string, model: string, language: TargetLanguage): SpokenVerdict {
  const s = similarity(answer, model, language);
  return s >= 0.92 ? "correct" : s >= 0.7 ? "close" : "retry";
}
